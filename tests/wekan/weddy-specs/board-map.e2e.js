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

test('read-only members can open saved Map markers', async ({ page, board, user2 }) => {
  const { loginWithToken, openBoard } = require('../tests/playwright/helpers/auth');
  const card = db.findOne('cards', { boardId: board.boardId });
  db.addBoardMember({ boardId: board.boardId, userId: user2.id, isAdmin: false });
  db.updateOne('boards', { _id: board.boardId, 'members.userId': user2.id }, {
    $set: { mapImageAttachmentId: 'seeded-map-image', 'members.$.isReadOnly': true },
  });
  db.updateOne('cards', { _id: card._id }, { $set: { mapX: 0, mapY: 100 } });
  await loginWithToken(page, user2.id, user2.token);
  await openBoard(page, board.boardId, board.slug);
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-map-view').click();
  const marker = page.locator('.js-map-marker');
  await expect(marker).toHaveAttribute('draggable', 'false');
  expect(await marker.evaluate(el => [el.style.left, el.style.top])).toEqual(['0%', '100%']);
  await expect(page.locator('.js-map-upload-button, .js-map-remove-image, .js-map-unplaced')).toHaveCount(0);
  await marker.click();
  await expect(page).toHaveURL(new RegExp('/' + card._id + '(?:[?#]|$)'));
});
