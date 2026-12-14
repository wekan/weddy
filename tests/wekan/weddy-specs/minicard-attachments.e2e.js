'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('minicard attachment names and counts follow independent settings and exclude deleted files', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const boardSelector = { _id: boardId };
  const path = `/b/${boardId}/${board.slug}`;
  const mini = page.locator(`.js-minicard[data-card-id="${cardId}"]`);
  const count = mini.locator('.minicard-attachment-count');
  const names = mini.locator('.minicard-attachment-name');
  await page.goto(`${path}/${cardId}`);
  for (const name of ['first.txt', 'second.txt']) {
    await page.locator('.card-attachmentGallery .js-add-attachment').click();
    await page.locator('.js-pop-over input.js-attach-file').setInputFiles({
      name, mimeType: 'text/plain', buffer: Buffer.from(name),
    });
    await expect.poll(() => db.findOne('attachments', { 'meta.cardId': cardId, name })?._id).toBeTruthy();
    await expect(page.locator('.js-pop-over input.js-attach-file')).toHaveCount(0);
  }
  db.updateOne('boards', boardSelector, { $set: { allowsBadgeAttachmentOnMinicard: true } });
  await page.goto(path);
  await expect(count).toHaveText('2');
  await expect(names).toHaveCount(0);

  const first = db.findOne('attachments', { 'meta.cardId': cardId, name: 'first.txt' });
  const removed = await page.request.delete(`/api/attachment/delete/${first._id}`, {
    headers: { Authorization: `Bearer ${user.token}` },
  });
  expect(removed.ok()).toBe(true);
  db.updateOne('boards', boardSelector, { $set: { allowsAttachmentListOnMinicard: true } });
  await page.reload();
  await expect(count).toHaveText('1');
  await expect(names).toHaveText(['second.txt']);

  db.updateOne('boards', boardSelector, { $set: { allowsBadgeAttachmentOnMinicard: false } });
  await page.reload();
  await expect(count).toHaveCount(0);
  await expect(names).toHaveText(['second.txt']);
});
