'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('keyboard move buttons reorder minicards and keep focus on the moved card', async ({ boardPage, board }) => {
  const alpha = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const beta = db.findOne('cards', { boardId: board.boardId, title: 'Beta Card' });
  db.updateOne('cards', { _id: beta._id }, { $set: { listId: alpha.listId, sort: alpha.sort + 10 } });
  await boardPage.reload();
  const minicard = boardPage.locator('.js-minicard', { hasText: 'Beta Card' });
  const siblings = boardPage.locator(`.js-minicards[data-list="${alpha.listId}"] .minicard-title-text`);
  await expect(siblings).toHaveText(['Alpha Card', 'Beta Card']);
  const up = minicard.getByRole('button', { name: 'Move card up' });
  await up.focus();
  await up.press('Enter');
  await expect(siblings).toHaveText(['Beta Card', 'Alpha Card']);
  await expect(up).toBeFocused();
  await expect(boardPage.locator('.js-card-details')).toHaveCount(0);

  const down = minicard.getByRole('button', { name: 'Move card down' });
  await down.focus();
  await down.press('Space');
  await expect(siblings).toHaveText(['Alpha Card', 'Beta Card']);
  await expect(down).toBeFocused();
  await expect(boardPage.locator('.js-card-details')).toHaveCount(0);
});
