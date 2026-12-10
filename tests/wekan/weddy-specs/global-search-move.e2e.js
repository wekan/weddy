'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const SearchPage = require('../tests/playwright/pages/SearchPage');

test('moving a card from global search keeps the query and shows its new list', async ({ boardPage, board }) => {
  const search = new SearchPage(boardPage);
  const title = 'Alpha Card';
  const card = db.findOne('cards', { boardId: board.boardId, title });
  const targetList = board.listIds[1];

  await search.navigateToGlobalSearch();
  await search.globalSearch(title);
  const result = search.globalSearchResultByTitle(title);
  const list = result.locator('select[name="listId"]');
  await expect(list).toHaveValue(card.listId);
  await list.selectOption(targetList);

  await expect.poll(() => db.findOne('cards', { _id: card._id }).listId).toBe(targetList);
  await expect(boardPage.locator('.global-search-query-input')).toHaveValue(title);
  await expect(list).toHaveValue(targetList);
  expect(new URL(boardPage.url()).pathname).toBe('/global-search');
});
