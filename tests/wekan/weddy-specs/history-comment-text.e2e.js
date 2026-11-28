'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithToken } = require('../tests/playwright/helpers/auth');
const db = require('../tests/playwright/helpers/db');

test('Card History restores recorded comment text', async ({ page, board, user }) => {
  const boardId = board.boardId;
  const cardId = db.findOne('cards', { boardId })._id;
  const commentId = db.uid('comment');
  const rowId = db.uid('comment-history');
  const text = 'Earlier <review> comment';
  try {
    db.insertOne('card_comments', {
      _id: commentId, boardId, cardId, userId: user.id, text: 'Current comment', createdAt: new Date(),
    });
    db.insertOne('changeHistory', {
      _id: rowId, boardId, cardId, entityId: commentId, entityType: 'comment',
      userId: user.id, group: 'comments', changeType: 'edited', createdAt: new Date(),
      previousContent: { field: 'text', value: 'Original comment' },
      newContent: { field: 'text', value: text },
    });

    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const row = page.locator(`.js-history-row[data-id="${rowId}"]`);
    await expect(row.locator('.history-content')).toHaveText(text);
    await row.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('card_comments', { _id: commentId }).text).toBe(text);
    await expect.poll(() => db.findOne('changeHistory', { boardId, restoredFromId: rowId }))
      .toMatchObject({ cardId, entityId: commentId, changeType: 'restored', newContent: { field: 'text', value: text } });
  } finally {
    db.deleteMany('changeHistory', { boardId, entityId: commentId });
    db.deleteMany('card_comments', { _id: commentId });
  }
});
