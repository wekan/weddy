'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const BoardPage = require('../tests/playwright/pages/BoardPage');

async function overHeader(page) {
  return page.evaluate(() => {
    const card = document.querySelector('.card-details');
    const header = document.querySelector('#header');
    const bounds = card.getBoundingClientRect();
    const bar = header.getBoundingClientRect();
    const overlap = Math.min(bounds.bottom, bar.bottom) - Math.max(bounds.top, bar.top);
    const topmost = document.elementFromPoint(Math.round(bounds.right - 20), Math.round(bounds.top + 6));
    const close = card.querySelector('.js-close-card-details');
    const button = close.getBoundingClientRect();
    const hit = document.elementFromPoint(button.x + button.width / 2, button.y + button.height / 2);
    return { top: bounds.top, overlap, cardOnTop: card.contains(topmost), closeOnTop: close.contains(hit) };
  });
}

for (const trap of ['#content', '.board-wrapper', '#content, .board-wrapper']) {
  test(`opened cards stay above the header with isolated ${trap}`, async ({ boardPage: page, board }) => {
    await page.evaluate(() => localStorage.setItem('wekan-mobile-mode', 'false'));
    await page.reload();
    await new BoardPage(page).clickCard(board.listIds[0], 'Alpha Card');
    const card = page.locator('.card-details');
    await expect(card).toBeVisible();
    await page.addStyleTag({ content: `${trap} { isolation: isolate; }` });

    const open = await overHeader(page);
    expect(open.top).toBe(8);
    expect(open.overlap).toBeGreaterThan(8);
    expect(open).toMatchObject({ cardOnTop: true, closeOnTop: true });
    const full = await card.boundingBox();

    await card.locator('.card-collapse-toggle').click();
    await expect(card).toHaveClass(/card-details-collapsed/);
    const collapsed = await overHeader(page);
    expect(collapsed.top).toBe(open.top);
    expect(collapsed.overlap).toBeGreaterThan(8);
    expect(collapsed).toMatchObject({ cardOnTop: true, closeOnTop: true });
    expect((await card.boundingBox()).height).toBeLessThan(full.height);

    await card.locator('.js-close-card-details').click();
    await expect(card).toHaveCount(0);
    await expect(page.locator('#header')).toHaveCSS('z-index', 'auto');
  });
}

test('a card opened from global search docks above the header', async ({ boardPage: page }) => {
  await page.evaluate(() => localStorage.setItem('wekan-mobile-mode', 'false'));
  await page.goto('/global-search');
  const input = page.locator('.global-search-query-input').first();
  await input.fill('Alpha Card');
  await input.press('Enter');
  await page.locator('.global-search-results-list-wrapper a.card-title', { hasText: 'Alpha Card' }).first().click();
  const card = page.locator('.card-details');
  await expect(card).toBeVisible();
  await expect(page.locator('body')).toHaveClass(/desktop-mode/);
  const open = await overHeader(page);
  expect(open.overlap).toBeGreaterThan(8);
  expect(open).toMatchObject({ top: 8, cardOnTop: true, closeOnTop: true });
  await card.locator('.card-collapse-toggle').click();
  await expect(card).toHaveClass(/card-details-collapsed/);
  const collapsed = await overHeader(page);
  expect(collapsed.overlap).toBeGreaterThan(8);
  expect(collapsed).toMatchObject({ top: 8, cardOnTop: true, closeOnTop: true });
});
