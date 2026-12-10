'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const SearchPage = require('../tests/playwright/pages/SearchPage');

test('global search combines localized board, list and swimlane filters', async ({ boardPage, board, user }) => {
  const other = db.seedBoard({ ownerId: user.id, title: 'Operations', cardTitlesPerList: [['Other card']] });
  const laneId = db.uid('swim');
  try {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': 'fi' } });
    db.updateOne('boards', { _id: board.boardId }, { $set: { title: 'Planning [2026]' } });
    db.insertOne('swimlanes', { _id: laneId, boardId: board.boardId, title: 'Review Lane', archived: false });
    db.updateOne('cards', { boardId: board.boardId, title: 'Beta Card' }, { $set: { swimlaneId: laneId } });
    const search = new SearchPage(boardPage);
    await search.navigateToGlobalSearch();
    await expect(boardPage.locator('html')).toHaveAttribute('lang', 'fi');

    await search.globalSearch('taulu:"Planning [2026]" lista:"List A" list:"List B"');
    await expect.poll(async () => (await search.globalSearchResultTitles()).sort()).toEqual(['Alpha Card', 'Beta Card']);

    await search.globalSearch('board:"Planning [2026]" list:"List B" uimarata:"Review Lane"');
    await expect.poll(() => search.globalSearchResultTitles()).toEqual(['Beta Card']);

    await search.globalSearch('taulu:Operations uimarata:"Review Lane"');
    await expect(boardPage.locator('.global-search-help')).toBeVisible();
    await expect(search.globalSearchResults()).toHaveCount(0);
  } finally {
    db.cleanup({ boardIds: [other.boardId] });
  }
});
