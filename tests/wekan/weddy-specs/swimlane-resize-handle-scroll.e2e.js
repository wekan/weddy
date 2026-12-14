'use strict';

/**
 * #6903 - the swimlane-height resize line spans the whole visible width of a
 * swimlane whose row of lists is scrolled right. It used to scroll away with
 * the lists and end short of the right edge by the scrolled distance.
 * tests/swimlaneResizeHandleScroll6903.test.cjs drives the logic.
 */

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken, openBoard } = require('../tests/playwright/helpers/auth');

async function edges(page, swimlaneId) {
  return page.evaluate(id => {
    const lane = document.getElementById(`swimlane-${id}`);
    const handle = lane.querySelector('.js-swimlane-resize-handle');
    const l = lane.getBoundingClientRect();
    const h = handle.getBoundingClientRect();
    return { laneLeft: l.left, laneRight: l.left + lane.clientWidth, handleLeft: h.left, handleRight: h.right,
      scrollLeft: lane.scrollLeft, scrollable: lane.scrollWidth - lane.clientWidth };
  }, swimlaneId);
}

for (const [language, direction, sign] of [['en', 'ltr', 1], ['ar', 'rtl', -1]]) {
  test(`the resize line covers the visible swimlane at every horizontal scroll position (${direction})`, async ({ page, user }) => {
    const board = db.seedBoard({ ownerId: user.id, listCount: 14, cardTitlesPerList: [['Alpha Card']] });
    try {
      db.updateOne('boards', { _id: board.boardId }, { $set: { sharedListHeaders: true } });
      db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': language } });
      await loginWithToken(page, user.id, user.token);
      await page.setViewportSize({ width: 1280, height: 800 });
      await openBoard(page, board.boardId, board.slug);
      await expect(page.locator(`#swimlane-${board.swimlaneId} .js-swimlane-resize-handle`)).toHaveCount(1);

      const lane = page.locator(`#swimlane-${board.swimlaneId}`);
      await expect(lane).toHaveCSS('direction', direction);
      const start = await edges(page, board.swimlaneId);
      expect(start.scrollable, '14 lists are wider than the viewport').toBeGreaterThan(300);
      expect(Math.abs(start.handleLeft - start.laneLeft)).toBeLessThan(3);
      expect(Math.abs(start.handleRight - start.laneRight)).toBeLessThan(3);

      for (const fraction of [0.5, 1]) {
        await page.evaluate(([id, f, sign]) => {
          const lane = document.getElementById(`swimlane-${id}`);
          lane.scrollLeft = (lane.scrollWidth - lane.clientWidth) * f * sign;
        }, [board.swimlaneId, fraction, sign]);
        await expect.poll(async () => {
          const e = await edges(page, board.swimlaneId);
          return e.scrollLeft * sign > 0 && Math.abs(e.handleRight - e.laneRight) < 3 && Math.abs(e.handleLeft - e.laneLeft) < 3;
        }, { message: `scrolled ${fraction * 100}%: the line reaches both edges` }).toBe(true);
      }

      // The far end must receive pointer events with the scrollbar visible.
      await lane.scrollIntoViewIfNeeded();
      const before = await lane.boundingBox();
      const box = await lane.locator('.js-swimlane-resize-handle').boundingBox();
      const e = await edges(page, board.swimlaneId);
      const x = direction === 'rtl' ? Math.max(e.laneLeft, 0) + 16 : Math.min(e.laneRight, 1280) - 16;
      const y = box.y + box.height / 2;
      const hit = await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.js-swimlane-resize-handle'), [x, y]);
      expect(hit, JSON.stringify({ x, y, box, e })).toBe(true);
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y + 40, { steps: 10 });
      await page.mouse.up();
      await expect.poll(async () => (await lane.boundingBox()).height).toBeGreaterThan(before.height + 30);
    } finally { db.cleanup({ boardIds: [board.boardId] }); }
  });
}
