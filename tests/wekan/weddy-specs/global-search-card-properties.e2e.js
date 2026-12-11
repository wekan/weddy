'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const SearchPage = require('../tests/playwright/pages/SearchPage');

test('global search matches a localized description and an exact card number', async ({ boardPage, board, user }) => {
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': 'fi' } });
  db.updateOne('cards', { boardId: board.boardId, title: 'Alpha Card' }, {
    $set: { description: 'Release [candidate]', cardNumber: 41 },
  });
  db.updateOne('cards', { boardId: board.boardId, title: 'Beta Card' }, {
    $set: { description: 'Release candidate', cardNumber: 410 },
  });
  db.updateOne('cards', { boardId: board.boardId, title: 'Gamma Card' }, {
    $set: { title: 'Release [candidate]', cardNumber: 42 },
  });

  const search = new SearchPage(boardPage);
  await search.navigateToGlobalSearch();
  await expect(boardPage.locator('html')).toHaveAttribute('lang', 'fi');

  await search.globalSearch('kuvaus:"Release [candidate]"');
  await expect.poll(() => search.globalSearchResultTitles()).toEqual(['Alpha Card']);

  await search.globalSearch('numero:41 number:42');
  await expect.poll(async () => (await search.globalSearchResultTitles()).sort()).toEqual(['Alpha Card', 'Release [candidate]']);

  await search.globalSearch('description:"Release [candidate]" numero:410');
  await expect(boardPage.locator('.global-search-help')).toBeVisible();
  await expect(search.globalSearchResults()).toHaveCount(0);
});

test('Board search step arrows follow the page direction', async ({ boardPage: page, board, user }) => {
  for (const [language, direction, transform] of [['ar', 'rtl', 'matrix(-1, 0, 0, 1, 0, 0)'], ['en', 'ltr', 'none']]) {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': language } });
    await page.goto(`/b/${board.boardId}/${board.slug}`);
    await expect(page.locator('html')).toHaveCSS('direction', direction);
    await page.locator('.js-open-search-view').click();
    const search = page.locator('.sidebar-content:visible .js-search-term-form');
    await search.locator('input').fill('Card');
    await search.locator('input').press('Enter');
    const next = page.locator('.search-step:visible button[data-direction="1"]');
    const previous = page.locator('.search-step:visible button[data-direction="-1"]');
    for (const button of [previous, next]) {
      await expect(button).toBeVisible();
      await expect(button.locator('.board-search-arrow')).toHaveCSS('transform', transform);
    }
    const counter = page.locator('.search-step:visible .js-search-step-count');
    const first = await counter.innerText();
    await next.click();
    await expect(counter).not.toHaveText(first);
    await previous.click();
    await expect(counter).toHaveText(first);
  }
});
