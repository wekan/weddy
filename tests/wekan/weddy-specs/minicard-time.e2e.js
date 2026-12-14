'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('minicard time displays duration and overtime when enabled', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const selector = { _id: card._id };
  const mini = page.locator('.js-minicard[data-card-id="' + card._id + '"]');
  const badge = mini.locator('.card-time');
  const setTime = (spentTime, isOvertime) =>
    db.updateOne('cards', selector, { $set: { spentTime, isOvertime } });

  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsSpentTimeOnMinicard: true } });
  setTime(25.5, true);
  await page.reload();
  await expect(badge).toHaveText('1d1h30m');
  await expect(badge).toHaveClass(/card-label-red/);

  setTime(0.5, false);
  await page.reload();
  await expect(badge).toHaveText('30m');
  await expect(badge).toHaveClass(/card-label-green/);

  setTime(0, false);
  await page.reload();
  await expect(mini).toBeVisible();
  await expect(badge).toHaveCount(0);

  setTime(0.5, false);
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsSpentTimeOnMinicard: false } });
  await page.reload();
  await expect(mini).toBeVisible();
  await expect(badge).toHaveCount(0);
});
