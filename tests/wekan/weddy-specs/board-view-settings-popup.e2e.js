'use strict';
const { test, expect } = require('../tests/playwright/fixtures');

test('Board View Settings stays visible and supports title drag and resizing', async ({ boardPage: page }) => {
  // Tall enough to leave room below the panel: its content is about 1100px, and
  // in a shorter window it fills the height, where dragging down is (rightly)
  // clamped - checked at the end.
  const viewport = { width: 1280, height: 1300 };
  await page.setViewportSize(viewport);
  const menu = page.locator('.board-sidebar .js-open-board-menu');
  if (!(await menu.isVisible())) await page.locator('.js-toggle-page-sidebar').first().click();
  await menu.click();
  await page.locator('.js-pop-over .js-open-board-view-settings').click();
  const popup = page.locator('.pop-over[data-popup="boardViewSettingsPopup"]');
  await expect(popup).toBeVisible();
  const opened = await popup.boundingBox();
  expect(opened.x).toBeGreaterThanOrEqual(0);
  expect(opened.x + opened.width).toBeLessThanOrEqual(viewport.width);
  expect(opened.y + opened.height).toBeLessThanOrEqual(viewport.height);
  const sizeGrip = popup.locator('.js-date-popup-resize');
  await sizeGrip.focus();
  await page.keyboard.press('ArrowDown');
  const grown = await popup.boundingBox();
  expect(grown.height).toBeGreaterThan(opened.height);
  await page.keyboard.press('ArrowUp');
  const initial = await popup.boundingBox();
  expect(initial.height).toBeLessThan(grown.height);
  const title = await popup.locator('.header-title').boundingBox();
  await page.mouse.move(title.x + title.width / 2, title.y + title.height / 2);
  await page.mouse.down();
  await page.mouse.move(title.x + title.width / 2 - 100, title.y + title.height / 2 + 30);
  await page.mouse.up();
  const moved = await popup.boundingBox();
  expect(moved.x).toBeLessThan(initial.x);
  expect(moved.y).toBeGreaterThan(initial.y);
  const grip = popup.locator('.js-date-popup-resize');
  await expect(grip).toBeVisible();
  await grip.focus();
  await page.keyboard.press('ArrowRight');
  const resized = await popup.boundingBox();
  expect(resized.width).toBeGreaterThan(moved.width);
  const corner = await grip.boundingBox();
  await page.mouse.move(corner.x + 10, corner.y + 10);
  await page.mouse.down();
  await page.mouse.move(corner.x + 30, corner.y + 30);
  await page.mouse.up();
  expect((await popup.boundingBox()).width).toBeGreaterThan(resized.width);
  // Dragged far down, the panel stays entirely inside the window.
  const header = await popup.locator('.header-title').boundingBox();
  await page.mouse.move(header.x + 20, header.y + header.height / 2);
  await page.mouse.down();
  await page.mouse.move(header.x + 20, header.y + 2000, { steps: 5 });
  await page.mouse.up();
  const clamped = await popup.boundingBox();
  expect(clamped.y + clamped.height).toBeLessThanOrEqual(viewport.height);
  expect(clamped.y).toBeGreaterThanOrEqual(0);
  await popup.locator('.js-close-pop-over').click();
  await expect(popup).not.toBeVisible();
});
