'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithToken } = require('../tests/playwright/helpers/auth');
const db = require('../tests/playwright/helpers/db');

test('Card History restores an earlier unarchived state', async ({ page, board, user }) => {
  const boardId = board.boardId;
  const card = db.findOne('cards', { boardId });
  const cardId = card._id;
  const rowId = db.uid('archive-history');
  db.updateOne('cards', { _id: cardId }, { $set: { archived: true, archivedAt: new Date() } });
  db.insertOne('changeHistory', {
    _id: rowId, boardId, cardId, entityId: cardId, entityType: 'card',
    userId: user.id, group: 'lifecycle', changeType: 'edited', createdAt: new Date(),
    previousContent: { field: 'archived', value: true },
    newContent: { field: 'archived', value: false },
  });
  try {
    await loginWithToken(page, user.id, user.token);
    await page.goto('/b/' + boardId + '/history?card=' + cardId);
    await page.locator('.js-history-select[value="' + rowId + '"]').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('cards', { _id: cardId }).archived).toBe(false);
    expect(db.findOne('cards', { _id: cardId }).archivedAt ?? null).toBeNull();
    await expect.poll(() => db.findOne('changeHistory', { boardId, restoredFromId: rowId }))
      .toMatchObject({ cardId, changeType: 'restored', newContent: { field: 'archived', value: false } });
  } finally {
    db.deleteMany('changeHistory', { boardId, $or: [{ _id: rowId }, { restoredFromId: rowId }] });
  }
});
