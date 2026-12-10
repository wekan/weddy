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
