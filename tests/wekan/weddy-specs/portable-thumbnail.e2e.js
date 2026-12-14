'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('portable raster uploads render thumbnails and retain original bytes', async ({ boardPage: page, board }) => {
  const fixtures = new Map([
    ['pixel.qoi', Buffer.concat([Buffer.from('qoif'), Buffer.from([
      0, 0, 0, 1, 0, 0, 0, 1, 4, 0, 255, 255, 0, 0, 128, 0, 0, 0, 0, 0, 0, 0, 1,
    ])])],
    ['pixel.farbfeld', Buffer.from('6661726266656c640000000100000001ffff000000008080', 'hex')],
    ['pixels.wbmp', Buffer.from([0, 0, 2, 1, 128])],
    ['pixels.ppm', Buffer.concat([Buffer.from('P6\n2 1\n255\n'), Buffer.from([255, 0, 0, 0, 0, 255])])],
    ['damaged.qoi', Buffer.from('qoif')],
  ]);
  const cardId = db.findCardIdByTitle({ boardId: board.boardId, title: 'Alpha Card' });
  await page.goto(`/b/${board.boardId}/${board.slug}/${cardId}`);
  for (const [name, buffer] of fixtures) {
    await page.locator('.card-attachmentGallery .js-add-attachment').click();
    await page.locator('.js-pop-over input.js-attach-file').setInputFiles({
      name, mimeType: 'application/octet-stream', buffer,
    });
    const scope = { 'meta.cardId': cardId, name };
    await expect.poll(() => db.findOne('attachments', scope)?._id).toBeTruthy();
    const { _id: id } = db.findOne('attachments', scope);
    const base = `/cdn/storage/attachments/${id}`;
    const thumbnail = await page.request.get(`${base}/thumbnail`, { maxRedirects: 0 });
    if (name === 'damaged.qoi') {
      if (thumbnail.status() === 302) {
        expect(thumbnail.headers().location).toBe(base);
      } else {
        expect(thumbnail.status()).toBe(404);
      }
    } else {
      expect(thumbnail.status()).toBe(200);
      expect(thumbnail.headers()['content-type']).toMatch(/^image\/(webp|png|jpeg)$/);
      await expect.poll(() => page.evaluate(async url => {
        const image = new Image();
        image.src = url;
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      }, `${base}/thumbnail`)).toEqual([name.startsWith('pixels') ? 2 : 1, 1]);
    }
    const original = await page.request.get(`${base}/original/${name}`);
    expect(original.status()).toBe(200);
    expect(await original.body()).toEqual(buffer);
  }
});
