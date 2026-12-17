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
    expect(db.find('attachments', { 'meta.cardId': card, name: 'dot.png' })).toHaveLength(1);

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

test('legacy filesystem images have private thumbnails and export their original bytes', async ({ boardPage: page, board, user, baseURL }) => {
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
      meta: { boardId, cardId }, versions: { original: { storage: 'fs', path: stored, name, type: 'image/png', size: bytes.length } },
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
  } finally {
    await anonymous.dispose();
    db.deleteOne('attachments', { _id: id });
    fs.rmSync(stored, { force: true });
  }
});
