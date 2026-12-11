'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { openBoard } = require('../tests/playwright/helpers/auth');
const BoardPage = require('../tests/playwright/pages/BoardPage');

async function drag(page, x, y, dx, dy) {
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 });
  await page.mouse.move(x + dx, y + dy, { steps: 4 });
  await page.mouse.up();
}

const box = locator => locator.boundingBox();
// Where it is, not how tall: the window settles its height as it renders.
const at = async locator => { const b = await locator.boundingBox(); return { x: Math.round(b.x), y: Math.round(b.y) }; };
// A long menu gets its column layout a frame after it is drawn, and grows to
// 960px; measure the popup only once its box has stopped changing, so the test
// drags the popup the user sees rather than the one drawn a frame earlier.
async function settled(locator) {
  let previous = '';
  await expect.poll(async () => {
    const b = await locator.boundingBox();
    const now = b ? [b.x, b.y, b.width, b.height].map(Math.round).join(',') : '';
    const same = now !== '' && now === previous;
    previous = now;
    return same;
  }, { intervals: [100, 100, 200, 300], timeout: 5000 }).toBe(true);
}

for (const handles of [false, true]) {
  test(`every popup moves like the card - ${handles ? 'by its handle alone with handles on' : 'by its title bar with handles off'}`, async ({ boardPage: page, user, board }) => {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.showDesktopDragHandles': handles } });
    await openBoard(page, board.boardId, board.slug);
    await page.setViewportSize({ width: 1280, height: 800 });
    await new BoardPage(page).clickCard(board.listIds[0], 'Alpha Card');
    const details = page.locator('.board-wrapper > .js-card-details').first();
    const popups = [
      // The card's menu, Labels from the card, and a member menu outside it.
      async () => details.locator('.js-open-card-details-menu').first().click(),
      async () => details.locator('.js-due-date[data-url]').first().click(),
      async () => page.locator('.js-open-header-member-menu').first().click(),
    ];
    for (const open of popups) {
      await open();
      const pop = page.locator('.js-pop-over').last();
      await expect(pop).toBeVisible();
      await settled(pop);
      const titleBar = pop.locator('.header-title');
      const handle = pop.locator('.js-popup-drag-handle');
      await expect(handle).toHaveCount(handles ? 1 : 0);
      const before = await box(pop);
      const bar = await box(titleBar);
      // Toward the side with room, and no further than there is: a drag keeps
      // a popup 12px inside the window (popup.js), and the card's menu is laid
      // out in columns 1200px wide in this 1280px window, 28px from each edge.
      const innerWidth = await page.evaluate(() => window.innerWidth);
      const roomStart = Math.floor(before.x - 12);
      const roomEnd = Math.floor(innerWidth - (before.x + before.width) - 12);
      const dx = roomStart >= roomEnd ? -Math.min(40, roomStart) : Math.min(40, roomEnd);
      expect(Math.abs(dx), 'room to move it at all').toBeGreaterThanOrEqual(10);
      await drag(page, bar.x + Math.min(30, bar.width / 2), bar.y + bar.height / 2, dx, 30);
      if (handles) {
        expect(await at(pop), 'negative: with a handle, the title bar does not move it').toEqual({ x: Math.round(before.x), y: Math.round(before.y) });
        const h = await box(handle);
        await drag(page, h.x + h.width / 2, h.y + h.height / 2, dx, 30);
      }
      const after = await box(pop);
      expect(Math.round(after.x - before.x), await pop.getAttribute('data-popup')).toBe(dx);
      expect(Math.round(after.y - before.y)).toBe(30);
      await pop.locator('.js-close-pop-over').first().click();
      await expect(page.locator('.js-pop-over')).toHaveCount(0);
    }
  });
}
