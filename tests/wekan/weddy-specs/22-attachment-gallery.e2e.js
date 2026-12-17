'use strict';
// WeKan's attachmentGallery on Weddy: the "+" opens cardAttachmentsPopup, a
// file from the computer is uploaded and shown as a tile, and its tile opens
// the image in attachmentViewer, which closes again.
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

// A 1x1 PNG.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

test('a file uploaded from the gallery is a tile that opens in the viewer', async ({ boardPage: page, board }) => {
  const card = db.findCardIdByTitle({ boardId: board.boardId, title: 'Alpha Card' });
  try {
    await page.goto(`/b/${board.boardId}/${board.slug}/${card}`);
    const gallery = page.locator('.board-wrapper > .js-card-details .card-attachmentGallery');
    await gallery.locator('.js-add-attachment').click();
    await expect(page.locator('.js-pop-over .js-computer-upload')).toBeVisible();
    await page.locator('.js-pop-over input.js-attach-file').setInputFiles({ name: 'dot.png', mimeType: 'image/png', buffer: png });
    const tile = page.locator('.board-wrapper > .js-card-details .card-attachmentGallery .attachment-item').filter({ hasText: 'dot.png' });
    await expect(tile).toBeVisible();
    const uploads = db.find('attachments', { 'meta.cardId': card, name: 'dot.png' });
    expect(uploads).toHaveLength(1);
    const original = uploads[0].versions.original;
    expect(original).toMatchObject({ storage: 'fs', extension: 'png', type: 'image/png', size: png.length });
    expect(require('node:fs').readFileSync(original.path)).toEqual(png);

    await tile.locator('.open-preview').click();
    await expect(page.locator('#viewer-overlay')).toBeVisible();
    await expect(page.locator('#image-viewer')).toBeVisible();
    await expect(page.locator('#attachment-name')).toHaveText('dot.png');
    await page.locator('#viewer-close').click();
    await expect(page.locator('#viewer-overlay')).toBeHidden();
  } finally {
    db.deleteMany('attachments', { 'meta.cardId': card });
  }
});

test('legacy filesystem images support private previews, exports, downloads and independent card copies', async ({ boardPage: page, board, user, user2, baseURL, browser }) => {
  const fs = require('node:fs');
  const path = require('node:path');
  const { unzipSync } = require('fflate');
  const { solidPng } = require('../tests/playwright/helpers/images');
  const { request } = require('@playwright/test');
  const { boardId } = board;
  const cardId = db.findCardIdByTitle({ boardId, title: 'Alpha Card' });
  const id = db.uid('legacyimage');
  const name = 'legacy.png';
  const bytes = await solidPng(page, 800, 600, '#3366aa');
  const stored = path.join(process.env.WEKAN_FILES_PATH, 'attachments', id);
  const anonymous = await request.newContext({ baseURL });
  const download = async route => {
    const response = await page.request.get(`/api/boards/${boardId}/${route}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status(), route).toBe(200);
    return response;
  };
  try {
    fs.mkdirSync(path.dirname(stored), { recursive: true });
    fs.writeFileSync(stored, bytes);
    db.insertOne('attachments', {
      _id: id, name, size: bytes.length, type: 'image/png', extension: 'png', isImage: true,
      createdAt: new Date(), userId: user.id,
      meta: { boardId, cardId, listId: board.listIds[0], swimlaneId: board.swimlaneId }, versions: { original: { storage: 'fs', path: stored, name, type: 'image/png', size: bytes.length } },
    });
    const thumbnail = `/cdn/storage/attachments/${id}/thumbnail`;
    expect((await anonymous.get(thumbnail)).status()).toBe(403);
    const preview = await page.request.get(thumbnail, { maxRedirects: 0 });
    expect(preview.status()).toBe(200);
    expect(preview.headers()['cache-control']).toBe('private, no-cache');
    expect(preview.headers()['content-type']).toBe('image/webp');
    const excel = unzipSync(await (await download('exportExcel')).body());
    expect(Object.keys(excel).some(key => key.startsWith('xl/media/'))).toBe(true);
    const zip = unzipSync(await (await download('exportZip')).body());
    expect(Object.values(zip).some(data => bytes.equals(data))).toBe(true);
    for (const route of ['export?attachments=true', 'export?attachments=true&archived=false']) {
      const json = await (await download(route)).json();
      expect(json.attachments.find(item => item._id === id).file, route).toBe(bytes.toString('base64'));
    }
    const original = await page.request.get(`/cdn/storage/attachments/${id}/original/${name}`);
    expect(await original.body()).toEqual(bytes);
    const headers = { Authorization: `Bearer ${user.token}` };
    const downloadPath = `/api/attachment/download/${id}`;
    const encoded = await page.request.get(downloadPath, { headers });
    expect(encoded.status()).toBe(200);
    expect((await encoded.json()).base64Data).toBe(bytes.toString('base64'));
    const raw = await page.request.get(downloadPath + '?raw=1', { headers });
    expect(raw.status()).toBe(200);
    expect(await raw.body()).toEqual(bytes);
    if (process.env.WEKAN_PLAYWRIGHT_TARGET === 'welite-html5') {
      const native = await browser.newContext({ baseURL, userAgent: 'Welite-test', javaScriptEnabled: false });
      try {
        const route = `/board/attachment?id=${boardId}&card=${cardId}&file=${id}`;
        expect((await native.request.get(route)).status()).toBe(404);
        db.addBoardMember({ boardId, userId: user2.id });
        db.updateOne('users', { _id: user2.id }, { $set: {
          'services.password.bcrypt': '$2b$04$......................b8CYpLYfgS/XMWDCU3/.oCRJREnOf3y',
        } });
        const login = await native.newPage();
        await login.goto('/sign-in?lang=en');
        await login.locator('input[name="username"]').fill(user2.username);
        await login.locator('input[name="password"]').fill('test-password');
        await login.getByRole('button', { name: 'Log In', exact: true }).click();
        const session = await login.locator('input[name="sessionId"]').first().inputValue();
        const file = await native.request.get(route + '&sessionId=' + session);
        expect(file.status()).toBe(200);
        expect(await file.body()).toEqual(bytes);
      } finally {
        await native.close();
      }
    }
    const destination = db.seedBoard({ ownerId: user.id });
    try {
      const copy = await page.request.post(`/api/boards/${boardId}/lists/${board.listIds[0]}/cards/${cardId}/copy`, {
        headers, data: { toBoardId: destination.boardId, toListId: destination.listIds[0], toSwimlaneId: destination.swimlaneId },
      });
      expect(copy.status()).toBe(200);
      const copied = db.findOne('attachments', { 'meta.boardId': destination.boardId, name });
      expect(copied?._id).toBeTruthy();
      expect(copied._id).not.toBe(id);
      expect(fs.readFileSync(stored)).toEqual(bytes);
      fs.unlinkSync(stored);
      const independent = await page.request.get(`/api/attachment/download/${copied._id}?raw=1`, { headers });
      expect(independent.status()).toBe(200);
      expect(await independent.body()).toEqual(bytes);
    } finally {
      db.cleanup({ boardIds: [destination.boardId] });
    }
  } finally {
    await anonymous.dispose();
    db.deleteOne('attachments', { _id: id });
    fs.rmSync(stored, { force: true });
  }
});

for (const attachments of [true, false]) test(`board copy with attachments=${attachments} handles legacy files and covers`, async ({ boardPage: page, board, user }) => {
  const fs = require('node:fs');
  const path = require('node:path');
  const { boardId } = board;
  const cardId = db.findCardIdByTitle({ boardId, title: 'Alpha Card' });
  const id = db.uid('attachment');
  const filename = path.join(process.env.WEKAN_FILES_PATH, 'attachments', id + '.txt');
  const bytes = Buffer.from('Independent board attachment');
  let copyId;
  try {
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    fs.writeFileSync(filename, bytes);
    db.insertOne('attachments', {
      _id: id, name: id + '.txt', extension: 'txt', size: bytes.length, type: 'text/plain', userId: user.id,
      meta: { boardId, cardId },
      versions: { original: { storage: 'fs', path: filename, size: bytes.length, extension: 'txt', type: 'text/plain' } },
    });
    db.updateOne('cards', { _id: cardId }, { $set: { coverId: id } });
    copyId = await page.evaluate(({ boardId, attachments }) =>
      Meteor.callAsync('copyBoard', boardId, { copyOptions: { attachments } }), { boardId, attachments });
    const card = db.findOne('cards', { boardId: copyId, title: 'Alpha Card' });
    expect(card._id).not.toBe(cardId);
    expect(db.findOne('cards', { _id: cardId }).coverId).toBe(id);
    expect(fs.readFileSync(filename)).toEqual(bytes);
    fs.unlinkSync(filename);
    const files = db.find('attachments', { 'meta.boardId': copyId });
    expect(files).toHaveLength(attachments ? 1 : 0);
    if (attachments) {
      expect(files[0]._id).not.toBe(id);
      expect(files[0].meta.cardId).toBe(card._id);
      expect(card.coverId).toBe(files[0]._id);
      const response = await page.request.get(`/api/attachment/download/${card.coverId}?raw=1`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      expect(response.status()).toBe(200);
      expect(await response.body()).toEqual(bytes);
    } else expect(card.coverId).toBeFalsy();
  } finally {
    fs.rmSync(filename, { force: true });
    db.deleteOne('attachments', { _id: id });
    if (copyId) db.cleanup({ boardIds: [copyId] });
  }
});
