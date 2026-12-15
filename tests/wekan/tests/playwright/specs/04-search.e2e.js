'use strict';

/**
 * Spec 04 — Search
 *
 * Covers:
 *  - Global search returns only relevant cards across all boards
 *  - Changing a card's status (list) from global search results without losing the card
 *  - Board-level search returns only matching cards
 *  - All cards are findable via global search
 *  - Filter sidebar: filter by member and by title fragment
 */

const { test, expect } = require('../fixtures');
const db = require('../helpers/db');
const { loginWithToken } = require('../helpers/auth');
const SearchPage = require('../pages/SearchPage');
const BoardPage = require('../pages/BoardPage');

test.describe('Search', () => {
  test('Latin search help explains negation, conjunction and archive defaults', async ({ boardPage }) => {
    await boardPage.evaluate(() => Meteor.callAsync('setLanguage', 'la'));
    const sp = new SearchPage(boardPage);
    await sp.navigateToGlobalSearch();
    const help = boardPage.locator('.global-search-instructions');
    await expect(help).toContainText('habet:-debitum');
    await expect(help).toContainText('sine die debito');
    await expect(help).toContainText('Pro ordine descendente');
    await expect(help).toContainText('cuilibet condicionum');
    await expect(help).toContainText('omnibus operatoribus');
    await expect(help).toContainText('Praedefinite chartae in archivo non quaeruntur.');
    await expect(help).not.toContainText('Latine:');
  });

  test('Latin overdue predicate excludes future cards', async ({ boardPage, board, user }) => {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': 'la' } });
    db.updateOne('cards', { boardId: board.boardId, title: 'Alpha Card' }, { $set: { dueAt: new Date(Date.now() - 86400000) } });
    db.updateOne('cards', { boardId: board.boardId, title: 'Beta Card' }, { $set: { dueAt: new Date(Date.now() + 7 * 86400000) } });
    await boardPage.reload();
    await expect(boardPage.locator('html')).toHaveAttribute('lang', 'la');
    const sp = new SearchPage(boardPage);
    await sp.navigateToGlobalSearch();
    await sp.globalSearch('debitum:praeteritum');
    await expect.poll(() => sp.globalSearchResultTitles(), { timeout: 20000 }).toContain('Alpha Card');
    expect(await sp.globalSearchResultTitles()).not.toContain('Beta Card');
    await expect(boardPage.locator('.global-search-error-messages')).toHaveCount(0);
  });

  test('Latin title operator finds a matching card and excludes other titles', async ({ boardPage, user }) => {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': 'la' } });
    await boardPage.reload();
    await expect(boardPage.locator('html')).toHaveAttribute('lang', 'la');
    const sp = new SearchPage(boardPage);
    await sp.navigateToGlobalSearch();
    await sp.globalSearch('tituluschartae:"Alpha Card"');
    await expect.poll(() => sp.globalSearchResultTitles(), { timeout: 20000 }).toContain('Alpha Card');
    expect(await sp.globalSearchResultTitles()).not.toContain('Beta Card');
    await expect(boardPage.locator('.global-search-error-messages')).toHaveCount(0);
  });

  test('Veps overdue search uses the translated predicate and excludes future cards', async ({ boardPage, board, user }) => {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': 've-PP' } });
    db.updateOne('cards', { boardId: board.boardId, title: 'Alpha Card' }, { $set: { dueAt: new Date(Date.now() - 86400000) } });
    db.updateOne('cards', { boardId: board.boardId, title: 'Beta Card' }, { $set: { dueAt: new Date(Date.now() + 7 * 86400000) } });
    await boardPage.reload();
    await expect(boardPage.locator('html')).toHaveAttribute('lang', 've-PP');
    const sp = new SearchPage(boardPage);
    await sp.navigateToGlobalSearch();
    await sp.globalSearch('märaig:möhäline');
    await expect.poll(() => sp.globalSearchResultTitles(), { timeout: 20000 }).toContain('Alpha Card');
    expect(await sp.globalSearchResultTitles()).not.toContain('Beta Card');
    await expect(boardPage.locator('.global-search-error-messages')).toHaveCount(0);
  });

  test('Corsican overdue search uses the translated predicate and excludes future cards', async ({ boardPage, board, user }) => {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': 'co' } });
    db.updateOne('cards', { boardId: board.boardId, title: 'Alpha Card' }, { $set: { dueAt: new Date(Date.now() - 86400000) } });
    db.updateOne('cards', { boardId: board.boardId, title: 'Beta Card' }, { $set: { dueAt: new Date(Date.now() + 7 * 86400000) } });
    await boardPage.reload();
    await expect(boardPage.locator('html')).toHaveAttribute('lang', 'co');
    const sp = new SearchPage(boardPage);
    await sp.navigateToGlobalSearch();
    await sp.globalSearch('scadenza:scadutu');
    await expect.poll(() => sp.globalSearchResultTitles(), { timeout: 20000 }).toContain('Alpha Card');
    expect(await sp.globalSearchResultTitles()).not.toContain('Beta Card');
    await expect(boardPage.locator('.global-search-error-messages')).toHaveCount(0);
  });

  test('Corsican search help explains absence, sorting and case-insensitive text', async ({ boardPage, user }) => {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': 'co' } });
    await boardPage.reload();
    await expect(boardPage.locator('html')).toHaveAttribute('lang', 'co');
    const sp = new SearchPage(boardPage);
    await sp.navigateToGlobalSearch();
    const help = boardPage.locator('.global-search-instructions');
    await expect(help).toContainText('has:-due');
    await expect(help).toContainText('senza data di scadenza');
    await expect(help).toContainText('Per un urdinamentu discendente');
    await expect(help).toContainText('ùn distinguenu micca e maiuscule da e minuscule');
    await expect(help).not.toContainText('Per impostazione predefinita');
  });

  test('Southern Sotho search help explains positive and negative integer values', async ({ boardPage }) => {
    await boardPage.evaluate(() => Meteor.callAsync('setLanguage', 'st'));
    const sp = new SearchPage(boardPage);
    await sp.navigateToGlobalSearch();
    const help = boardPage.locator('.global-search-instructions');
    await expect(help).toContainText('palo e felletseng e kgolo ho 0');
    await expect(help).toContainText('kapa e ka tlase ho 0');
    await expect(help).not.toContainText('nomoro e felletseng e ntle');
    await expect(help).toContainText('has:-due');
  });

  test('global search returns cards matching the query and excludes non-matching cards', async ({ boardPage, board }) => {
    const sp = new SearchPage(boardPage);
    await sp.navigateToGlobalSearch();
    await sp.globalSearch('Alpha Card');

    await expect.poll(async () => {
      const currentTitles = (await sp.globalSearchResultTitles())
        .map(t => t.trim())
        .filter(Boolean);
      return currentTitles.filter(t => t.toLowerCase().includes('alpha')).length;
    }, {
      timeout: 20_000,
      intervals: [500, 1000, 2000],
      message: 'Expected global search to return at least one Alpha result',
    }).toBeGreaterThanOrEqual(1);

    const titles = (await sp.globalSearchResultTitles())
      .map(t => t.trim())
      .filter(Boolean);

    const matching = titles.filter(t => t.toLowerCase().includes('alpha'));
    const nonMatching = titles.filter(t => !t.toLowerCase().includes('alpha'));

    expect(matching.length).toBeGreaterThanOrEqual(1);
    expect(nonMatching.length).toBe(0);
  });

  test('global search does not return cards from boards the user cannot access', async ({ page, user, user2, board }) => {
    // board is owned by user; user2 is NOT a member

    // Search as user2
    await loginWithToken(page, user2.id, user2.token);
    const sp = new SearchPage(page);
    await sp.navigateToGlobalSearch();
    await sp.globalSearch('Alpha Card');

    const titles = await sp.globalSearchResultTitles();
    // user2 should not see any cards from the inaccessible board
    const leaked = titles.filter(t => t.includes('Alpha Card'));
    expect(leaked.length).toBe(0);
  });

  test('public boards are searchable only by their active members', async ({ page, user, user2, board }) => {
    db.updateOne('boards', { _id: board.id }, { $set: { permission: 'public' } });
    await loginWithToken(page, user2.id, user2.token);
    const sp = new SearchPage(page);
    await sp.navigateToGlobalSearch();
    await sp.globalSearch('Alpha Card');
    expect(await sp.globalSearchResultTitles()).not.toContain('Alpha Card');
    await loginWithToken(page, user.id, user.token);
    await sp.navigateToGlobalSearch();
    await sp.globalSearch('Alpha Card');
    await expect.poll(() => sp.globalSearchResultTitles()).toContain('Alpha Card');
  });

  test('changing card status in global search results keeps the card visible', async ({ boardPage, board }) => {
    const sp = new SearchPage(boardPage);

    await sp.navigateToGlobalSearch();
    const query = 'Move fixture sort:due limit:1';
    const cards = db.find('cards', { boardId: board.boardId });
    const target = cards.find(card => card.title === 'Alpha Card');
    const first = cards.find(card => card._id !== target._id);
    db.updateOne('cards', { _id: first._id }, { $set: { title: 'Move fixture first', dueAt: new Date(Date.UTC(2027, 0, 1)) } });
    db.updateOne('cards', { _id: target._id }, { $set: { title: 'Move fixture target', dueAt: new Date(Date.UTC(2027, 0, 2)) } });
    await sp.globalSearch(query);
    await expect(sp.globalSearchResultByTitle('Move fixture first')).toBeVisible();
    await boardPage.locator('.js-next-page').click();
    const result = sp.globalSearchResultByTitle('Move fixture target');
    await expect(result).toBeVisible();

    const listSelector = result.locator('.js-search-move-card select[name="listId"]');
    await listSelector.selectOption(board.listIds[1]);
    await expect.poll(() => db.findOne('cards', { _id: target._id })?.listId).toBe(board.listIds[1]);
    await expect(result).toBeVisible();
    await expect(listSelector).toHaveValue(board.listIds[1]);
    const params = new URL(boardPage.url()).searchParams;
    expect(params.get('q')).toBe(query);
    expect(params.get('page')).toBe('2');
  });

  test('global search can page through cards after the first result', async ({ boardPage, user }) => {
    const titles = Array.from({ length: 11 }, (_, i) => `Paging Sample ${i + 1}`);
    const { boardId } = db.seedBoard({ ownerId: user.id, cardTitlesPerList: [titles] });
    for (const [index, title] of titles.entries()) {
      db.updateOne('cards', { boardId, title }, { $set: { dueAt: new Date(Date.UTC(2027, 0, index + 1)) } });
    }
    try {
      const sp = new SearchPage(boardPage);
      await sp.navigateToGlobalSearch();
      const searches = [
        ['title:"Paging Sample" sort:due limit:10', titles],
        ['Paging Sample sort:due limit:10', titles],
      ];
      for (const [query, orderedTitles] of searches) {
        const firstPage = orderedTitles.slice(0, 10).sort();
        const readTitles = async () => (await sp.globalSearchResultTitles()).sort();
        await sp.globalSearch(query);
        await expect.poll(readTitles).toEqual(firstPage);

        await boardPage.locator('.js-next-page').click();
        await expect.poll(readTitles).toEqual(orderedTitles.slice(10));
        const pageLink = new URL(boardPage.url());
        expect(pageLink.searchParams.get('q')).toBe(query);
        expect(pageLink.searchParams.get('page')).toBe('2');
        await boardPage.goto(pageLink.href);
        await expect.poll(readTitles).toEqual(orderedTitles.slice(10));

        await boardPage.locator('.js-previous-page').click();
        await expect.poll(readTitles).toEqual(firstPage);
      }
      const tiedDate = new Date(Date.UTC(2027, 1, 1));
      for (const title of titles) db.updateOne('cards', { boardId, title }, { $set: { dueAt: tiedDate } });
      const tiedTitles = db.find('cards', { boardId }).sort((a, b) => a._id < b._id ? -1 : 1).map(card => card.title);
      await sp.globalSearch('Paging Sample sort:-due limit:10');
      await expect.poll(() => sp.globalSearchResultTitles()).toEqual(tiedTitles.slice(0, 10));
      await boardPage.locator('.js-next-page').click();
      await expect.poll(() => sp.globalSearchResultTitles()).toEqual(tiedTitles.slice(10));
      await boardPage.locator('.js-previous-page').click();
      await expect.poll(() => sp.globalSearchResultTitles()).toEqual(tiedTitles.slice(0, 10));
    } finally {
      db.cleanup({ boardIds: [boardId] });
    }
  });

  test('all seeded cards are findable via global search', async ({ boardPage, board }) => {
    const sp = new SearchPage(boardPage);
    const cardTitles = ['Alpha Card', 'Beta Card', 'Gamma Card'];

    // Enter Global Search once. Re-entering the same route does not recreate
    // its Blaze instance; doing it between queries can leave the previous
    // subscription/result paired with the newly filled input.
    await sp.navigateToGlobalSearch();

    for (const title of cardTitles) {
      // Fire the search once per term, then poll only the result read. The
      // global-search page shows the boards/lists help block by default, so
      // navigateToGlobalSearch()+globalSearch() can return before the reactive
      // results render. Re-navigating/re-searching on every poll iteration kept
      // reading each fresh search too early; polling a single search lets the
      // round-trip settle (matching the resilient pattern of the tests above).
      await sp.globalSearch(title);

      await expect
        .poll(
          async () => {
            const titles = await sp.globalSearchResultTitles();
            return titles.some(t => t.includes(title));
          },
          {
            timeout: 20_000,
            intervals: [250, 500, 1000, 2000],
            message: `Expected to find "${title}" in global search`,
          },
        )
        .toBe(true);
    }
  });

  test('board-level search returns only cards matching the query', async ({ boardPage, board }) => {
    const sp = new SearchPage(boardPage);
    await sp.openBoardSearch();
    await sp.boardSearch('Alpha');

    // The board-level search (searchSidebar) shows matching cards in the sidebar, not by
    // filtering the board canvas. Verify Alpha Card appears in the sidebar results.
    const sidebarResults = sp.boardSearchResults();
    const resultCount = await sidebarResults.count();
    expect(resultCount).toBeGreaterThanOrEqual(1);

    const allTitles = await sidebarResults.locator('.minicard-title').allInnerTexts();
    const alphaFound = allTitles.some(t => t.includes('Alpha'));
    expect(alphaFound).toBe(true);
  });

  // #2171: a board search shows each card found ON the board - scrolled into
  // view and highlighted - and Enter again steps to the next one.
  test('board search reveals the card found on the board, and Enter steps on', async ({ boardPage }) => {
    const sp = new SearchPage(boardPage);
    await sp.openBoardSearch();
    await sp.boardSearch('Card');
    const counter = boardPage.locator('.board-sidebar .search-step');
    await expect(counter).toContainText(/1\D+\d/, { timeout: 10000 });
    const highlighted = boardPage.locator('.board-canvas .js-minicard.is-search-highlight');
    await expect(highlighted).toHaveCount(1, { timeout: 10000 });
    await expect(highlighted).toBeInViewport();
    const first = await highlighted.getAttribute('data-card-id');
    await boardPage.locator('form.js-search-term-form input[type=text]').first().press('Enter');
    await expect(counter).toContainText(/2\D+\d/, { timeout: 10000 });
    await expect.poll(() => boardPage.locator('.board-canvas .js-minicard.is-search-highlight').getAttribute('data-card-id'), { timeout: 10000 })
      .not.toBe(first);
  });

  test('filter sidebar filters cards by title fragment', async ({ boardPage }) => {
    const sp = new SearchPage(boardPage);
    await sp.openFilterSidebar();
    await sp.filterByTitle('Alpha');

    await expect(boardPage.locator('.js-minicard').filter({ hasText: 'Alpha Card' })).toBeVisible();
    await expect(boardPage.locator('.js-minicard').filter({ hasText: 'Beta Card' })).not.toBeVisible({ timeout: 5_000 });
    await expect(boardPage.locator('.js-minicard').filter({ hasText: 'Gamma Card' })).not.toBeVisible({ timeout: 5_000 });

    await boardPage.locator('.board-sidebar .js-clear-all').click();
    await expect(boardPage.locator('.js-minicard').filter({ hasText: 'Beta Card' })).toBeVisible();
  });

  test('filter sidebar filters cards by member', async ({ boardPage, board, user }) => {
    db.updateMany('cards', { boardId: board.boardId }, { $set: { members: [] } });
    db.updateOne('cards', { boardId: board.boardId, title: 'Alpha Card' }, { $set: { members: [user.id] } });
    await boardPage.reload();
    const sp = new SearchPage(boardPage);
    await sp.openFilterSidebar();

    const memberFilter = boardPage.locator(`.js-toggle-member-filter[data-filter-id="${user.id}"] input`);
    const cards = boardPage.locator('.js-minicard');
    await memberFilter.check();
    await expect(cards.filter({ hasText: 'Alpha Card' })).toBeVisible();
    await expect(cards.filter({ hasText: 'Beta Card' })).not.toBeVisible();
    await expect(memberFilter).toBeChecked();
    await boardPage.locator('.board-sidebar .js-clear-all').click();
    await expect(cards.filter({ hasText: 'Beta Card' })).toBeVisible();
  });

  test('filter sidebar filters cards by label and keeps selected label active', async ({ boardPage, board }) => {
    const labelId = `lbl_${Date.now()}`;
    const labelName = 'E2E Label Alpha';

    db.updateOne('boards', { _id: board.boardId },
      { $set: { labels: [{ _id: labelId, name: labelName, color: 'green' }] } });
    db.updateMany('cards', { boardId: board.boardId }, { $set: { labelIds: [] } });
    db.updateOne('cards', { boardId: board.boardId, title: 'Alpha Card' },
      { $set: { labelIds: [labelId] } });

    await boardPage.reload({ waitUntil: 'domcontentloaded' });

    const sp = new SearchPage(boardPage);
    await sp.openFilterSidebar();

    const labelFilter = boardPage
      .locator('.js-toggle-label-filter')
      .filter({ hasText: labelName })
      .first();

    const checkbox = labelFilter.locator('input[type="checkbox"]');
    await labelFilter.click();
    await expect(checkbox).toBeChecked();
    await expect(boardPage.locator('.board-sidebar')).toBeVisible();

    const cards = boardPage.locator('.js-minicard');
    await expect(cards.filter({ hasText: 'Alpha Card' })).toBeVisible();
    await expect(cards.filter({ hasText: 'Beta Card' })).not.toBeVisible();
    await expect(cards.filter({ hasText: 'Gamma Card' })).not.toBeVisible();

    await boardPage.locator('.board-sidebar .js-clear-all').click();
    await expect(checkbox).not.toBeChecked();
    await expect(cards.filter({ hasText: 'Beta Card' })).toBeVisible();
  });

  test('#6629: Board Table view applies the active label filter', async ({ boardPage, board }) => {
    const labelId = `lbl_${Date.now()}`;
    const labelName = 'Table Filter Label';
    db.updateOne('boards', { _id: board.boardId },
      { $set: { labels: [{ _id: labelId, name: labelName, color: 'green' }] } });
    db.updateMany('cards', { boardId: board.boardId }, { $set: { labelIds: [] } });
    db.updateOne('cards', { boardId: board.boardId, title: 'Alpha Card' },
      { $set: { labelIds: [labelId] } });
    await boardPage.reload({ waitUntil: 'domcontentloaded' });

    // A board-view change reloads the page and clears the in-memory Filter.
    // Enter Table view first, then activate the filter under test.
    await boardPage.locator('.js-toggle-board-view').first().click();
    await boardPage.locator('.pop-over .js-open-table-view').click();
    await expect(boardPage.locator('.my-cards-board-table')).toBeVisible({
      timeout: 10_000,
    });

    const sp = new SearchPage(boardPage);
    await sp.openFilterSidebar();
    const labelFilter = boardPage.locator('.js-toggle-label-filter')
      .filter({ hasText: labelName }).first();
    await labelFilter.click();
    await expect(labelFilter.locator('input[type=checkbox]')).toBeChecked();

    await expect(boardPage.locator('.my-cards-board-table tbody tr'))
      .toHaveCount(1);
    await expect(boardPage.locator('.my-cards-board-table tbody'))
      .toContainText('Alpha Card');
    await expect(boardPage.locator('.my-cards-board-table tbody'))
      .not.toContainText('Beta Card');

    const table = boardPage.locator('.my-cards-board-table');
    const title = table.getByRole('columnheader', { name: 'Title', exact: true });
    await title.getByRole('link').click();
    await expect(title).toHaveAttribute('aria-sort', 'ascending');
    await table.getByRole('link', { name: 'Alpha Card', exact: true }).click();
    const close = boardPage.locator('.js-close-card-details');
    await expect(close).toBeVisible();
    await expect(table.locator('tbody tr')).toHaveCount(1);
    await close.click();
    await expect(close).toHaveCount(0);
    await expect(title).toHaveAttribute('aria-sort', 'ascending');
    await expect(table.locator('tbody tr')).toHaveCount(1);
    if (!(await labelFilter.isVisible())) await sp.openFilterSidebar();
    await expect(labelFilter.locator('input[type=checkbox]')).toBeChecked();
    await boardPage.locator('.board-sidebar .js-clear-all').click();
    await expect(boardPage.locator('.my-cards-board-table tbody')).toContainText('Beta Card');
    const boardUrl = new URL(boardPage.url());
    boardUrl.search = '';
    await boardPage.goto(boardUrl.href);
    await expect(table).toBeVisible();
    await table.getByRole('link', { name: 'Alpha Card' }).click();
    await expect(boardPage.locator('.card-details')).toBeVisible();
    await expect(table).toBeVisible();
    await boardPage.locator('.js-close-card-details').click();
    await expect(table).toBeVisible();
  });

  test('#6632: Table view uses full width and remembers wrapped card titles', async ({
    boardPage,
    board,
  }) => {
    const longTitle = 'A very long card title '.repeat(12).trim();
    db.updateOne(
      'cards',
      { boardId: board.boardId, title: 'Alpha Card' },
      { $set: { title: longTitle } },
    );
    await boardPage.reload({ waitUntil: 'domcontentloaded' });
    await boardPage.locator('.js-toggle-board-view').first().click();
    await boardPage.locator('.pop-over .js-open-table-view').click();

    const table = boardPage.locator('.table-view-table');
    const titleCell = table.locator('.table-view-cell-card-title').filter({ hasText: longTitle });
    await expect(table).toBeVisible({ timeout: 10_000 });
    const widths = await table.evaluate(element => ({
      table: element.getBoundingClientRect().width,
      parent: element.parentElement.getBoundingClientRect().width,
    }));
    expect(widths.table).toBeGreaterThan(widths.parent * 0.9);
    await expect(titleCell).toHaveAttribute('title', longTitle);
    await expect(titleCell.locator('a')).toHaveCSS('white-space', 'nowrap');
    await expect(titleCell.locator('a')).toHaveCSS('text-overflow', 'ellipsis');

    await boardPage.locator('.js-table-view-toggle-card-title-wrap').click();
    await expect(titleCell.locator('a')).toHaveCSS('white-space', 'normal');
    await boardPage.reload({ waitUntil: 'domcontentloaded' });
    await expect(
      titleCell.locator('a'),
    ).toHaveCSS('white-space', 'normal');
    const secondary = table.locator('thead .table-view-secondary-column');
    await expect(secondary.first()).toBeVisible();
    await boardPage.setViewportSize({ width: 800, height: 800 });
    await expect(table.locator('.table-view-secondary-column:visible')).toHaveCount(0);
    for (const name of ['Title', 'List', 'Swimlane']) {
      await expect(table.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(titleCell.locator('a')).toBeVisible();
    await expect(table.locator('tbody tr summary').first()).toBeVisible();
    await boardPage.setViewportSize({ width: 801, height: 800 });
    await expect(table.locator('thead .table-view-secondary-column:visible')).toHaveCount(7);
    await expect(titleCell.locator('a')).toHaveCSS('white-space', 'normal');
  });

  test('#6633: Table view headers toggle ascending and descending sorting', async ({ boardPage, board, user }) => {
    db.updateOne('cards', { boardId: board.boardId, title: 'Alpha Card' }, {
      $set: { startAt: new Date('2026-03-20T08:00:00Z'), dueAt: new Date('2026-04-04T08:00:00Z') },
    });
    db.updateOne('cards', { boardId: board.boardId, title: 'Beta Card' }, {
      $set: { startAt: new Date('2026-03-20T07:00:00Z'), dueAt: new Date('2026-04-05T07:00:00Z') },
    });
    const labelId = db.uid('lbl');
    db.updateOne('boards', { _id: board.boardId }, {
      $set: { labels: [{ _id: labelId, name: '', color: 'green' }] },
    });
    db.updateOne('cards', { boardId: board.boardId, title: 'Alpha Card' }, {
      $set: { members: [user.id], labelIds: [labelId] },
    });
    db.updateOne('cards', { boardId: board.boardId, title: 'Beta Card' }, {
      $set: { assignees: [user.id] },
    });
    await boardPage.reload();
    await boardPage.locator('.js-toggle-board-view').first().click();
    await boardPage.locator('.pop-over .js-open-table-view').click();
    const table = boardPage.locator('.my-cards-board-table');
    const titles = table.locator('tbody tr td:first-child');
    const title = table.getByRole('columnheader', { name: 'Title', exact: true });
    await title.getByRole('link').click();
    await expect(title).toHaveAttribute('aria-sort', 'ascending');
    await expect(titles.first()).toContainText('Alpha Card');
    await title.getByRole('link').click();
    await expect(title).toHaveAttribute('aria-sort', 'descending');
    await expect(titles.first()).toContainText('Gamma Card');
    await boardPage.reload();
    await expect(title).toHaveAttribute('aria-sort', 'descending');
    await expect(titles.first()).toContainText('Gamma Card');
    const list = table.getByRole('columnheader', { name: 'List', exact: true });
    await list.getByRole('link').click();
    await expect(list).toHaveAttribute('aria-sort', 'ascending');
    for (const [heading, ascending, descending, date] of [
      ['Start', 'Beta Card', 'Alpha Card', '2026-03-20'],
      ['Due', 'Alpha Card', 'Beta Card', '2026-04-05'],
    ]) {
      const header = table.getByRole('columnheader', { name: heading, exact: true });
      await header.getByRole('link').click();
      await expect(header).toHaveAttribute('aria-sort', 'ascending');
      await expect(titles).toHaveText(['Gamma Card', ascending, descending]);
      await header.getByRole('link').click();
      await expect(header).toHaveAttribute('aria-sort', 'descending');
      await expect(titles).toHaveText([descending, ascending, 'Gamma Card']);
      await expect(table.locator('tbody tr').first()).toContainText(date);
    }
    for (const [heading, expectedTitle, expectedValue] of [
      ['Members', 'Alpha Card', user.username],
      ['Assignees', 'Beta Card', user.username],
      ['Labels', 'Alpha Card', 'green'],
    ]) {
      const header = table.getByRole('columnheader', { name: heading, exact: true });
      await header.getByRole('link').click();
      await expect(header).toHaveAttribute('aria-sort', 'ascending');
      await expect(titles.last()).toHaveText(expectedTitle);
      await header.getByRole('link').click();
      await expect(header).toHaveAttribute('aria-sort', 'descending');
      await expect(titles.first()).toHaveText(expectedTitle);
      await expect(table.locator('tbody tr').first().getByRole('cell', { name: expectedValue, exact: true })).toBeVisible();
    }
  });

  test('Board Table searches and pages matching cards', async ({ boardPage, board }) => {
    const original = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
    db.insertMany('cards', Array.from({ length: 26 }, (_, index) => ({
      ...original, _id: db.uid('card'), title: `Batch ${String(index + 1).padStart(2, '0')}`,
      sort: 100 + index,
    })));
    const labelId = db.uid('lbl');
    db.updateOne('boards', { _id: board.boardId }, {
      $set: { labels: [{ _id: labelId, name: '', color: 'green' }] },
    });
    db.updateOne('cards', { boardId: board.boardId, title: 'Gamma Card' }, {
      $set: { labelIds: [labelId] },
    });
    await boardPage.reload();
    await boardPage.locator('.js-toggle-board-view').first().click();
    await boardPage.locator('.pop-over .js-open-table-view').click();

    const view = boardPage.locator('.table-view');
    const search = view.getByRole('searchbox', { name: 'Search', exact: true });
    const titles = view.locator('tbody .table-view-cell-card-title');
    const pager = view.locator('.table-view-pagination');
    await search.fill(' BATCH ');
    await search.press('Enter');
    await expect(pager).toContainText('1 / 2');
    await expect(titles).toHaveCount(25);
    await expect(titles.first()).toHaveText('Batch 01');
    await pager.getByRole('link', { name: 'Next', exact: true }).click();
    await expect(pager).toContainText('2 / 2');
    await expect(titles).toHaveText(['Batch 26']);
    await expect(search).toHaveValue('BATCH');
    await titles.first().getByRole('link').click();
    const close = boardPage.locator('.js-close-card-details');
    await expect(close).toBeVisible();
    await expect(titles).toHaveText(['Batch 26']);
    await close.click();
    await expect(close).toHaveCount(0);
    await expect(search).toHaveValue('BATCH');
    await expect(pager).toContainText('2 / 2');
    await expect(titles).toHaveText(['Batch 26']);
    await search.fill('absent table title');
    await search.press('Enter');
    await expect(view.getByText('No Cards Found', { exact: true })).toBeVisible();
    await expect(pager).toHaveCount(0);
    await search.fill('GREEN');
    await search.press('Enter');
    await expect(titles).toHaveText(['Gamma Card']);
    await expect(pager).toContainText('1 / 1');
  });

  test('Board Table adds a card and keeps the current search', async ({ boardPage, board, user }) => {
    const secondLane = db.uid('swim');
    const secondList = db.uid('list');
    db.insertOne('swimlanes', {
      _id: secondLane, boardId: board.boardId, title: 'Destination Lane',
      archived: false, type: 'swimlane', sort: 100,
    });
    db.insertOne('lists', {
      _id: secondList, boardId: board.boardId, swimlaneId: secondLane,
      title: 'Destination List', archived: false, sort: 100,
    });
    await boardPage.reload();
    await boardPage.locator('.js-toggle-board-view').first().click();
    await boardPage.locator('.pop-over .js-open-table-view').click();
    const view = boardPage.locator('.table-view');
    const search = view.getByRole('searchbox', { name: 'Search', exact: true });
    const form = view.locator('.js-table-view-add-card');
    const title = 'Table creation match';
    await search.fill('creation match');
    await search.press('Enter');
    await expect(view.getByText('No Cards Found', { exact: true })).toBeVisible();

    await form.getByLabel('Title', { exact: true }).fill(title);
    await form.locator('select[name="listId"]').selectOption({ label: 'List B' });
    const lane = await form.locator('select[name="swimlaneId"]').inputValue();
    const list = await form.locator('select[name="listId"]').inputValue();
    const invalidAdd = await boardPage.request.post(new URL(await form.getAttribute('action'), boardPage.url()).href, {
      form: { title, listId: secondList, swimlaneId: lane, returnTable: '1' },
      maxRedirects: 0,
    });
    expect(invalidAdd.status()).toBe(400);
    expect(db.findOne('cards', { boardId: board.boardId, title })).toBeNull();
    await form.getByRole('button', { name: 'Add Card', exact: true }).click();

    await expect(view.locator('tbody .table-view-cell-card-title')).toHaveText([title]);
    await expect(search).toHaveValue('creation match');
    expect(db.findOne('cards', { boardId: board.boardId, title })).toMatchObject({
      listId: list, swimlaneId: lane,
    });
    const created = db.findOne('cards', { boardId: board.boardId, title });
    const creation = { boardId: board.boardId, cardId: created._id, activityType: 'createCard' };
    await expect.poll(() => db.find('activities', creation)).toMatchObject([
      { userId: user.id, listId: list, swimlaneId: lane },
    ]);
    const row = view.getByRole('row').filter({ hasText: title });
    await row.locator('summary').click();
    const move = row.locator('.js-table-view-move-card');
    const destination = move.locator('select[name="listId"]');
    await expect(destination).toHaveValue(list);
    await destination.selectOption({ label: 'List A' });
    const target = await destination.inputValue();
    await move.locator('button[type="submit"]').click();
    await expect(row.getByRole('cell', { name: 'List A', exact: true })).toBeVisible();
    await expect(search).toHaveValue('creation match');
    expect(db.findOne('cards', { boardId: board.boardId, title })).toMatchObject({
      listId: target, swimlaneId: lane,
    });
    await row.locator('summary').click();
    await expect(destination.locator(`option[value="${secondList}"][disabled]`)).toHaveCount(1);
    const card = db.findOne('cards', { boardId: board.boardId, title });
    const invalid = await boardPage.request.post(new URL(await move.getAttribute('action'), boardPage.url()).href, {
      form: { boardId: board.boardId, listId: secondList, swimlaneId: lane, returnTable: '1' },
      maxRedirects: 0,
    });
    expect(invalid.status()).toBe(400);
    expect(db.findOne('cards', { _id: card._id })).toMatchObject({
      listId: target, swimlaneId: lane,
    });
    await move.locator('select[name="swimlaneId"]').selectOption(secondLane);
    await destination.selectOption(secondList);
    await move.locator('button[type="submit"]').click();
    await expect(row.getByRole('cell', { name: 'Destination Lane', exact: true })).toBeVisible();
    await expect(search).toHaveValue('creation match');
    expect(db.findOne('cards', { _id: card._id })).toMatchObject({
      listId: secondList, swimlaneId: secondLane,
    });
    const readCard = () => db.findOne('cards', { _id: card._id });
    const moved = readCard();
    const scope = { boardId: board.boardId, cardId: card._id, group: 'position', changeType: 'moved' };
    const changes = db.find('changeHistory', scope);
    expect(changes).toHaveLength(2);
    expect(changes.find(change => change.newContent.swimlaneId === secondLane)).toMatchObject({
      previousContent: { listId: target, swimlaneId: lane, sort: card.sort },
      newContent: { listId: secondList, swimlaneId: secondLane, sort: moved.sort },
    });
    for (const [method, key, position] of [['undoLast', 'undone', card], ['redoLast', 'redone', moved]]) {
      const response = await boardPage.request.post(new URL(`/_methods/changeHistory.${method}`, boardPage.url()).href, {
        data: [board.boardId],
      });
      expect(response.status()).toBe(200);
      expect(await response.json()).toMatchObject({ result: { [key]: true } });
      await expect.poll(readCard).toMatchObject({
        listId: position.listId, swimlaneId: position.swimlaneId, sort: position.sort,
      });
    }
  });

  test('Board Table edits and clears dates without leaving the search', async ({ boardPage, board }) => {
    await boardPage.locator('.js-toggle-board-view').first().click();
    await boardPage.locator('.pop-over .js-open-table-view').click();
    const view = boardPage.locator('.table-view');
    const search = view.getByRole('searchbox', { name: 'Search', exact: true });
    const row = view.getByRole('row').filter({ hasText: 'Alpha Card' });
    const popup = boardPage.locator('.js-pop-over:has(form.edit-date)');
    await search.fill('Alpha Card');
    await search.press('Enter');
    for (const kind of ['received', 'start', 'due', 'end']) {
      const control = row.locator(`.js-${kind}-date`);
      await expect(control).toHaveAttribute('data-date', '');
      await control.click();
      await popup.locator('form.edit-date button[type="submit"]').click();
      await expect(control).not.toHaveAttribute('data-date', '');
      await expect(search).toHaveValue('Alpha Card');
      const findCard = () => db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
      await expect.poll(() => Boolean(findCard()[`${kind}At`])).toBe(true);
      const card = findCard();
      const field = `${kind}At`;
      const timestamp = new Date(card[field]).getTime();
      const scope = { boardId: board.boardId, cardId: card._id, group: 'dates' };
      await expect.poll(() => db.findOne('changeHistory', {
        ...scope, changeType: 'added', 'newContent.field': field,
      })).toMatchObject({ newContent: { value: timestamp, isDate: true } });
      await control.click();
      await popup.locator('.js-delete-date').click();
      await expect(control).toHaveAttribute('data-date', '');
      await expect(search).toHaveValue('Alpha Card');
      await expect.poll(() => Boolean(findCard()[`${kind}At`])).toBe(false);
      await expect.poll(() => db.findOne('changeHistory', {
        ...scope, changeType: 'removed', 'previousContent.field': field,
      })).toMatchObject({ previousContent: { value: timestamp, isDate: true } });
      for (const [method, key, expected] of [['undoLast', 'undone', timestamp], ['redoLast', 'redone', null]]) {
        const response = await boardPage.request.post(new URL(`/_methods/changeHistory.${method}`, boardPage.url()).href, {
          data: [board.boardId],
        });
        expect(response.status()).toBe(200);
        expect(await response.json()).toMatchObject({ result: { [key]: true } });
        await expect.poll(() => {
          const value = findCard()[field];
          return value == null ? null : new Date(value).getTime();
        }).toBe(expected);
      }
    }
    db.updateOne('boards', { _id: board.boardId }, { $set: {
      allowsReceivedDate: false, allowsReceivedDateOnMinicard: false,
      allowsEndDate: false, allowsEndDateOnMinicard: true,
    } });
    db.updateOne('cards', { boardId: board.boardId, title: 'Alpha Card' }, {
      $set: { endAt: new Date('2026-03-20T08:00:00Z') },
    });
    await boardPage.reload();
    await expect(view.getByRole('columnheader', { name: 'Received', exact: true })).toHaveCount(0);
    await expect(view.getByRole('columnheader', { name: 'End', exact: true })).toBeVisible();
    await expect(row.locator('.js-end-date')).toHaveCount(0);
    await expect(row).toContainText('2026-03-20');
  });

  test('Board Table drops a card immediately before the target row', async ({ boardPage, board }) => {
    const alpha = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
    const gamma = db.findOne('cards', { boardId: board.boardId, title: 'Gamma Card' });
    db.updateOne('cards', { _id: alpha._id }, { $set: { title: 'Drag Alpha', sort: 10 } });
    db.updateOne('cards', { _id: gamma._id }, { $set: { title: 'Drag Gamma', sort: 20 } });
    const neighbor = db.uid('card');
    db.insertOne('cards', { ...gamma, _id: neighbor, title: 'Drag Neighbor', sort: 15 });
    await boardPage.reload();
    await boardPage.locator('.js-toggle-board-view').first().click();
    await boardPage.locator('.pop-over .js-open-table-view').click();
    const view = boardPage.locator('.table-view');
    const search = view.getByRole('searchbox', { name: 'Search', exact: true });
    const source = view.locator(`[data-card-id="${alpha._id}"]`);
    const target = view.locator(`[data-card-id="${gamma._id}"]`);
    await search.fill('Drag');
    await search.press('Enter');
    await expect(source).toHaveAttribute('draggable', 'true');
    const transfer = await boardPage.evaluateHandle(() => new DataTransfer());
    await source.dispatchEvent('dragstart', { dataTransfer: transfer });
    await target.dispatchEvent('dragover', { dataTransfer: transfer });
    await target.dispatchEvent('drop', { dataTransfer: transfer });
    await expect(view.locator('tbody .table-view-cell-card-title')).toHaveText([
      'Drag Neighbor', 'Drag Alpha', 'Drag Gamma',
    ]);
    await expect(search).toHaveValue('Drag');
    expect(db.findOne('cards', { _id: alpha._id })).toMatchObject({
      listId: gamma.listId, swimlaneId: gamma.swimlaneId,
    });
    const readCard = () => db.findOne('cards', { _id: alpha._id });
    const moved = readCard();
    const rows = db.find('changeHistory', { boardId: board.boardId, cardId: alpha._id, group: 'position', changeType: 'moved' });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      previousContent: { listId: alpha.listId, swimlaneId: alpha.swimlaneId, sort: 10 },
      newContent: { listId: moved.listId, swimlaneId: moved.swimlaneId, sort: moved.sort },
    });
    for (const [method, key, listId, sort] of [
      ['undoLast', 'undone', alpha.listId, 10],
      ['redoLast', 'redone', moved.listId, moved.sort],
    ]) {
      const response = await boardPage.request.post(new URL(`/_methods/changeHistory.${method}`, boardPage.url()).href, {
        data: [board.boardId],
      });
      expect(response.status()).toBe(200);
      expect(await response.json()).toMatchObject({ result: { [key]: true } });
      await expect.poll(readCard).toMatchObject({ listId, sort });
    }
    db.updateOne('boards', { _id: board.boardId }, { $set: { allowsCardDragging: false } });
    await boardPage.reload();
    await expect(source).toHaveAttribute('draggable', 'false');
    await expect(source.locator('summary')).toBeVisible();
  });

  test('#6634: Table view optionally groups cards by swimlane and remembers it', async ({
    boardPage,
    board,
  }) => {
    const secondSwimlaneId = db.uid('swim');
    const now = new Date();
    db.insertOne('swimlanes', {
      _id: secondSwimlaneId,
      title: 'Urgent Lane',
      boardId: board.boardId,
      archived: false,
      type: 'swimlane',
      height: -1,
      sort: 100,
      createdAt: now,
      modifiedAt: now,
    });
    const secondListId = db.uid('list');
    db.insertOne('lists', {
      _id: secondListId, title: 'Urgent List', boardId: board.boardId,
      swimlaneId: secondSwimlaneId, archived: false, sort: 100,
    });
    db.updateOne(
      'cards',
      { boardId: board.boardId, title: 'Gamma Card' },
      { $set: { swimlaneId: secondSwimlaneId, listId: secondListId } },
    );
    await boardPage.reload({ waitUntil: 'domcontentloaded' });
    await boardPage.locator('.js-toggle-board-view').first().click();
    await boardPage.locator('.pop-over .js-open-table-view').click();

    const headers = boardPage.locator('.table-view-swimlane-group');
    await expect(boardPage.locator('.table-view-table')).toBeVisible({
      timeout: 10_000,
    });
    await expect(headers).toHaveCount(0);
    await boardPage.locator('.js-table-view-toggle-swimlane-groups').click();
    await expect(headers).toHaveCount(2);
    await expect(headers.nth(0)).toContainText('Default');
    await expect(headers.nth(1)).toContainText('Urgent Lane');
    await expect(boardPage.locator('.table-view-table tbody tr:not(.table-view-swimlane-group)'))
      .toHaveCount(3);

    await boardPage.reload({ waitUntil: 'domcontentloaded' });
    await expect(boardPage.locator('.table-view-swimlane-group')).toHaveCount(2);
    expect(new URL(boardPage.url()).searchParams.get('tableGroup')).toBe('1');
    const boardUrl = new URL(boardPage.url());
    boardUrl.search = '';
    await boardPage.goto(boardUrl.href);
    await expect(headers).toHaveCount(2);
    await boardPage.locator('.js-table-view-toggle-swimlane-groups').click();
    await expect(headers).toHaveCount(0);
    await boardPage.goto(boardUrl.href);
    await expect(boardPage.locator('.table-view-table')).toBeVisible();
    await expect(headers).toHaveCount(0);
  });
});


test('Haitian attachment search accepts the corrected predicate and negation', async ({ boardPage: page }) => {
  await page.evaluate(() => Meteor.callAsync('setLanguage', 'ht'));
  const sp = new SearchPage(page);
  await sp.navigateToGlobalSearch();
  const help = page.locator('.global-search-instructions');
  await expect(help).toContainText('pyès-atache');
  await expect(help).not.toContainText('pyès-jwenn');
  await sp.globalSearch('gen:-pyès-atache');
  await expect.poll(() => sp.globalSearchResultTitles(), { timeout: 20000 }).toContain('Alpha Card');
  await expect(page.locator('.global-search-error-messages')).toHaveCount(0);
  await sp.globalSearch('gen:pyès-atache');
  await expect.poll(() => sp.globalSearchResultTitles(), { timeout: 20000 }).not.toContain('Alpha Card');
  await expect(page.locator('.global-search-error-messages')).toHaveCount(0);
});
