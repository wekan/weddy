'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { openBoard } = require('../tests/playwright/helpers/auth');

test('dragging at the viewport edge scrolls a long list and saves the drop', async ({ loggedInPage: page, user }) => {
  const titles = Array.from({ length: 35 }, (_, i) => `Long Card ${i + 1}`);
  const board = db.seedBoard({ ownerId: user.id, listCount: 1, cardTitlesPerList: [titles] });
  try {
    await page.setViewportSize({ width: 1000, height: 600 });
    await openBoard(page, board.boardId, board.slug);
    const card = db.findOne('cards', { boardId: board.boardId, title: titles[0] });
    const handle = page.locator(`.js-minicard[data-card="${card._id}"] .minicard-title-text`);
    await expect(handle).toBeVisible();
    const box = await handle.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const scrollPosition = () => page.evaluate(() => ({
      document: window.scrollY,
      canvas: document.querySelector('.board-canvas').scrollTop,
      list: document.querySelector('.list-body.js-minicards').scrollTop,
    }));
    const total = scroll => scroll.document + scroll.canvas + scroll.list;
    const start = total(await scrollPosition());
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 20, { steps: 4 });
    await expect(page.locator('.js-minicard.is-dragging')).toHaveCount(1);
    await page.mouse.move(x, 592, { steps: 6 });
    await expect.poll(async () => total(await scrollPosition())).toBeGreaterThan(start);
    await page.mouse.up();
    await expect.poll(() => db.findOne('cards', { _id: card._id }).sort).not.toBe(card.sort);
  } finally {
    await page.mouse.up().catch(() => {});
    db.cleanup({ boardIds: [board.boardId] });
  }
});
