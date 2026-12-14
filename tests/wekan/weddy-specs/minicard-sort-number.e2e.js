'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('minicard sorting number follows both board settings', async ({ boardPage: page, board }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  const mini = page.locator('.js-minicard[data-card-id="' + card._id + '"]');
  const badge = mini.locator('.check-list-sort');
  const boardSelector = { _id: board.boardId };
  db.updateOne('cards', selector, { $set: { sort: 12.5 } });
  await page.reload();
  await expect(mini).toBeVisible();
  await expect(badge).toHaveCount(0);

  db.updateOne('boards', boardSelector, { $set: { allowsCardSortingByNumberOnMinicard: true } });
  await page.reload();
  await expect(badge).toHaveText('12.5');

  db.updateOne('boards', boardSelector, { $set: { allowsCardSortingByNumber: false } });
  await page.reload();
  await expect(mini).toBeVisible();
  await expect(badge).toHaveCount(0);
  expect(db.findOne('cards', selector).sort).toBe(12.5);
});
