'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('Card History shows the name of a removed attachment', async ({ boardPage: page, board, user }) => {
  const boardId = board.boardId;
  const cardId = db.findOne('cards', { boardId })._id;
  const name = 'review-notes.txt';
  const scope = { 'meta.cardId': cardId, name };
  try {
    await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
    await page.locator('.card-attachmentGallery .js-add-attachment').click();
    await page.locator('.js-pop-over input.js-attach-file').setInputFiles({
      name, mimeType: 'text/plain', buffer: Buffer.from('Review notes.'),
    });
    await expect.poll(() => db.findOne('attachments', scope)?._id).toBeTruthy();
    const { _id: id } = db.findOne('attachments', scope);
    const response = await page.request.delete(`/api/attachment/delete/${id}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status()).toBe(200);

    const removal = db.findOne('changeHistory', { boardId, cardId, entityId: id, changeType: 'removed' });
    expect(removal?.previousContent).toMatchObject({ name, deleted: false });
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    await expect(page.locator(`.js-history-row[data-id="${removal._id}"] .history-content`)).toContainText(name);
  } finally {
    db.deleteMany('changeHistory', { boardId, cardId, entityType: 'attachment' });
    db.deleteMany('attachments', scope);
  }
});
