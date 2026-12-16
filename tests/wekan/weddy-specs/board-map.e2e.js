'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('Map opens from Board View and renders saved card markers', async ({ boardPage: page, board }) => {
  const selector = '.js-open-map-view';
  const open = async () => {
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator('.js-pop-over ' + selector).click();
    await expect(page.locator('.js-map-view')).toBeVisible();
  };
  await open();
  await expect(page.locator('.map-view-empty')).toBeVisible();

  const card = db.findOne('cards', { boardId: board.boardId });
  db.updateOne('boards', { _id: board.boardId }, { $set: { mapImageAttachmentId: 'seeded-map-image' } });
  db.updateOne('cards', { _id: card._id }, { $set: { mapX: 40, mapY: 60 } });
  await page.reload();
  const marker = page.locator('.js-map-marker');
  await expect(marker).toHaveCount(1);
  await expect(marker).toHaveText(card.title);
  expect(await marker.evaluate(el => [el.style.left, el.style.top])).toEqual(['40%', '60%']);
  await expect(marker).toHaveAttribute('href', new RegExp('/' + card._id + '$'));
});
