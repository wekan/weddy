'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { unzipSync } = require('fflate');

test('portable raster uploads render thumbnails and retain original bytes', async ({ boardPage: page, board }) => {
  const pcxHeader = Buffer.alloc(128);
  pcxHeader.set([10, 5, 0, 1]);
  pcxHeader.writeUInt16LE(1, 8);
  pcxHeader[65] = 1;
  pcxHeader.writeUInt16LE(2, 66);
  const sgiHeader = Buffer.alloc(512);
  sgiHeader.set([1, 218, 0, 1, 0, 3, 0, 2, 0, 1, 0, 4]);
  sgiHeader.writeUInt32BE(255, 16);
  const sgiPacked = Buffer.concat([sgiHeader, Buffer.alloc(32), Buffer.from([
    130, 255, 0, 0, 2, 0, 0, 130, 0, 255, 0, 130, 128, 255, 0,
  ])]);
  sgiPacked[2] = 1;
  [544, 548, 551, 555, 4, 3, 4, 4].forEach((value, i) => sgiPacked.writeUInt32BE(value, 512 + 4 * i));
  const damaged = Buffer.from(sgiPacked);
  damaged.writeUInt32BE(0xffffffff, 512);
  const fixtures = new Map([
    ['pixels.rgba', Buffer.concat([sgiHeader, Buffer.from([255, 0, 0, 0, 0, 255, 128, 255])])],
    ['pixels.sgi', sgiPacked],
    ['damaged.sgi', damaged],
    ['pixel.qoi', Buffer.concat([Buffer.from('qoif'), Buffer.from([
      0, 0, 0, 1, 0, 0, 0, 1, 4, 0, 255, 255, 0, 0, 128, 0, 0, 0, 0, 0, 0, 0, 1,
    ])])],
    ['pixel.farbfeld', Buffer.from('6661726266656c640000000100000001ffff000000008080', 'hex')],
    ['pixels.wbmp', Buffer.from([0, 0, 2, 1, 128])],
    ['pixels.ppm', Buffer.concat([Buffer.from('P6\n2 1\n255\n'), Buffer.from([255, 0, 0, 0, 0, 255])])],
    ['pixels.xbm', Buffer.from('#define sample_width 2\n#define sample_height 1\nstatic unsigned char sample_bits[] = {0x01};')],
    ['pixels.pam', Buffer.concat([
      Buffer.from('P7\nWIDTH 2\nHEIGHT 1\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n'),
      Buffer.from([255, 0, 0, 128, 0, 0, 255, 255]),
    ])],
    ['pixels.tga', Buffer.from('0000020000000000000000000200010018200000ffff0000', 'hex')],
    ['pixels.pcx', Buffer.concat([pcxHeader, Buffer.from([0x40, 0])])],
    ['pixels.pfm', Buffer.concat([
      Buffer.from('PF\n2 1\n1.0\n'),
      Buffer.from('3f800000000000000000000000000000000000003f800000', 'hex'),
    ])],
    ['pixels.ras', Buffer.concat([
      Buffer.from('59a66a9500000002000000010000001800000006000000010000000000000000', 'hex'),
      Buffer.from([0, 0, 255, 255, 0, 0]),
    ])],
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
    if (name.startsWith('damaged.')) {
      if (thumbnail.status() === 302) {
        expect(thumbnail.headers().location).toBe(base);
      } else {
        expect(thumbnail.status()).toBe(404);
      }
    } else {
      expect(thumbnail.status(), name).toBe(200);
      expect(thumbnail.headers()['content-type']).toMatch(/^image\/(webp|png|jpeg)$/);
      const decoded = await page.evaluate(async url => {
        const image = new Image();
        image.src = url;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        return {
          dimensions: [canvas.width, canvas.height],
          firstPixel: Array.from(context.getImageData(0, 0, 1, 1).data),
        };
      }, `${base}/thumbnail`);
      expect(decoded.dimensions).toEqual([name.startsWith('pixels') ? 2 : 1, 1]);
      if (['pixel.qoi', 'pixel.farbfeld', 'pixels.pam', 'pixels.sgi', 'pixels.rgba'].includes(name)) {
        const [red, green, blue, alpha] = decoded.firstPixel;
        expect(alpha).toBe(128);
        expect(red).toBeGreaterThan(240);
        expect(green).toBeLessThan(16);
        expect(blue).toBeLessThan(16);
      }
    }
    const original = await page.request.get(`${base}/original/${name}`);
    expect(original.status()).toBe(200);
    expect(await original.body()).toEqual(buffer);
  }
  const workbook = await page.request.get(`/api/boards/${board.boardId}/exportExcel`);
  expect(workbook.status()).toBe(200);
  const files = unzipSync(new Uint8Array(await workbook.body()));
  expect(Object.keys(files).filter(name => /^xl\/media\/[^/]+$/.test(name))).toHaveLength(fixtures.size - 2);
});
