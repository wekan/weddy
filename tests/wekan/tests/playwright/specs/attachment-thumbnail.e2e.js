'use strict';
// #3275: /cdn/storage/attachments/<id>/thumbnail serves a small WebP of an
// image attachment, under exactly the original's access rules.
const path = require('path');
const fs = require('fs');
const { createHash } = require('node:crypto');
const { solidPng, imageDimensions } = require('../helpers/images');
const { request: playwrightRequest } = require('@playwright/test');
const { test, expect } = require('../fixtures');
const db = require('../helpers/db');
const { openBoard } = require('../helpers/auth');

// The server reads attachments only inside its own storage root. Same
// convention as 07-attachments-links: build.sh passes the running server's
// files directory; a direct run falls back to the release bundle's.
const dir = path.join(process.env.WEKAN_FILES_PATH || path.join(
  __dirname, '..', '..', '..', '.build', 'bundle', 'files'), 'attachments');

function seed(board, id, name, type, bytes) {
  let stored = path.join(dir, id);
  if (process.env.WELITE_ATTACHMENT_FIXTURE_DIR) {
    const parts = createHash('sha256').update(id).digest('hex').match(/.{8}/g);
    const filename = parts.pop() + '.bin';
    stored = path.join(process.env.WELITE_ATTACHMENT_FIXTURE_DIR, ...parts, filename);
  }
  fs.mkdirSync(path.dirname(stored), { recursive: true });
  fs.writeFileSync(stored, bytes);
  const extension = name.split('.').pop();
  db.insertOne('attachments', {
    _id: id, name, size: bytes.length, type, extension, isImage: type.startsWith('image/'),
    meta: { boardId: board.boardId, cardId: db.findCardIdByTitle({ boardId: board.boardId, title: 'Alpha Card' }) },
    versions: { original: { path: stored, name, size: bytes.length, type, extension, storage: 'fs' } },
  });
  return () => { fs.rmSync(stored, { force: true }); db.deleteOne('attachments', { _id: id }); };
}

test('an image attachment has a small thumbnail with the same access rules', async ({ boardPage: page, board, baseURL }) => {
  const suffix = Date.now();
  const png = await solidPng(page, 2000, 1500, '#3366aa');
  const cleanups = [
    seed(board, `thumbpng${suffix}`, 'photo.png', 'image/png', png),
    seed(board, `thumbsvg${suffix}`, 'drawing.svg', 'image/svg+xml', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')),
    seed(board, `thumbbad${suffix}`, 'broken.png', 'image/png', Buffer.from('this is not a png')),
  ];
  try {
    db.updateOne('boards', { _id: board.boardId }, { $set: { permission: 'public' } });
    const base = `/cdn/storage/attachments/thumbpng${suffix}`;

    const thumb = await page.request.get(`${base}/thumbnail`);
    expect(thumb.status()).toBe(200);
    expect(thumb.headers()['content-type']).toBe('image/webp');
    // CacheBleed: private and revalidated, like the original.
    expect(thumb.headers()['cache-control']).toBe('private, no-cache');
    expect(thumb.headers().vary).toMatch(/Cookie/);
    expect(thumb.headers()['x-content-type-options']).toBe('nosniff');
    const body = await thumb.body();
    expect(body.toString('ascii', 0, 4)).toBe('RIFF');
    expect(body.toString('ascii', 8, 12)).toBe('WEBP');
    expect(await imageDimensions(page, body, 'image/webp')).toEqual([512, 384]);
    expect(body.length).toBeLessThan(png.length);
    // Revalidation, and the original is untouched.
    const again = await page.request.get(`${base}/thumbnail`, { headers: { 'If-None-Match': thumb.headers().etag } });
    expect(again.status()).toBe(304);
    const original = await page.request.get(base);
    expect(original.status()).toBe(200);
    expect(Buffer.compare(await original.body(), png)).toBe(0);

    // SVG has no thumbnail; a damaged image falls back to its original.
    expect((await page.request.get(`/cdn/storage/attachments/thumbsvg${suffix}/thumbnail`)).status()).toBe(404);
    const broken = await page.request.get(`/cdn/storage/attachments/thumbbad${suffix}/thumbnail`, { maxRedirects: 0 });
    expect(broken.status()).toBe(302);
    expect(broken.headers().location).toMatch(new RegExp(`/cdn/storage/attachments/thumbbad${suffix}$`));

    // The card gallery shows the thumbnail, not the original.
    await openBoard(page, board.boardId, board.slug);
    await page.locator('.minicard', { hasText: 'Alpha Card' }).first().locator('.minicard-title').click();
    await expect(page.locator('img.attachment-thumbnail[title="photo.png"]')).toHaveAttribute('src', new RegExp(`${base}/thumbnail$`));

    // Negative: on a private board, nobody signed out reads it.
    db.updateOne('boards', { _id: board.boardId }, { $set: { permission: 'private' } });
    const anonymous = await playwrightRequest.newContext({ baseURL });
    try {
      expect((await anonymous.get(`${base}/thumbnail`)).status()).toBe(403);
      expect((await anonymous.get(base)).status()).toBe(403);
    } finally {
      await anonymous.dispose();
    }
  } finally {
    cleanups.forEach(cleanup => cleanup());
  }
});

// CacheBleed (GHSA-w3qg-pf27-g68r): a file behind an access check is never
// stored by a shared cache, and the browser revalidates it, so removing a
// member or making a board private takes effect on the next request.
test('a private attachment is private and revalidated in every response', async ({ boardPage: page, board, baseURL }) => {
  const id = `cachebleed${Date.now()}`;
  const png = await solidPng(page, 64, 48, '#aa3366');
  const cleanup = seed(board, id, 'secret.png', 'image/png', png);
  try {
    db.updateOne('boards', { _id: board.boardId }, { $set: { permission: 'private' } });
    const base = `/cdn/storage/attachments/${id}`;
    const expectPrivate = response => {
      expect(response.headers()['cache-control']).toBe('private, no-cache');
      expect(response.headers().vary).toMatch(/Cookie/);
      expect(response.headers().vary).toMatch(/Authorization/);
      expect(response.headers().vary).toMatch(/X-Auth-Token/);
    };
    for (const url of [base, `${base}?download=1`, `${base}/thumbnail`]) {
      const response = await page.request.get(url);
      expect(response.status(), url).toBe(200);
      expectPrivate(response);
      // A 304 stands for the 200 and carries the same policy.
      const etag = response.headers().etag;
      if (etag) {
        const again = await page.request.get(url, { headers: { 'If-None-Match': etag } });
        if (again.status() === 304) expectPrivate(again);
      }
    }

    // Negative: without credentials the origin refuses, and nothing above told
    // a cache it could answer this request instead.
    const anonymous = await playwrightRequest.newContext({ baseURL });
    try {
      expect((await anonymous.get(base)).status()).toBe(403);
      expect((await anonymous.get(`${base}?download=1`)).status()).toBe(403);
    } finally {
      await anonymous.dispose();
    }

    // A public board gets the same policy: it can be made private later, and a
    // copy cached as public would outlive that. Meteor-Files' own route too.
    db.updateOne('boards', { _id: board.boardId }, { $set: { permission: 'public' } });
    for (const url of [base, `${base}/original/${id}.png`]) {
      const response = await page.request.get(url);
      expect(response.status(), url).toBe(200);
      expectPrivate(response);
    }
    db.updateOne('boards', { _id: board.boardId }, { $set: { permission: 'private' } });

    // The attachment row shows it to the member as before.
    await openBoard(page, board.boardId, board.slug);
    await page.locator('.minicard', { hasText: 'Alpha Card' }).first().locator('.minicard-title').click();
    await expect(page.locator('img.attachment-thumbnail[title="secret.png"]')).toBeVisible();
  } finally {
    cleanup();
  }
});

test('the card displays DXF and legacy Office thumbnails and keeps extension fallbacks', async ({
  boardPage: page, board, baseURL,
}) => {
  const { sampleDxf, sampleDoc, sampleXls, samplePpt } = require('../../lib/documentThumbnailFixtures.cjs');
  const id = `thumbcadlegacy${Date.now()}`;
  const files = [
    ['part.dxf', 'image/vnd.dxf', sampleDxf(), [512, 512]],
    ['order.doc', 'application/msword', sampleDoc(), [512, 512]],
    ['order.xls', 'application/vnd.ms-excel', sampleXls(), [512, 320]],
    ['brief.ppt', 'application/vnd.ms-powerpoint', samplePpt(), [512, 512]],
    ['binary.dxf', 'application/dxf', Buffer.from('AutoCAD Binary DXF\r\n\0')],
    ['broken.xls', 'application/vnd.ms-excel', Buffer.from('broken')],
  ];
  const cleanups = files.map(([name, type, data], index) => seed(board, id + index, name, type, data));
  try {
    await openBoard(page, board.boardId, board.slug);
    await page.locator('.minicard', { hasText: 'Alpha Card' }).first().locator('.minicard-title').click();
    for (const [name, , , dimensions] of files) {
      const attachment = page.locator('.attachment-item', { hasText: name });
      await attachment.scrollIntoViewIfNeeded();
      if (dimensions) {
        const image = attachment.locator('img.attachment-document-thumbnail');
        await expect(image).toBeVisible();
        await expect.poll(() => image.evaluate(img => [img.naturalWidth, img.naturalHeight])).toEqual(dimensions);
      } else {
        const tile = attachment.locator('.attachment-document-fallback');
        await expect(tile).toBeVisible();
        await expect(tile).toHaveText(name.split('.').pop());
      }
    }
    const anonymous = await playwrightRequest.newContext({ baseURL });
    try {
      for (const index of [0, 2]) {
        const response = await anonymous.get(`/cdn/storage/attachments/${id}${index}/thumbnail`);
        expect(response.status()).toBe(403);
      }
    } finally { await anonymous.dispose(); }

    db.updateOne('boards', { _id: board.boardId }, { $set: { allowsAttachmentPreviewsOnCard: false } });
    await openBoard(page, board.boardId, board.slug);
    await page.locator('.minicard', { hasText: 'Alpha Card' }).first().locator('.minicard-title').click();
    await expect(page.locator('img.attachment-document-thumbnail')).toHaveCount(0);
  } finally { cleanups.forEach(cleanup => cleanup()); }
});

test('generic JFIF and JPE attachments get thumbnails and Excel previews', async ({ boardPage: page, board }) => {
  const { unzipSync } = require('fflate');
  const jpeg = Buffer.from(await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 20;
    canvas.height = 10;
    const context = canvas.getContext('2d');
    context.fillStyle = '#3366aa';
    context.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg').split(',')[1];
  }), 'base64');
  const cardId = db.findCardIdByTitle({ boardId: board.boardId, title: 'Alpha Card' });
  await page.goto(`/b/${board.boardId}/${board.slug}/${cardId}`);
  for (const extension of ['JFIF', 'JPE']) {
    const name = `photo.${extension}`;
    const scope = { 'meta.cardId': cardId, name };
    await page.locator('.card-attachmentGallery .js-add-attachment').click();
    await page.locator('.js-pop-over input.js-attach-file').setInputFiles({
      name, mimeType: 'application/octet-stream', buffer: jpeg,
    });
    await expect.poll(() => db.findOne('attachments', scope)?._id).toBeTruthy();
    const { _id: id } = db.findOne('attachments', scope);
    const base = `/cdn/storage/attachments/${id}`;
    expect((await page.request.get(`${base}/thumbnail`)).status()).toBe(200);
    const original = await page.request.get(`${base}/original/${name}`);
    expect(original.status()).toBe(200);
    expect(await original.body()).toEqual(jpeg);
  }
  const workbook = await page.request.get(`/api/boards/${board.boardId}/exportExcel`);
  expect(workbook.status()).toBe(200);
  const files = unzipSync(new Uint8Array(await workbook.body()));
  expect(Object.keys(files).filter(name => /^xl\/media\//.test(name)).length).toBeGreaterThan(0);
});

test('BMP uploads get previews with generic and Windows bitmap MIME types', async ({ boardPage: page, board }) => {
  const { unzipSync } = require('fflate');
  const bmp = Buffer.alloc(58);
  bmp.write('BM');
  bmp.writeUInt32LE(bmp.length, 2);
  bmp.writeUInt32LE(54, 10);
  bmp.writeUInt32LE(40, 14);
  bmp.writeUInt32LE(1, 18);
  bmp.writeUInt32LE(1, 22);
  bmp.writeUInt16LE(1, 26);
  bmp.writeUInt16LE(24, 28);
  bmp.writeUInt32LE(4, 34);
  bmp[56] = 255;

  const cardId = db.findCardIdByTitle({ boardId: board.boardId, title: 'Alpha Card' });
  await page.goto(`/b/${board.boardId}/${board.slug}/${cardId}`);
  for (const [name, mimeType] of [['generic.BMP', 'application/octet-stream'], ['windows.bmp', 'image/x-ms-bmp'], ['legacy.bmp', 'image/x-bmp']]) {
    const scope = { 'meta.cardId': cardId, name };
    await page.locator('.card-attachmentGallery .js-add-attachment').click();
    await page.locator('.js-pop-over input.js-attach-file').setInputFiles({ name, mimeType, buffer: bmp });
    await expect.poll(() => db.findOne('attachments', scope)?._id).toBeTruthy();
    const { _id: id } = db.findOne('attachments', scope);
    const base = `/cdn/storage/attachments/${id}`;
    expect((await page.request.get(`${base}/thumbnail`)).status(), name).toBe(200);
    const original = await page.request.get(`${base}/original/${name}`);
    expect(original.status()).toBe(200);
    expect(await original.body()).toEqual(bmp);
  }
  const workbook = await page.request.get(`/api/boards/${board.boardId}/exportExcel`);
  expect(workbook.status()).toBe(200);
  const files = unzipSync(new Uint8Array(await workbook.body()));
  expect(Object.keys(files).filter(name => /^xl\/media\/[^/]+$/.test(name)).length).toBeGreaterThan(0);
  expect(Object.keys(files).filter(name => /^xl\/drawings\/drawing\d+\.xml$/.test(name))
    .map(name => Buffer.from(files[name]).toString()).join('').match(/<xdr:pic[\s>]/g)).toHaveLength(3);
});

test('legacy TIFF MIME type supports thumbnails and Excel previews', async ({ boardPage: page, board }) => {
  const { unzipSync } = require('fflate');
  const tags = [
    [256, 4, 1], [257, 4, 1], [258, 3, 8], [259, 3, 1], [262, 3, 1],
    [273, 4, 134], [277, 3, 1], [278, 4, 1], [279, 4, 1], [284, 3, 1],
  ];
  const tiff = Buffer.alloc(135);
  tiff.write('II');
  tiff.writeUInt16LE(42, 2);
  tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(tags.length, 8);
  tags.forEach(([tag, type, value], index) => {
    const offset = 10 + index * 12;
    tiff.writeUInt16LE(tag, offset);
    tiff.writeUInt16LE(type, offset + 2);
    tiff.writeUInt32LE(1, offset + 4);
    tiff.writeUInt32LE(value, offset + 8);
  });
  tiff[134] = 128;
  const cardId = db.findCardIdByTitle({ boardId: board.boardId, title: 'Alpha Card' });
  await page.goto(`/b/${board.boardId}/${board.slug}/${cardId}`);
  const name = 'legacy.tiff';
  const scope = { 'meta.cardId': cardId, name };
  await page.locator('.card-attachmentGallery .js-add-attachment').click();
  await page.locator('.js-pop-over input.js-attach-file').setInputFiles({
    name, mimeType: 'image/x-tiff', buffer: tiff,
  });
  await expect.poll(() => db.findOne('attachments', scope)?._id).toBeTruthy();
  const { _id: id } = db.findOne('attachments', scope);
  const base = `/cdn/storage/attachments/${id}`;
  expect((await page.request.get(`${base}/thumbnail`)).status()).toBe(200);
  const original = await page.request.get(`${base}/original/${name}`);
  expect(original.status()).toBe(200);
  expect(await original.body()).toEqual(tiff);
  const workbook = await page.request.get(`/api/boards/${board.boardId}/exportExcel`);
  expect(workbook.status()).toBe(200);
  const files = unzipSync(new Uint8Array(await workbook.body()));
  expect(Object.keys(files).some(name => /^xl\/media\/[^/]+$/.test(name))).toBe(true);
});

test('legacy PNG MIME type supports thumbnails and Excel previews', async ({ boardPage: page, board }) => {
  const { unzipSync } = require('fflate');
  const bytes = await solidPng(page, 20, 10, '#3366aa');
  const cardId = db.findCardIdByTitle({ boardId: board.boardId, title: 'Alpha Card' });
  await page.goto(`/b/${board.boardId}/${board.slug}/${cardId}`);
  const name = 'legacy.png';
  const scope = { 'meta.cardId': cardId, name };
  await page.locator('.card-attachmentGallery .js-add-attachment').click();
  await page.locator('.js-pop-over input.js-attach-file').setInputFiles({
    name, mimeType: 'image/x-png', buffer: bytes,
  });
  await expect.poll(() => db.findOne('attachments', scope)?._id).toBeTruthy();
  const { _id: id } = db.findOne('attachments', scope);
  const base = `/cdn/storage/attachments/${id}`;
  expect((await page.request.get(`${base}/thumbnail`)).status()).toBe(200);
  const original = await page.request.get(`${base}/original/${name}`);
  expect(original.status()).toBe(200);
  expect(await original.body()).toEqual(bytes);
  const workbook = await page.request.get(`/api/boards/${board.boardId}/exportExcel`);
  expect(workbook.status()).toBe(200);
  const files = unzipSync(new Uint8Array(await workbook.body()));
  expect(Object.keys(files).some(name => /^xl\/media\/[^/]+$/.test(name))).toBe(true);
});

test('legacy JPEG MIME type supports thumbnails and Excel previews', async ({ boardPage: page, board }) => {
  const { unzipSync } = require('fflate');
  const jpeg = Buffer.from(await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 20;
    canvas.height = 10;
    const context = canvas.getContext('2d');
    context.fillStyle = '#3366aa';
    context.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg').split(',')[1];
  }), 'base64');
  const cardId = db.findCardIdByTitle({ boardId: board.boardId, title: 'Alpha Card' });
  await page.goto(`/b/${board.boardId}/${board.slug}/${cardId}`);
  for (const mimeType of ['image/jpg', 'image/x-jpeg', 'image/pjpeg']) {
    const name = `photo-${mimeType.split('/')[1]}.jpg`;
    const scope = { 'meta.cardId': cardId, name };
    await page.locator('.card-attachmentGallery .js-add-attachment').click();
    await page.locator('.js-pop-over input.js-attach-file').setInputFiles({
      name, mimeType, buffer: jpeg,
    });
    await expect.poll(() => db.findOne('attachments', scope)?._id).toBeTruthy();
    const { _id: id } = db.findOne('attachments', scope);
    const base = `/cdn/storage/attachments/${id}`;
    expect((await page.request.get(`${base}/thumbnail`)).status()).toBe(200);
    const original = await page.request.get(`${base}/original/${name}`);
    expect(original.status()).toBe(200);
    expect(await original.body()).toEqual(jpeg);
  }
  const workbook = await page.request.get(`/api/boards/${board.boardId}/exportExcel`);
  expect(workbook.status()).toBe(200);
  const files = unzipSync(new Uint8Array(await workbook.body()));
  expect(Object.keys(files).filter(name => /^xl\/drawings\/drawing\d+\.xml$/.test(name))
    .map(name => Buffer.from(files[name]).toString()).join('').match(/<xdr:pic[\s>]/g)).toHaveLength(3);
});

test('invalid uploads with image MIME types remain downloadable without previews', async ({ boardPage: page, board }) => {
  const { unzipSync } = require('fflate');
  const bytes = Buffer.from('Incomplete image data');
  const cardId = db.findCardIdByTitle({ boardId: board.boardId, title: 'Alpha Card' });
  await page.goto(`/b/${board.boardId}/${board.slug}/${cardId}`);
  for (const [name, mimeType] of [
    ['broken.bmp', 'image/x-ms-bmp'],
    ['broken.tiff', 'image/x-tiff'],
    ['broken.png', 'image/x-png'],
    ['broken.jpg', 'image/jpg'],
    ['standard.bmp', 'image/bmp'],
    ['standard.png', 'image/png'],
    ['standard.jpg', 'image/jpeg'],
    ['standard.gif', 'image/gif'],
  ]) {
    const scope = { 'meta.cardId': cardId, name };
    await page.locator('.card-attachmentGallery .js-add-attachment').click();
    await page.locator('.js-pop-over input.js-attach-file').setInputFiles({ name, mimeType, buffer: bytes });
    await expect.poll(() => db.findOne('attachments', scope)?._id).toBeTruthy();
    const { _id: id } = db.findOne('attachments', scope);
    const base = `/cdn/storage/attachments/${id}`;
    const thumbnail = await page.request.get(`${base}/thumbnail`, { maxRedirects: 0 });
    expect(thumbnail.status(), name).toBe(302);
    expect(new URL(thumbnail.headers().location, page.url()).pathname).toBe(base);
    const original = await page.request.get(`${base}/original/${name}`);
    expect(original.status()).toBe(200);
    expect(await original.body()).toEqual(bytes);
  }
  const workbook = await page.request.get(`/api/boards/${board.boardId}/exportExcel`);
  expect(workbook.status()).toBe(200);
  const files = unzipSync(new Uint8Array(await workbook.body()));
  expect(Object.keys(files).some(name => /^xl\/media\/[^/]+$/.test(name))).toBe(false);
});

test('standard PNG JPEG GIF and BMP uploads preserve their Excel previews', async ({ boardPage: page, board }) => {
  const { unzipSync } = require('fflate');
  const jpeg = Buffer.from(await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 20;
    canvas.height = 10;
    const context = canvas.getContext('2d');
    context.fillStyle = '#3366aa';
    context.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg').split(',')[1];
  }), 'base64');
  const cardId = db.findCardIdByTitle({ boardId: board.boardId, title: 'Alpha Card' });
  await page.goto(`/b/${board.boardId}/${board.slug}/${cardId}`);
  const png = await solidPng(page, 20, 10, '#aa6633');
  const gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
  const bmp = Buffer.alloc(58);
  bmp.write('BM');
  bmp.writeUInt32LE(bmp.length, 2);
  bmp.writeUInt32LE(54, 10);
  bmp.writeUInt32LE(40, 14);
  bmp.writeUInt32LE(1, 18);
  bmp.writeUInt32LE(1, 22);
  bmp.writeUInt16LE(1, 26);
  bmp.writeUInt16LE(24, 28);
  bmp.writeUInt32LE(4, 34);
  bmp[56] = 255;
  for (const [name, mimeType, bytes] of [
    ['photo.jpg', 'image/jpeg', jpeg],
    ['photo.png', 'image/png', png],
    ['photo.gif', 'image/gif', gif],
    ['photo.bmp', 'image/bmp', bmp],
  ]) {
    const scope = { 'meta.cardId': cardId, name };
    await page.locator('.card-attachmentGallery .js-add-attachment').click();
    await page.locator('.js-pop-over input.js-attach-file').setInputFiles({
      name, mimeType, buffer: bytes,
    });
    await expect.poll(() => db.findOne('attachments', scope)?._id).toBeTruthy();
    const { _id: id } = db.findOne('attachments', scope);
    const base = `/cdn/storage/attachments/${id}`;
    expect((await page.request.get(`${base}/thumbnail`)).status()).toBe(200);
    const original = await page.request.get(`${base}/original/${name}`);
    expect(original.status()).toBe(200);
    expect(await original.body()).toEqual(bytes);
  }
  const workbook = await page.request.get(`/api/boards/${board.boardId}/exportExcel`);
  expect(workbook.status()).toBe(200);
  const files = unzipSync(new Uint8Array(await workbook.body()));
  expect(Object.keys(files).filter(name => /^xl\/media\/[^/]+$/.test(name))).toHaveLength(4);
});

test('documents without rendered thumbnails show their extension on the card', async ({ boardPage: page, board }) => {
  const cleanups = [
    ['damaged.pdf', 'application/pdf'],
    ['damaged.dxf', 'image/vnd.dxf'],
    ['damaged.doc', 'application/msword'],
    ['damaged.xls', 'application/vnd.ms-excel'],
    ['damaged.ppt', 'application/vnd.ms-powerpoint'],
  ].map(([name, type]) => seed(board, db.uid('document'), name, type, Buffer.from('Incomplete document')));
  try {
    await openBoard(page, board.boardId, board.slug);
    await page.locator('.minicard', { hasText: 'Alpha Card' }).first().locator('.minicard-title').click();
    for (const ext of ['pdf', 'dxf', 'doc', 'xls', 'ppt']) {
      const row = page.locator('.attachment-item', { hasText: `damaged.${ext}` });
      await row.scrollIntoViewIfNeeded();
      await expect(row.locator('.attachment-document-fallback')).toHaveText(ext);
      await expect(row.locator('.attachment-document-fallback')).toBeVisible();
      await expect(row.locator('.js-download')).toBeVisible();
    }
  } finally {
    cleanups.forEach(cleanup => cleanup());
  }
});

test('the card displays a private PDF thumbnail and falls back for a damaged document', async ({
  boardPage: page, board, baseURL, user2,
}) => {
  const PDFDocument = require('pdfkit');
  const pdf = await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: [400, 200] });
    const chunks = [];
    doc.on('data', chunk => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.text('First page of the attachment');
    doc.end();
  });
  const id = `thumbpdf${Date.now()}`;
  const cleanups = [
    seed(board, id, 'document.pdf', 'application/pdf', pdf),
    seed(board, `${id}broken`, 'broken.pdf', 'application/pdf', Buffer.from('broken')),
  ];
  try {
    const url = `/cdn/storage/attachments/${id}/thumbnail`;
    const response = await page.request.get(url);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/webp');
    expect(response.headers()['cache-control']).toBe('private, no-cache');
    expect((await page.request.get(`/cdn/storage/attachments/${id}broken/thumbnail`, { maxRedirects: 0 })).status()).toBe(404);

    const anonymous = await playwrightRequest.newContext({ baseURL });
    try {
      expect((await anonymous.get(url)).status()).toBe(403);
    } finally { await anonymous.dispose(); }
    const outsider = await playwrightRequest.newContext({
      baseURL, extraHTTPHeaders: { Authorization: `Bearer ${user2.token}` },
    });
    try {
      expect((await outsider.get(url)).status()).toBe(404);
      expect((await outsider.get(url, { headers: { 'If-None-Match': response.headers().etag } })).status()).toBe(404);
    } finally { await outsider.dispose(); }

    await openBoard(page, board.boardId, board.slug);
    await page.locator('.minicard', { hasText: 'Alpha Card' }).first().locator('.minicard-title').click();
    const thumbnail = page.locator('img.attachment-document-thumbnail[title="document.pdf"]');
    await thumbnail.scrollIntoViewIfNeeded();
    await expect(thumbnail).toBeVisible();
    await expect.poll(() => thumbnail.evaluate(img => img.naturalWidth)).toBe(512);
    const broken = page.locator('.attachment-item', { hasText: 'broken.pdf' });
    await broken.scrollIntoViewIfNeeded();
    await expect(broken.locator('.attachment-document-fallback')).toHaveText('pdf');
    await expect(broken.locator('.attachment-document-fallback')).toBeVisible();

    db.updateOne('boards', { _id: board.boardId }, { $set: { allowsAttachmentPreviewsOnCard: false } });
    await openBoard(page, board.boardId, board.slug);
    await page.locator('.minicard', { hasText: 'Alpha Card' }).first().locator('.minicard-title').click();
    await expect(page.locator('img.attachment-document-thumbnail')).toHaveCount(0);
  } finally { cleanups.forEach(cleanup => cleanup()); }
});

test('generic PDF uploads render a card thumbnail and retain their original bytes', async ({ boardPage: page, board }) => {
  const PDFDocument = require('pdfkit');
  const bytes = await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: [400, 200] });
    const chunks = [];
    doc.on('data', chunk => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.text('First page');
    doc.addPage({ size: [200, 400] });
    doc.text('Second page');
    doc.end();
  });
  const cardId = db.findCardIdByTitle({ boardId: board.boardId, title: 'Alpha Card' });
  await page.goto(`/b/${board.boardId}/${board.slug}/${cardId}`);
  const name = 'generic.PDF';
  const scope = { 'meta.cardId': cardId, name };
  await page.locator('.card-attachmentGallery .js-add-attachment').click();
  await page.locator('.js-pop-over input.js-attach-file').setInputFiles({
    name, mimeType: 'application/octet-stream', buffer: bytes,
  });
  await expect.poll(() => db.findOne('attachments', scope)?._id).toBeTruthy();
  const { _id: id } = db.findOne('attachments', scope);
  const base = `/cdn/storage/attachments/${id}`;
  const image = page.locator('.attachment-document-thumbnail[title="generic.PDF"]');
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate(node => [node.naturalWidth, node.naturalHeight])).toEqual([512, 256]);
  const original = await page.request.get(`${base}/original/${name}`);
  expect(original.status()).toBe(200);
  expect(await original.body()).toEqual(bytes);
});

test('DXF model geometry renders in the card gallery and binary DXF falls back', async ({ boardPage: page, board, baseURL }) => {
  const dxf = Buffer.from([
    0, 'SECTION', 2, 'ENTITIES', 0, 'LWPOLYLINE', 70, 1,
    10, 0, 20, 0, 10, 100, 20, 0, 10, 100, 20, 50, 10, 0, 20, 50,
    0, 'CIRCLE', 10, 25, 20, 25, 40, 8,
    0, 'LINE', 67, 1, 10, 0, 20, 100000, 11, 100000, 21, 100000,
    0, 'ENDSEC', 0, 'EOF', '',
  ].join('\n'));
  const id = db.uid('dxf');
  const incomplete = Buffer.from(dxf.toString().replace('0\nENDSEC',
    '0\nPOLYLINE\n70\n0\n0\nVERTEX\n10\n5\n20\n5\n0\nENDSEC'));
  const cleanups = [
    seed(board, id, 'part.dxf', 'application/octet-stream', dxf),
    seed(board, id + 'incomplete', 'incomplete.dxf', 'image/vnd.dxf', incomplete),
    seed(board, id + 'broken', 'binary.dxf', 'application/dxf', Buffer.from('AutoCAD Binary DXF\r\n\0')),
  ];
  try {
    await openBoard(page, board.boardId, board.slug);
    await page.locator('.minicard', { hasText: 'Alpha Card' }).first().locator('.minicard-title').click();
    const image = page.locator('.attachment-document-thumbnail[title="part.dxf"]');
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(node => [node.naturalWidth, node.naturalHeight])).toEqual([512, 512]);
    const pixels = await image.evaluate(node => {
      const canvas = document.createElement('canvas');
      canvas.width = node.naturalWidth;
      canvas.height = node.naturalHeight;
      const context = canvas.getContext('2d');
      context.drawImage(node, 0, 0);
      return [[16, 136], [256, 256]].map(([x, y]) =>
        Array.from(context.getImageData(x, y, 1, 1).data));
    });
    expect(pixels[0].slice(0, 3).every(channel => channel < 80)).toBe(true);
    expect(pixels[1]).toEqual([255, 255, 255, 255]);
    const original = await page.request.get(`/cdn/storage/attachments/${id}/original/part.dxf`);
    expect(original.status()).toBe(200);
    expect(await original.body()).toEqual(dxf);
    const fallback = page.locator('.attachment-item', { hasText: 'binary.dxf' }).locator('.attachment-document-fallback');
    await fallback.scrollIntoViewIfNeeded();
    await expect(fallback).toBeVisible();
    await expect(fallback).toHaveText('dxf');
    const incompleteURL = `/cdn/storage/attachments/${id}incomplete`;
    expect((await page.request.get(`${incompleteURL}/thumbnail`)).status()).toBe(404);
    const incompleteOriginal = await page.request.get(`${incompleteURL}/original/incomplete.dxf`);
    expect(incompleteOriginal.status()).toBe(200);
    expect(await incompleteOriginal.body()).toEqual(incomplete);
    const anonymous = await playwrightRequest.newContext({ baseURL });
    try {
      expect((await anonymous.get(`/cdn/storage/attachments/${id}/thumbnail`)).status()).toBe(403);
    } finally { await anonymous.dispose(); }
  } finally { cleanups.forEach(cleanup => cleanup()); }
});

test('oversized documents keep their original downloads when thumbnails are declined', async ({ boardPage: page, board }) => {
  const dxf = Buffer.from('0\nSECTION\n2\nENTITIES\n0\nLINE\n10\n0\n20\n0\n11\n10\n21\n10\n0\nENDSEC\n0\nEOF\n');
  const files = [
    ['oversized.dxf', 'image/vnd.dxf', Buffer.concat([dxf, Buffer.alloc(2 * 1024 * 1024, 32)])],
    ['oversized.pdf', 'application/pdf', Buffer.alloc(16 * 1024 * 1024 + 1, 32)],
  ];
  const cleanups = [];
  try {
    for (const [name, type, bytes] of files) {
      const id = db.uid('oversized');
      cleanups.push(seed(board, id, name, type, bytes));
      const base = `/cdn/storage/attachments/${id}`;
      expect((await page.request.get(`${base}/thumbnail`, { maxRedirects: 0 })).status()).toBe(404);
      const original = await page.request.get(`${base}/original/${name}`);
      expect(original.status()).toBe(200);
      const body = await original.body();
      expect(body.length).toBe(bytes.length);
      expect(createHash('sha256').update(body).digest('hex')).toBe(createHash('sha256').update(bytes).digest('hex'));
    }
  } finally { cleanups.forEach(cleanup => cleanup()); }
});

test('legacy Word documents show private card thumbnails and encrypted files fall back', async ({ boardPage: page, board, baseURL }) => {
  const { sampleDoc } = require('../../lib/wordThumbnailFixture.cjs');
  const bytes = sampleDoc();
  const id = db.uid('word');
  const cleanups = [
    seed(board, id, 'order.doc', 'application/msword', bytes),
    seed(board, id + 'encrypted', 'encrypted.doc', 'application/msword', sampleDoc({ encrypted: true })),
  ];
  try {
    await openBoard(page, board.boardId, board.slug);
    await page.locator('.minicard', { hasText: 'Alpha Card' }).first().locator('.minicard-title').click();
    const image = page.locator('.attachment-document-thumbnail[title="order.doc"]');
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(node => [node.naturalWidth, node.naturalHeight])).toEqual([512, 512]);
    expect(await image.evaluate(node => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 512;
      const context = canvas.getContext('2d');
      context.drawImage(node, 0, 0);
      return context.getImageData(24, 24, 160, 50).data.some((value, index) => index % 4 !== 3 && value < 100);
    })).toBe(true);
    const fallback = page.locator('.attachment-item', { hasText: 'encrypted.doc' }).locator('.attachment-document-fallback');
    await fallback.scrollIntoViewIfNeeded();
    await expect(fallback).toBeVisible();
    await expect(fallback).toHaveText('doc');
    const base = `/cdn/storage/attachments/${id}`;
    const original = await page.request.get(`${base}/original/order.doc`);
    expect(original.status()).toBe(200);
    expect(await original.body()).toEqual(bytes);
    const anonymous = await playwrightRequest.newContext({ baseURL });
    try {
      expect((await anonymous.get(`${base}/thumbnail`)).status()).toBe(403);
    } finally { await anonymous.dispose(); }
  } finally { cleanups.forEach(cleanup => cleanup()); }
});

test('legacy Excel workbooks show private first-sheet thumbnails', async ({ boardPage: page, board, baseURL }) => {
  const { sampleXls } = require('../../lib/excelThumbnailFixture.cjs');
  const bytes = sampleXls();
  const id = db.uid('excel');
  const cleanups = [
    seed(board, id, 'order.xls', 'application/vnd.ms-excel', bytes),
    seed(board, id + 'broken', 'broken.xls', 'application/vnd.ms-excel', Buffer.from('broken workbook')),
  ];
  try {
    await openBoard(page, board.boardId, board.slug);
    await page.locator('.minicard', { hasText: 'Alpha Card' }).first().locator('.minicard-title').click();
    const image = page.locator('.attachment-document-thumbnail[title="order.xls"]');
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(node => [node.naturalWidth, node.naturalHeight])).toEqual([512, 320]);
    expect(await image.evaluate(node => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 320;
      const context = canvas.getContext('2d');
      context.drawImage(node, 0, 0);
      return context.getImageData(24, 24, 160, 50).data.some((value, index) => index % 4 !== 3 && value < 100);
    })).toBe(true);
    const fallback = page.locator('.attachment-item', { hasText: 'broken.xls' }).locator('.attachment-document-fallback');
    await fallback.scrollIntoViewIfNeeded();
    await expect(fallback).toBeVisible();
    await expect(fallback).toHaveText('xls');
    const base = `/cdn/storage/attachments/${id}`;
    const original = await page.request.get(`${base}/original/order.xls`);
    expect(original.status()).toBe(200);
    expect(await original.body()).toEqual(bytes);
    const anonymous = await playwrightRequest.newContext({ baseURL });
    try {
      expect((await anonymous.get(`${base}/thumbnail`)).status()).toBe(403);
    } finally { await anonymous.dispose(); }
  } finally { cleanups.forEach(cleanup => cleanup()); }
});

test('legacy PowerPoint presentations show private first-slide thumbnails', async ({ boardPage: page, board, baseURL }) => {
  const { samplePpt } = require('../../lib/powerPointThumbnailFixture.cjs');
  const bytes = samplePpt();
  const id = db.uid('powerpoint');
  const cleanups = [
    seed(board, id, 'order.ppt', 'application/vnd.ms-powerpoint', bytes),
    seed(board, id + 'broken', 'broken.ppt', 'application/vnd.ms-powerpoint', Buffer.from('broken presentation')),
  ];
  try {
    await openBoard(page, board.boardId, board.slug);
    await page.locator('.minicard', { hasText: 'Alpha Card' }).first().locator('.minicard-title').click();
    const image = page.locator('.attachment-document-thumbnail[title="order.ppt"]');
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(node => [node.naturalWidth, node.naturalHeight])).toEqual([512, 512]);
    expect(await image.evaluate(node => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const context = canvas.getContext('2d');
      context.drawImage(node, 0, 0);
      return context.getImageData(24, 24, 160, 50).data.some((value, index) => index % 4 !== 3 && value < 100);
    })).toBe(true);
    const fallback = page.locator('.attachment-item', { hasText: 'broken.ppt' }).locator('.attachment-document-fallback');
    await fallback.scrollIntoViewIfNeeded();
    await expect(fallback).toBeVisible();
    await expect(fallback).toHaveText('ppt');
    const base = `/cdn/storage/attachments/${id}`;
    const original = await page.request.get(`${base}/original/order.ppt`);
    expect(original.status()).toBe(200);
    expect(await original.body()).toEqual(bytes);
    const anonymous = await playwrightRequest.newContext({ baseURL });
    try {
      expect((await anonymous.get(`${base}/thumbnail`)).status()).toBe(403);
    } finally { await anonymous.dispose(); }
  } finally { cleanups.forEach(cleanup => cleanup()); }
});
