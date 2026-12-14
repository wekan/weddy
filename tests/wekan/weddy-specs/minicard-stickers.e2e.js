'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('minicard stickers respect the board visibility setting', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  db.updateOne('cards', { _id: card._id }, { $set: { stickers: [
    { icon: 'star', name: '<Review>', highlight: 'green' },
    { icon: 'flag' },
    { icon: 'bad icon', name: 'Invalid sticker' },
  ] } });
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsStickersOnMinicard: true } });
  await page.reload();
  const mini = page.locator('.js-minicard[data-card-id="' + card._id + '"]');
  const stickers = mini.locator('.minicard-sticker');
  await expect(stickers).toHaveCount(2);
  await expect(stickers.nth(0)).toHaveAttribute('title', '<Review>');
  await expect(stickers.nth(0).locator('.fa-star.sticker-green')).toHaveCount(1);
  await expect(stickers.nth(1)).toHaveAttribute('title', 'flag');

  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsStickersOnMinicard: false } });
  await page.reload();
  await expect(mini).toBeVisible();
  await expect(stickers).toHaveCount(0);
});
