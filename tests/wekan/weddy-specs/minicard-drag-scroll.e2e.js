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

test('dragging a card away from the viewport edges keeps the board scroll position', async ({ loggedInPage: page, user }) => {
  const board = db.seedBoard({
    ownerId: user.id,
    listCount: 12,
    cardTitlesPerList: [['One', 'Two'], ['Three', 'Four']],
  });
  try {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.evaluate(() => localStorage.setItem('wekan-mobile-mode', 'false'));
    await openBoard(page, board.boardId, board.slug);
    const canvas = page.locator('.board-canvas');
    const card = page.locator('.js-minicard', { hasText: 'Three' });
    await expect(card).toBeVisible();
    const scrollPosition = () => canvas.evaluate(el => ({
      canvas: [el.scrollLeft, el.scrollTop],
      lanes: [...el.querySelectorAll('.js-lists')].map(lane => [lane.scrollLeft, lane.scrollTop]),
      document: [window.scrollX, window.scrollY],
    }));
    await canvas.evaluate(el => { el.scrollLeft = 120; });
    const before = await scrollPosition();
    expect(before.canvas[0]).toBeGreaterThan(0);

    const box = await card.locator('.minicard-title-text').boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    expect(x).toBeGreaterThan(70);
    expect(y).toBeGreaterThan(70);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 54, y + 32, { steps: 10 });
    await expect(card).toHaveClass(/is-dragging/);
    expect(await scrollPosition()).toEqual(before);
    await page.mouse.up();
    await expect(page.locator('.js-minicard.is-dragging')).toHaveCount(0);
  } finally {
    await page.mouse.up().catch(() => {});
    db.cleanup({ boardIds: [board.boardId] });
  }
});
