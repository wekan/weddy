'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('card drag handles align with the menu in Mobile Mode', async ({ boardPage, board, user }) => {
  const centre = locator => locator.evaluate(el => {
    const box = el.getBoundingClientRect();
    return box.x + box.width / 2;
  });
  const laneHandle = boardPage.locator('.js-swimlane-header-handle').first();
  const card = boardPage.locator('.js-minicard', { hasText: 'Alpha Card' });
  await expect(card.locator('.js-card-drag-handle')).toBeHidden();
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.showDesktopDragHandles': true } });
  await boardPage.evaluate(() => localStorage.setItem('wekan-mobile-mode', 'false'));
  await boardPage.reload();
  await expect(laneHandle).toBeVisible();
  const desktopX = await centre(laneHandle);
  await expect(card.locator('.js-card-drag-handle')).toBeVisible();

  await boardPage.evaluate(() => localStorage.setItem('wekan-mobile-mode', 'true'));
  await boardPage.reload();
  await expect(laneHandle).toBeVisible();
  expect(Math.abs((await centre(laneHandle)) - desktopX)).toBeLessThan(0.5);
  await boardPage.locator(`.js-select-list[data-list="${board.listIds[0]}"]`).click();
  const handle = card.locator('.js-card-drag-handle i');
  const menu = card.locator('.js-open-minicard-details-menu i');
  await expect(handle).toBeVisible();
  await expect(menu).toBeVisible();
  expect(Math.abs((await centre(handle)) - (await centre(menu)))).toBeLessThan(0.5);
});
