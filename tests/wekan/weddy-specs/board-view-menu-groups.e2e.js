'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('board view menus group available views and keep headings inert', async ({ boardPage: page }) => {
  await page.locator('.js-toggle-board-view').first().click();
  const menu = page.locator('.js-pop-over .pop-over-list');
  const headings = menu.locator('.board-view-group-heading');
  await expect(headings.first()).toHaveText('Board');
  const rows = await menu.locator('li').evaluateAll(items => items.map(item => ({
    heading: item.classList.contains('board-view-group-heading') ? item.textContent.trim() : '',
    classes: item.querySelector('a')?.className || '',
  })));
  const orders = ['Board', 'Calendar and time', 'Scrum', 'Kanban flow', 'Overview', 'Communication and code'];
  const actual = rows.filter(row => row.heading).map(row => row.heading);
  expect(actual.slice(0, 3)).toEqual(orders.slice(0, 3));
  expect(actual).toEqual(orders.filter(heading => actual.includes(heading)));
  let group;
  const groups = new Map();
  for (const row of rows) {
    if (row.heading) group = row.heading;
    else for (const name of row.classes.split(' ')) groups.set(name, group);
  }
  expect(groups.get('js-open-swimlanes-view')).toBe('Board');
  expect(groups.get('js-open-cal-view')).toBe('Calendar and time');
  expect(groups.get('js-open-sprints-view')).toBe('Scrum');
  for (const view of ['release-burndown', 'epic-progress']) {
    expect(groups.get('js-open-' + view + '-view')).toBe('Scrum');
  }
  for (const view of ['burndown', 'burnup', 'created-resolved', 'net-flow', 'throughput-run', 'throughput-histogram', 'due-date-performance', 'average-age', 'time-in-list', 'lead-time', 'cycle-time', 'control-chart', 'flow-efficiency', 'wip-run', 'cumulative-flow', 'aging-wip', 'process-behavior']) {
    expect(groups.get('js-open-' + view + '-view')).toBe('Kanban flow');
  }
  for (const view of ['dashboard', 'workload', 'distribution', 'dependency-map', 'activity-heatmap']) {
    expect(groups.get('js-open-' + view + '-view')).toBe('Overview');
  }
  const url = page.url();
  await headings.first().click();
  await expect(menu).toBeVisible();
  expect(page.url()).toBe(url);
});

test('board view menus honor saved ordering within each group', async ({ boardPage: page, board }) => {
  db.updateOne('boards', { _id: board.boardId }, { $set: { boardViewOrder: [
    'board-view-velocity', 'board-view-sprints', 'board-view-time', 'board-view-cal', 'board-view-swimlanes',
  ] } });
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  const positions = await page.locator('.js-pop-over .pop-over-list a.js-board-view-entry')
    .evaluateAll(entries => entries.map(entry => entry.className));
  const index = name => positions.findIndex(entry => entry.split(' ').includes(`js-open-${name}-view`));
  for (const name of ['swimlanes', 'time', 'cal', 'velocity', 'sprints']) expect(index(name)).toBeGreaterThanOrEqual(0);
  expect(index('swimlanes')).toBeLessThan(index('time'));
  expect(index('time')).toBeLessThan(index('cal'));
  expect(index('cal')).toBeLessThan(index('velocity'));
  expect(index('velocity')).toBeLessThan(index('sprints'));
});

test('board view menus hide saved entries and omit empty groups', async ({ boardPage: page, board }) => {
  const hidden = Object.fromEntries(['product-backlog', 'sprints', 'sprint-report', 'velocity',
    'release-burndown', 'epic-progress', 'time', 'dashboard', 'workload', 'distribution', 'dependency-map', 'activity-heatmap'].map(view =>
    ['board-view-' + view, { showOnPrivate: false, showOnPublic: true }]));
  db.updateOne('boards', { _id: board.boardId }, { $set: { boardViewSettings: hidden } });
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  const menu = page.locator('.js-pop-over .pop-over-list');
  await expect(menu.locator('.js-open-cal-view')).toBeVisible();
  await expect(menu.locator('.js-open-time-view, .js-open-sprints-view')).toHaveCount(0);
  await expect(menu.locator('.board-view-group-heading', { hasText: /^Scrum$/ })).toHaveCount(0);
  await expect(menu.locator('.js-open-workload-view, .js-open-distribution-view, .js-open-dependency-map-view, .js-open-activity-heatmap-view')).toHaveCount(0);
  await expect(menu.locator('.board-view-group-heading', { hasText: /^Overview$/ })).toHaveCount(0);
  await expect(menu.locator('.board-view-group-heading', { hasText: /^Kanban flow$/ })).toBeVisible();
});

test('public board view menus distinguish visitors from members', async ({ boardPage: member, browser, board, baseURL }) => {
  db.updateOne('boards', { _id: board.boardId }, { $set: {
    permission: 'public',
    boardViewSettings: {
      'board-view-time': { showOnPrivate: true, showOnPublic: false },
      'board-view-cal': { showOnPrivate: false, showOnPublic: true },
      'board-view-workload': { showOnPrivate: true, showOnPublic: false },
      'board-view-distribution': { showOnPrivate: false, showOnPublic: true },
    },
  } });
  const visitor = await browser.newPage({ baseURL });
  try {
    await member.reload();
    await visitor.goto(`/b/${board.boardId}/${board.slug}`);
    for (const [page, visible, hidden] of [[member, 'time', 'cal'], [visitor, 'cal', 'time']]) {
      await page.locator('.js-toggle-board-view').first().click();
      const menu = page.locator('.js-pop-over .pop-over-list');
      await expect(menu.locator(`.js-open-${visible}-view`)).toBeVisible();
      await expect(menu.locator(`.js-open-${hidden}-view`)).toHaveCount(0);
      const [visibleReport, hiddenReport] = page === member ? ['workload', 'distribution'] : ['distribution', 'workload'];
      await expect(menu.locator(`.js-open-${visibleReport}-view`)).toBeVisible();
      await expect(menu.locator(`.js-open-${hiddenReport}-view`)).toHaveCount(0);
    }
  } finally {
    await visitor.close();
  }
});

test('board report defaults follow the audience and hidden report links fall back', async ({ boardPage: member, browser, board, baseURL, user }) => {
  db.updateOne('boards', { _id: board.boardId }, { $set: {
    permission: 'public',
    defaultPrivateBoardView: 'board-view-workload',
    defaultPublicBoardView: 'board-view-distribution',
    boardViewSettings: {
      'board-view-workload': { showOnPrivate: true, showOnPublic: false },
      'board-view-distribution': { showOnPrivate: false, showOnPublic: true },
    },
  } });
  db.updateOne('users', { _id: user.id }, { $unset: { 'profile.boardViews': '', 'profile.boardView': '' } });
  const visitor = await browser.newPage({ baseURL });
  const url = `/b/${board.boardId}/${board.slug}`;
  try {
    for (const [page, title, hidden] of [[member, 'Workload', 'distribution'], [visitor, 'Distribution', 'workload']]) {
      await page.goto(url);
      await expect(page.locator('.weekly-flow-view h2')).toHaveText(title);
      await page.goto(`${url}?view=${hidden}`);
      await expect(page.locator('.weekly-flow-view')).toHaveCount(0);
      await expect(page.locator('.js-minicard').first()).toBeVisible();
    }
  } finally {
    await visitor.close();
  }
});

test('board links open the audience default and allow an explicit view', async ({ boardPage: member, browser, board, baseURL, user }) => {
  db.updateOne('boards', { _id: board.boardId }, { $set: {
    permission: 'public',
    defaultPrivateBoardView: 'board-view-time',
    defaultPublicBoardView: 'board-view-cal',
  } });
  db.updateOne('users', { _id: user.id }, { $unset: { 'profile.boardViews': '', 'profile.boardView': '' } });
  const visitor = await browser.newPage({ baseURL });
  const url = `/b/${board.boardId}/${board.slug}`;
  try {
    await member.goto(url);
    await expect(member.locator('.time-view')).toBeVisible();
    await visitor.goto(url);
    await expect(visitor.locator('#calendar-view')).toBeVisible();
    await member.goto(`${url}?view=swimlanes`);
    await expect(member.locator('.js-minicard').first()).toBeVisible();
    const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
    await member.goto(`${url}/${card._id}`);
    await expect(member.locator('.js-card-details')).toBeVisible();
  } finally {
    await visitor.close();
  }
});

test('a hidden personal view falls back to the board default', async ({ boardPage: page, board, user }) => {
  const view = 'profile.boardViews.' + board.boardId;
  db.updateOne('users', { _id: user.id }, { $set: { [view]: 'board-view-cal' } });
  db.updateOne('boards', { _id: board.boardId }, { $set: { defaultPrivateBoardView: 'board-view-time' } });
  const url = `/b/${board.boardId}/${board.slug}`;
  await page.goto(url);
  await expect(page.locator('#calendar-view')).toBeVisible();

  db.updateOne('boards', { _id: board.boardId }, { $set: {
    boardViewSettings: { 'board-view-cal': { showOnPrivate: false } },
  } });
  await page.goto(url);
  await expect(page.locator('.time-view')).toBeVisible();
  expect(db.findOne('users', { _id: user.id }).profile.boardViews[board.boardId]).toBe('board-view-cal');
});

test('choosing Time in the menu remembers it for that board', async ({ boardPage: page, board, user }) => {
  const url = `/b/${board.boardId}/${board.slug}`;
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-time-view').click();
  await expect(page.locator('.time-view')).toBeVisible();
  await expect.poll(() => db.findOne('users', { _id: user.id }).profile.boardViews?.[board.boardId])
    .toBe('board-view-time');
  await page.goto(url);
  await expect(page.locator('.time-view')).toBeVisible();
});

test('choosing a Scrum view remembers it for that board', async ({ boardPage: page, board, user }) => {
  const url = `/b/${board.boardId}/${board.slug}`;
  for (const [view, title] of [['sprints', 'Sprints'], ['product-backlog', 'Product Backlog'],
    ['velocity', 'Velocity'], ['sprint-report', 'Sprint Report']]) {
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator(`.js-pop-over .js-open-${view}-view`).click();
    await expect(page.locator('.scrum-view').getByRole('heading', { name: title, exact: true }).first()).toBeVisible();
    await expect.poll(() => db.findOne('users', { _id: user.id }).profile.boardViews?.[board.boardId])
      .toBe('board-view-' + view);
    await page.goto(url);
    await expect(page.locator('.scrum-view').getByRole('heading', { name: title, exact: true }).first()).toBeVisible();
  }
});

test('board admins can change the default and hide another view from settings', async ({ boardPage: page, board, browser, baseURL }) => {
  const openSettings = async () => {
    const menu = page.locator('.board-sidebar .js-open-board-menu');
    if (!(await menu.isVisible())) await page.locator('.js-toggle-page-sidebar').first().click();
    await menu.click();
    await page.locator('.js-pop-over .js-open-board-view-settings').click();
    return page.locator('.js-pop-over .board-view-settings');
  };
  let popup = await openSettings();
  await expect(popup.locator('.board-view-settings-head h4')).toHaveText([
    'Default on Public Board', 'Show on Public Board', 'Default on Private Board', 'Show on Private Board', 'Description',
  ]);
  const time = popup.locator('[data-view="board-view-time"]');
  const defaultTime = time.locator('.js-board-view-default[data-visibility="private"]');
  await expect(defaultTime).toHaveAttribute('aria-pressed', 'false');
  await defaultTime.press('Enter');
  await expect.poll(() => db.getBoard(board.boardId).defaultPrivateBoardView).toBe('board-view-time');

  await page.reload();
  popup = await openSettings();
  await expect(popup.locator('[data-view="board-view-time"] .js-board-view-default[data-visibility="private"]'))
    .toHaveAttribute('aria-pressed', 'true');
  const calendar = popup.locator('[data-view="board-view-cal"] .js-board-view-show[data-visibility="private"]');
  await expect(calendar).toHaveAttribute('aria-pressed', 'true');
  await calendar.press('Space');
  await expect.poll(() => db.getBoard(board.boardId).boardViewSettings?.['board-view-cal']?.showOnPrivate).toBe(false);

  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await expect(page.locator('.js-pop-over .js-open-time-view')).toBeVisible();
  await expect(page.locator('.js-pop-over .js-open-cal-view')).toHaveCount(0);
  db.updateOne('boards', { _id: board.boardId }, { $set: { permission: 'public' } });
  await page.reload();
  popup = await openSettings();
  await popup.locator('[data-view="board-view-cal"] .js-board-view-default[data-visibility="public"]').click();
  await expect.poll(() => db.getBoard(board.boardId).defaultPublicBoardView).toBe('board-view-cal');
  await page.reload();
  popup = await openSettings();
  await popup.locator('[data-view="board-view-time"] .js-board-view-show[data-visibility="public"]').click();
  await expect.poll(() => db.getBoard(board.boardId).boardViewSettings?.['board-view-time']?.showOnPublic).toBe(false);

  const visitor = await browser.newPage({ baseURL });
  try {
    await visitor.goto(`/b/${board.boardId}/${board.slug}`);
    await expect(visitor.locator('#calendar-view')).toBeVisible();
    await visitor.locator('.js-toggle-board-view').first().click();
    await expect(visitor.locator('.js-pop-over .js-open-time-view')).toHaveCount(0);
  } finally {
    await visitor.close();
  }
});

test('REST saves and reads audience defaults for a board', async ({ boardPage: page, board, user }) => {
  const url = `/api/boards/${board.boardId}/boardViewSettings`;
  const headers = { Authorization: `Bearer ${user.token}` };
  const initial = await page.request.get(url, { headers });
  expect(initial.status()).toBe(200);
  expect(await initial.json()).toMatchObject({
    defaultPublicBoardView: 'board-view-swimlanes', defaultPrivateBoardView: 'board-view-swimlanes',
  });
  const defaults = { defaultPublicBoardView: 'board-view-cal', defaultPrivateBoardView: 'board-view-time' };
  const saved = await page.request.put(url, { headers: { ...headers, 'If-Match': initial.headers().etag }, data: defaults });
  expect(saved.status()).toBe(200);
  expect(await saved.json()).toMatchObject(defaults);
  const reopened = await page.request.get(url, { headers });
  expect(await reopened.json()).toMatchObject(defaults);
  const invalid = await page.request.put(url, { headers: { ...headers, 'If-Match': reopened.headers().etag },
    data: { defaultPublicBoardView: 'unknown' } });
  expect(invalid.status()).toBe(400);
  expect(await (await page.request.get(url, { headers })).json()).toMatchObject(defaults);
});

test('REST updates visibility and keeps the selected defaults visible', async ({ boardPage: page, board, user }) => {
  const url = `/api/boards/${board.boardId}/boardViewSettings`;
  const headers = { Authorization: `Bearer ${user.token}` };
  const update = async data => {
    const current = await page.request.get(url, { headers });
    return page.request.put(url, { headers: { ...headers, 'If-Match': current.headers().etag }, data });
  };
  const changed = await update({
    defaultPublicBoardView: 'board-view-cal',
    boardViewSettings: { 'board-view-swimlanes': { showOnPublic: false }, 'board-view-cal': { showOnPrivate: false } },
  });
  expect(changed.status()).toBe(200);
  expect(await changed.json()).toMatchObject({ boardViewSettings: {
    'board-view-swimlanes': { showOnPublic: false, showOnPrivate: true },
    'board-view-cal': { showOnPublic: true, showOnPrivate: false },
  } });
  const denied = await update({ boardViewSettings: { 'board-view-cal': { showOnPublic: false } } });
  expect(denied.status()).toBe(400);
  const reopened = await page.request.get(url, { headers });
  expect(await reopened.json()).toMatchObject({
    defaultPublicBoardView: 'board-view-cal',
    boardViewSettings: { 'board-view-cal': { showOnPublic: true, showOnPrivate: false } },
  });
});

test('REST saves board view order and the menu uses it', async ({ boardPage: page, board, user }) => {
  const url = `/api/boards/${board.boardId}/boardViewSettings`;
  const headers = { Authorization: `Bearer ${user.token}` };
  const initial = await page.request.get(url, { headers });
  const first = ['board-view-time', 'board-view-cal'];
  const saved = await page.request.put(url, {
    headers: { ...headers, 'If-Match': initial.headers().etag },
    data: { boardViewOrder: [...first, first[0]] },
  });
  expect(saved.status()).toBe(200);
  const reopened = await page.request.get(url, { headers });
  const { boardViewOrder } = await reopened.json();
  expect(boardViewOrder.slice(0, 2)).toEqual(first);
  const refused = await page.request.put(url, {
    headers: { ...headers, 'If-Match': reopened.headers().etag },
    data: { boardViewOrder: ['unknown'] },
  });
  expect(refused.status()).toBe(400);
  expect(boardViewOrder.filter(view => view === first[0])).toHaveLength(1);
  expect(boardViewOrder).toContain('board-view-swimlanes');

  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  const views = await page.locator('.js-pop-over .js-open-time-view, .js-pop-over .js-open-cal-view')
    .evaluateAll(entries => entries.map(entry => entry.classList.contains('js-open-time-view') ? 'time' : 'cal'));
  expect(views).toEqual(['time', 'cal']);
});

test('REST rejects a stale board view settings revision', async ({ boardPage: page, board, user }) => {
  const url = `/api/boards/${board.boardId}/boardViewSettings`;
  const auth = { Authorization: `Bearer ${user.token}` };
  const initial = await page.request.get(url, { headers: auth });
  const headers = { ...auth, 'If-Match': initial.headers().etag };
  expect(headers['If-Match']).toBeTruthy();
  const saved = await page.request.put(url, { headers, data: { defaultPrivateBoardView: 'board-view-time' } });
  expect(saved.status()).toBe(200);
  const stale = await page.request.put(url, { headers, data: { defaultPrivateBoardView: 'board-view-cal' } });
  expect(stale.status()).toBe(412);
  const latest = await page.request.get(url, { headers: auth });
  expect(await latest.json()).toMatchObject({ defaultPrivateBoardView: 'board-view-time' });
});

test('REST advertises the board view keys accepted by its settings endpoint', async ({ boardPage: page, board, user }) => {
  const url = `/api/boards/${board.boardId}/boardViewSettings`;
  const auth = { Authorization: `Bearer ${user.token}` };
  const initial = await page.request.get(url, { headers: auth });
  const { keys, boardViewOrder, boardViewSettings } = await initial.json();
  expect(keys).toEqual(expect.arrayContaining(['board-view-swimlanes', 'board-view-cal', 'board-view-time']));
  expect(new Set(keys)).toEqual(new Set(Object.keys(boardViewSettings)));
  expect(new Set(keys)).toEqual(new Set(boardViewOrder));
  const saved = await page.request.put(url, {
    headers: { ...auth, 'If-Match': initial.headers().etag }, data: { boardViewOrder, boardViewSettings },
  });
  expect(saved.status()).toBe(200);
  expect(await saved.json()).toMatchObject({ keys, boardViewOrder, boardViewSettings });
});

test('REST applies a combined board view settings update atomically', async ({ boardPage: page, board, user }) => {
  const url = `/api/boards/${board.boardId}/boardViewSettings`;
  const auth = { Authorization: `Bearer ${user.token}` };
  const initial = await page.request.get(url, { headers: auth });
  const patch = {
    autoWidth: true,
    defaultListWidth: 360,
    defaultPrivateBoardView: 'board-view-time',
    boardViewOrder: ['board-view-time', 'board-view-cal'],
    boardViewSettings: { 'board-view-cal': { showOnPrivate: false } },
  };
  const saved = await page.request.put(url, {
    headers: { ...auth, 'If-Match': initial.headers().etag }, data: patch,
  });
  expect(saved.status()).toBe(200);
  const reopened = await page.request.get(url, { headers: auth });
  const settings = await reopened.json();
  expect(settings).toMatchObject({
    autoWidth: true, defaultListWidth: 360, defaultPrivateBoardView: 'board-view-time',
    boardViewSettings: { 'board-view-cal': { showOnPrivate: false } },
  });
  expect(settings.boardViewOrder.slice(0, 2)).toEqual(patch.boardViewOrder);
  const invalid = await page.request.put(url, {
    headers: { ...auth, 'If-Match': reopened.headers().etag },
    data: { defaultListWidth: 440, boardViewSettings: { 'board-view-time': { showOnPrivate: false } } },
  });
  expect(invalid.status()).toBe(400);
  expect(await (await page.request.get(url, { headers: auth })).json()).toEqual(settings);
});

test('Lists view includes cards from multiple swimlanes and persists', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const listId = db.uid('lists-view-list');
  const laneId = db.uid('lists-view-lane');
  const cardId = db.uid('lists-view-card');
  const numberId = db.uid('lists-view-number');
  const dateId = db.uid('lists-view-date');
  const sharedCardId = db.uid('lists-view-shared-card');
  const boardUrl = new URL(page.url());
  const title = 'Card in a second swimlane';
  const stamp = new Date();
  try {
    db.insertOne('swimlanes', {
      _id: laneId, boardId, title: 'Second swimlane', sort: 2, archived: false, createdAt: stamp,
    });
    db.insertOne('lists', {
      _id: listId, boardId, swimlaneId: laneId, title: 'Second lane list', sort: 10,
      archived: false, createdAt: stamp,
    });
    db.insertOne('cards', {
      _id: cardId, boardId, listId, swimlaneId: laneId, title, userId: user.id,
      sort: 50, archived: false, createdAt: stamp, modifiedAt: stamp, dateLastActivity: stamp,
    });
    db.updateOne('lists', { _id: board.listIds[0] }, { $set: { swimlaneId: '' } });
    db.insertOne('cards', {
      _id: sharedCardId, boardId, listId: board.listIds[0], swimlaneId: laneId,
      title: 'Shared list card in second swimlane', userId: user.id, sort: 55, archived: false,
      createdAt: stamp, modifiedAt: stamp, dateLastActivity: stamp,
    });
    db.insertOne('customFields', {
      _id: numberId, boardIds: [boardId], name: 'Points', type: 'number', settings: {},
      showOnCard: true, showSumAtTopOfList: true, createdAt: stamp, modifiedAt: stamp,
    });
    db.insertOne('customFields', {
      _id: dateId, boardIds: [boardId], name: 'Review date', type: 'date', settings: {},
      showOnCard: true, showSumAtTopOfList: true, createdAt: stamp, modifiedAt: stamp,
    });
    const firstCard = db.findOne('cards', { boardId, title: 'Alpha Card' });
    const dates = ['2026-03-04T12:00:00.000Z', '2026-03-22T12:00:00.000Z'];
    for (const [id, value, date] of [[firstCard._id, 3, dates[0]], [sharedCardId, 5, dates[1]]]) {
      db.updateOne('cards', { _id: id }, { $set: {
        customFields: [{ _id: numberId, value }, { _id: dateId, value: date }],
      } });
    }
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.showCardsCountAt': 0 } });
    await page.reload();
    await expect(page.locator(`#swimlane-${laneId}`).getByText(title, { exact: true })).toBeVisible();
    const firstLane = page.locator(`#swimlane-${board.swimlaneId}`);
    const secondLane = page.locator(`#swimlane-${laneId}`);
    const sharedTitle = 'Shared list card in second swimlane';
    await expect(firstLane.getByText('Alpha Card', { exact: true })).toBeVisible();
    await expect(secondLane.getByText(sharedTitle, { exact: true })).toBeVisible();
    await expect(firstLane.getByText(sharedTitle, { exact: true })).toHaveCount(0);
    await expect(secondLane.getByText('Alpha Card', { exact: true })).toHaveCount(0);
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator('.js-pop-over .js-open-lists-view').click();
    await page.waitForURL(/\?view=lists$/, { waitUntil: 'load' });
    const columns = page.locator('.list-group.js-lists .js-list:not(.js-list-composer)');
    await expect(columns).toHaveCount(board.listIds.length + 1);
    await expect(page.locator(`#js-list-${listId} .cardCount`).filter({ visible: true })).toHaveText('1 Card');
    const sharedColumn = page.locator(`#js-list-${board.listIds[0]}`);
    await expect(sharedColumn.getByText('Alpha Card', { exact: true })).toBeVisible();
    await expect(sharedColumn.getByText('Shared list card in second swimlane', { exact: true })).toBeVisible();
    await expect(sharedColumn.locator('.cardCount').filter({ visible: true })).toHaveText('2 Cards');
    await expect(sharedColumn.locator('.list-sum-badge').filter({ hasText: '∑' })).toHaveText('∑ 8');
    const range = sharedColumn.locator('.list-sum-badge time');
    await expect(range).toHaveCount(2);
    const displayedDates = await range.evaluateAll(times => times.map(time => time.dateTime.slice(0, 10)));
    expect(displayedDates).toEqual(dates.map(date => date.slice(0, 10)));
    await expect(page.locator(`#js-list-${listId}`).getByText(title, { exact: true })).toBeVisible();
    boardUrl.search = '';
    await page.goto(boardUrl.href);
    await expect(columns).toHaveCount(board.listIds.length + 1);
    await expect(page.locator(`#js-list-${listId}`).getByText(title, { exact: true })).toBeVisible();
    await expect(page.locator(`#swimlane-${laneId}`)).toHaveCount(0);
    await page.locator(`#js-list-${listId}`).getByText(title, { exact: true }).click();
    await expect(page.locator('.js-card-details')).toBeVisible();
    await expect(page.locator(`#swimlane-${laneId}`)).toHaveCount(0);
    await page.locator('.js-close-card-details').click();
    await expect(page.locator('.js-card-details')).toHaveCount(0);
    await expect(columns).toHaveCount(board.listIds.length + 1);
    await expect(page.locator(`#swimlane-${laneId}`)).toHaveCount(0);
    const newTitle = 'Created from Lists view';
    const column = page.locator(`#js-list-${listId}`);
    await column.locator('.js-add-card.list-header-plus-top').click();
    const composer = column.locator('form.js-card-composer');
    await composer.locator('.js-card-title').fill(newTitle);
    await composer.locator('button[type="submit"]').click();
    await expect.poll(() => db.findOne('cards', { boardId, title: newTitle }))
      .toMatchObject({ listId, swimlaneId: laneId });
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator('.js-pop-over .js-open-swimlanes-view').click();
    await expect(firstLane.getByText('Alpha Card', { exact: true })).toBeVisible();
    await expect(secondLane.getByText(sharedTitle, { exact: true })).toBeVisible();
    await expect(firstLane.getByText(sharedTitle, { exact: true })).toHaveCount(0);
    await expect(secondLane.getByText('Alpha Card', { exact: true })).toHaveCount(0);
  } finally {
    db.deleteMany('customFields', { _id: { $in: [numberId, dateId] } });
    db.deleteOne('cards', { _id: sharedCardId });
    db.deleteMany('cards', { boardId, listId });
    db.deleteOne('lists', { _id: listId });
    db.deleteOne('swimlanes', { _id: laneId });
  }
});

test('Lists view can be the board default and respects visibility settings', async ({ boardPage: page, board, user }) => {
  db.updateOne('users', { _id: user.id }, { $unset: { 'profile.boardViews': '', 'profile.boardView': '' } });
  const boardUrl = `/b/${board.boardId}/${board.slug}`;
  const settingsUrl = `/api/boards/${board.boardId}/boardViewSettings`;
  const auth = { Authorization: `Bearer ${user.token}` };
  const save = async data => {
    const current = await page.request.get(settingsUrl, { headers: auth });
    expect(current.status()).toBe(200);
    return page.request.put(settingsUrl, { headers: { ...auth, 'If-Match': current.headers().etag }, data });
  };
  const header = page.locator('.js-swimlane-header').first();
  const saved = await save({ defaultPrivateBoardView: 'board-view-lists' });
  expect(saved.status()).toBe(200);
  await page.goto(boardUrl);
  await expect(page.locator('.js-list:not(.js-list-composer)').first()).toBeVisible();
  await expect(header).toBeHidden();

  const hidden = { boardViewSettings: { 'board-view-lists': { showOnPrivate: false } } };
  expect((await save(hidden)).status()).toBe(400);
  const updated = await save({ ...hidden, defaultPrivateBoardView: 'board-view-swimlanes' });
  expect(updated.status()).toBe(200);
  await page.goto(boardUrl + '?view=lists');
  await expect(header).toBeVisible();
  await page.locator('.js-toggle-board-view').first().click();
  await expect(page.locator('.js-pop-over .js-open-swimlanes-view')).toBeVisible();
  await expect(page.locator('.js-pop-over .js-open-lists-view')).toHaveCount(0);
});

test('Lists and Swimlanes use the same order when list positions tie', async ({ boardPage: page, board }) => {
  const title = 'Tie position list';
  const id = 'a' + db.uid('tie-list');
  const current = db.findOne('lists', { _id: board.listIds[0] });
  try {
    db.insertOne('lists', { ...current, _id: id, title });
    const expected = [id, current._id].sort();
    const columns = page.locator('.list-group.js-lists .js-list:not(.js-list-composer)');
    for (const [view, other] of [['lists', 'swimlanes'], ['swimlanes', 'lists']]) {
      await page.goto(`/b/${board.boardId}/${board.slug}?view=${other}`);
      await page.locator('.js-toggle-board-view').first().click();
      await page.locator(`.js-pop-over .js-open-${view}-view`).click();
      await expect(page).toHaveURL(new RegExp(`view=${view}$`));
      await expect.poll(() => columns.evaluateAll((nodes, ids) => nodes.map(node => node.dataset.list)
        .filter(listId => ids.includes(listId)), expected)).toEqual(expected);
    }
  } finally {
    db.deleteOne('lists', { _id: id });
  }
});

test('report selection persists per board and opens from a bare board link', async ({ boardPage: page, board, user }) => {
  const url = `/b/${board.boardId}/${board.slug}`;
  for (const [view, title] of [
    ['distribution', 'Distribution'], ['time-in-list', 'Time in List'],
    ['burnup', 'Burnup'], ['burndown', 'Burndown'], ['dashboard', 'Dashboard'],
    ['throughput-histogram', 'Throughput Histogram'],
    ['lead-time', 'Lead Time'], ['cycle-time', 'Cycle Time'],
    ['control-chart', 'Control'], ['flow-efficiency', 'Flow Efficiency'],
    ['wip-run', 'WIP Run'], ['cumulative-flow', 'Cumulative Flow'],
    ['aging-wip', 'Aging WIP'], ['process-behavior', 'Process Behavior (XmR)'],
  ]) {
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator(`.js-pop-over .js-open-${view}-view`).click();
    await expect(page.locator('.weekly-flow-view h2')).toHaveText(title);
    await expect.poll(() => db.findOne('users', { _id: user.id }).profile.boardViews?.[board.boardId])
      .toBe('board-view-' + view);
    await page.goto(url);
    await expect(page.locator('.weekly-flow-view h2')).toHaveText(title);
  }
});

test('Distribution groups open and completed cards by label', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const labelId = db.uid('distribution-label');
  const label = { _id: labelId, name: 'Planning', color: 'green' };
  db.updateOne('boards', { _id: boardId }, { $set: { labels: [label, { _id: 'audit-label', name: 'Audit', color: 'blue' }] } });
  db.updateOne('cards', { boardId, title: 'Alpha Card' }, { $set: { labelIds: [labelId] } });
  db.updateOne('cards', { boardId, title: 'Beta Card' }, {
    $set: { labelIds: [labelId], endAt: new Date('2026-03-01T12:00:00Z') },
  });
  db.updateOne('cards', { boardId, title: 'Alpha Card' }, { $set: { labelIds: [labelId, '', 'audit-label'] } });
  const beta = db.findOne('cards', { boardId, title: 'Beta Card' });
  db.insertOne('cards', {
    _id: db.uid('distribution-archived'), boardId, listId: beta.listId, swimlaneId: beta.swimlaneId,
    title: 'Archived without end date', labelIds: [labelId], archived: true,
    archivedAt: new Date('2026-03-02T12:00:00Z'), sort: 30,
  });
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-distribution-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Distribution');
  const planning = report.locator('tbody tr').filter({ hasText: 'Planning' });
  await expect(planning.locator('td').nth(1)).toHaveText('1');
  await expect(planning.locator('td').nth(2)).toHaveText('2');
  const unlabeled = report.locator('tbody tr').filter({ has: page.getByText('-', { exact: true }) });
  await expect(unlabeled.locator('td').nth(1)).toHaveText('2');
  await expect.poll(async () => Number(await planning.locator('td').nth(3).textContent())).toBe(25);
  await expect(report.locator('tbody tr td:first-child')).toHaveText(['-', 'Audit', 'Planning']);
  await report.locator('.js-export-chart').click();
  for (const [label, extension, mediaType, signature] of [
    ['Excel', 'xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'PK'],
    ['PDF', 'pdf', 'application/pdf', '%PDF'],
  ]) {
    const link = page.locator('.js-pop-over').getByRole('link', { name: label, exact: true });
    const href = await link.getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/distribution/export' + label);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect(response.headers()['content-type']).toContain(mediaType);
    expect(response.headers()['content-disposition']).toMatch(/^attachment; filename="[^"]*distribution/);
    expect(response.headers()['content-disposition'].endsWith('.' + extension + '"')).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});

test('Weekly flow reports count created and resolved cards and export the results', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const monday = new Date();
  monday.setUTCHours(0, 0, 0, 0);
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7 - 7);
  const previous = new Date(monday);
  previous.setUTCDate(previous.getUTCDate() - 7);
  db.updateOne('cards', { boardId, title: 'Alpha Card' }, {
    $set: { createdAt: new Date(previous.getTime() + 12 * 60 * 60 * 1000),
      endAt: new Date(monday.getTime() + 12 * 60 * 60 * 1000), dueAt: monday },
  });
  db.updateOne('cards', { boardId, title: 'Beta Card' }, {
    $set: { createdAt: previous, endAt: monday },
  });
  await page.reload();
  for (const [slug, chart, title, ...values] of [
    ['created-resolved', 'createdResolved', 'Created vs. Resolved', 0, 2, 0],
    ['due-date-performance', 'dueDatePerformance', 'Due Date Performance', 0, 1, 1, 0.5],
    ['average-age', 'averageAge', 'Average Age', 1, 6.5],
    ['throughput-run', 'throughputRun', 'Throughput Run Chart', 2, 0],
    ['net-flow', 'netFlow', 'Net Flow', 0, 2, 2],
  ]) {
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator('.js-pop-over .js-open-' + slug + '-view').click();
    const report = page.locator('.weekly-flow-view');
    await expect(report.locator('h2')).toHaveText(title);
    const date = (slug === 'average-age' ? previous : monday).toISOString().slice(0, 10);
    const cells = report.locator('tbody tr').filter({ hasText: date }).locator('td');
    await expect(cells.first()).toHaveText(date);
    await expect.poll(async () => (await cells.allTextContents()).slice(1).map(Number)).toEqual(values);
    await report.locator('.js-export-chart').click();
    for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
      const link = page.locator('.js-pop-over').getByRole('link', { name: format, exact: true });
      const href = await link.getAttribute('href');
      expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/' + chart + '/export' + format);
      const response = await page.request.get(href);
      expect(response.ok()).toBe(true);
      expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
    }
    await page.keyboard.press('Escape');
  }
});

test('Epic Progress counts completed and open subtasks and exports the results', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const parent = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const child = db.findOne('cards', { boardId, title: 'Beta Card' });
  db.updateOne('cards', { _id: child._id }, {
    $set: { parentId: parent._id, endAt: new Date('2026-03-01T12:00:00Z') },
  });
  db.insertOne('cards', {
    _id: db.uid('open-subtask'), boardId, listId: child.listId, swimlaneId: child.swimlaneId,
    title: 'Open subtask', parentId: parent._id, archived: false, sort: 30,
  });
  const otherParentId = '0' + db.uid('tied-epic');
  db.insertOne('cards', {
    _id: otherParentId, boardId, listId: child.listId, swimlaneId: child.swimlaneId,
    title: 'Zulu epic', archived: false, sort: 31,
  });
  for (const [title, endAt] of [['Finished epic child', new Date('2026-03-01T12:00:00Z')], ['Open epic child', null]]) {
    db.insertOne('cards', {
      _id: db.uid('tied-epic-child'), boardId, listId: child.listId, swimlaneId: child.swimlaneId,
      title, endAt, parentId: otherParentId, archived: false, sort: 32,
    });
  }
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-epic-progress-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Epic Progress');
  const cells = report.locator('tbody tr').filter({ hasText: 'Alpha Card' }).locator('td');
  await expect(cells.first()).toHaveText('Alpha Card');
  await expect.poll(async () => (await cells.allTextContents()).slice(1).map(Number)).toEqual([2, 1, 1, 50]);
  await expect(report.locator('tbody tr td:first-child')).toHaveText(['Alpha Card', 'Zulu epic']);
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const link = page.locator('.js-pop-over').getByRole('link', { name: format, exact: true });
    const href = await link.getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/epicProgress/export' + format);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});

test('Activity Heatmap groups recent events by UTC weekday and hour and exports them', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const monday = new Date();
  monday.setUTCHours(3, 0, 0, 0);
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7 - 7);
  const oldMonday = new Date(monday);
  oldMonday.setUTCDate(oldMonday.getUTCDate() - 371);
  for (const createdAt of [monday, monday, oldMonday]) {
    db.insertOne('activities', {
      _id: db.uid('heatmap-event'), boardId, createdAt, activityType: 'createCard',
    });
  }
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-activity-heatmap-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Activity Heatmap');
  await expect(report.locator('tbody tr')).toHaveCount(7);
  await expect(report.locator('thead th').nth(4)).toHaveText('03');
  const mondayCells = report.locator('tbody tr').filter({ hasText: 'Monday' }).locator('td');
  await expect(mondayCells).toHaveCount(25);
  await expect(mondayCells.nth(4)).toHaveText('2');
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const link = page.locator('.js-pop-over').getByRole('link', { name: format, exact: true });
    const href = await link.getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/activityHeatmap/export' + format);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});

test('Dependency Map shows open chains and completed targets and exports them', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const alpha = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const beta = db.findOne('cards', { boardId, title: 'Beta Card' });
  const middleId = db.uid('dependency-middle');
  db.insertOne('cards', {
    _id: middleId, boardId, listId: beta.listId, swimlaneId: beta.swimlaneId,
    title: 'Middle dependency', archived: false, sort: 30,
  });
  db.updateOne('cards', { _id: alpha._id }, {
    $set: { endAt: new Date('2026-03-01T12:00:00Z') },
  });
  for (const [source, target] of [[beta._id, middleId], [middleId, alpha._id]]) {
    const response = await page.request.post('/api/boards/' + boardId + '/cards/' + source + '/dependencies', {
      headers: { Authorization: 'Bearer '+user.token },
      data: { cardId: target, type: 'blocks' },
    });
    expect(response.ok(), await response.text()).toBe(true);
  }
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-dependency-map-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Dependency Map');
  const rows = report.locator('tbody tr');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0).locator('td')).toHaveText(['Beta Card', 'blocks', 'Middle dependency', 'Open', '1']);
  await expect(rows.nth(1).locator('td')).toHaveText(['Middle dependency', 'blocks', 'Alpha Card', 'Done', '0']);
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const link = page.locator('.js-pop-over').getByRole('link', { name: format, exact: true });
    const href = await link.getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/dependencyMap/export' + format);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});

test('Release Burndown counts release cards once and exports the forecast', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const release = db.uid('burndown-release');
  const empty = db.uid('empty-release');
  const now = new Date();
  db.insertOne('scrumReleases', { _id: release, boardId, name: 'Next release', state: 'planned' });
  db.insertOne('scrumReleases', { _id: empty, boardId, name: 'Empty release', state: 'planned' });
  db.updateOne('cards', { boardId, title: 'Alpha Card' }, {
    $set: { endAt: now, scrum: { releaseId: release, releaseIds: [release] } },
  });
  db.updateOne('cards', { boardId, title: 'Beta Card' }, {
    $set: { scrum: { releaseIds: [release] } },
  });
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-release-burndown-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Release Burndown');
  const rows = report.locator('tbody tr');
  const finish = new Date(now.getTime() + 28 * 86400000).toISOString().slice(0, 10);
  await expect(rows.nth(0).locator('td')).toHaveText(['Empty release', '0', '0', '0', '']);
  await expect(rows.nth(1).locator('td')).toHaveText(['Next release', '2', '1', '1', finish]);
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const link = page.locator('.js-pop-over').getByRole('link', { name: format, exact: true });
    const href = await link.getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/releaseBurndown/export' + format);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});

test('Time in List uses recorded moves to calculate dwell percentiles and exports them', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const alpha = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const beta = db.findOne('cards', { boardId, title: 'Beta Card' });
  const origin = board.listIds[0];
  const destination = board.listIds[1];
  db.updateOne('lists', { _id: origin }, { $set: { title: 'Report origin' } });
  db.updateOne('lists', { _id: destination }, { $set: { title: 'Report destination' } });
  db.updateOne('cards', { _id: alpha._id }, {
    $set: { listId: destination, createdAt: new Date('2026-03-01T00:00:00Z'), endAt: new Date('2026-03-07T00:00:00Z') },
  });
  db.updateOne('cards', { _id: beta._id }, {
    $set: { listId: origin, createdAt: new Date('2026-03-01T00:00:00Z'), endAt: new Date('2026-03-05T00:00:00Z') },
  });
  db.insertOne('changeHistory', {
    _id: db.uid('report-list-move'), boardId, userId: user.id, cardId: alpha._id,
    entityType: 'card', entityId: alpha._id, group: 'position', changeType: 'moved',
    createdAt: new Date('2026-03-03T00:00:00Z'),
    previousContent: { listId: origin }, newContent: { listId: destination },
  });
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-time-in-list-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Time in List');
  for (const [label, expected] of [['Report origin', [2, 3, 3.7]], ['Report destination', [1, 4, 4]]]) {
    const cells = report.locator('tbody tr').filter({ hasText: label }).locator('td');
    await expect(cells.first()).toHaveText(label);
    await expect.poll(async () => (await cells.allTextContents()).slice(1).map(Number)).toEqual(expected);
  }
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const link = page.locator('.js-pop-over').getByRole('link', { name: format, exact: true });
    const href = await link.getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/timeInList/export' + format);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});

test('Workload counts open cards by person and list and exports the results', async ({ boardPage: page, board, user, user2 }) => {
  const { boardId } = board;
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.fullname': 'Workload Reporter' } });
  db.updateOne('lists', { _id: board.listIds[0] }, { $set: { title: 'Workload first' } });
  db.updateOne('lists', { _id: board.listIds[1] }, { $set: { title: 'Workload second' } });
  db.updateOne('cards', { boardId, title: 'Alpha Card' }, {
    $set: { listId: board.listIds[0], assignees: [user.id], members: [db.uid('ignored-member')] },
  });
  db.updateOne('cards', { boardId, title: 'Beta Card' }, {
    $set: { listId: board.listIds[1], assignees: [], members: [user.id] },
  });
  db.insertOne('cards', {
    _id: db.uid('workload-completed'), boardId, listId: board.listIds[0], swimlaneId: board.swimlaneId,
    title: 'Completed workload card', assignees: [user.id], endAt: new Date(), archived: false, sort: 30,
  });
  db.updateOne('users', { _id: user2.id }, { $set: { 'profile.fullname': 'Another Reporter' } });
  for (const listId of board.listIds.slice(0, 2)) {
    db.insertOne('cards', {
      _id: db.uid('tied-workload'), boardId, listId, swimlaneId: board.swimlaneId,
      title: 'Tied workload card', assignees: [user2.id], archived: false, sort: 31,
    });
  }
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-workload-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Workload');
  const headers = await report.locator('thead th').allTextContents();
  expect(headers.slice(0, 4)).toEqual(['Person', 'Open', 'Workload first', 'Workload second']);
  const cells = report.locator('tbody tr').filter({ hasText: 'Workload Reporter' }).locator('td');
  await expect(cells.first()).toHaveText('Workload Reporter');
  await expect.poll(async () => (await cells.allTextContents()).slice(1, 4).map(Number)).toEqual([2, 1, 1]);
  await expect(report.locator('tbody tr td:first-child').filter({ hasText: /Reporter$/ })).toHaveText(['Another Reporter', 'Workload Reporter']);
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const link = page.locator('.js-pop-over').getByRole('link', { name: format, exact: true });
    const href = await link.getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/workload/export' + format);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});

test('Workload Excel anonymizes known and unresolved people when enabled', { tag: '@site-wide' }, async ({ request, board, user }) => {
  const { unzipSync, strFromU8 } = require('fflate');
  const settings = db.findOne('settings', {});
  const original = settings.anonymizeExportUsers;
  const fullName = 'Workload Export Identity';
  const unresolved = db.uid('unresolved-person');
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.fullname': fullName, 'profile.language': 'fi' } });
  db.updateOne('cards', { boardId: board.boardId, title: 'Alpha Card' }, {
    $set: { assignees: [user.id, unresolved] },
  });
  const url = '/api/boards/' + board.boardId + '/charts/workload/exportExcel?authToken=' + encodeURIComponent(user.token);
  async function workbook(anonymize) {
    db.updateOne('settings', { _id: settings._id }, { $set: { anonymizeExportUsers: anonymize } });
    const response = await request.get(url);
    expect(response.status()).toBe(200);
    const entries = unzipSync(new Uint8Array(await response.body()));
    expect(strFromU8(entries['xl/workbook.xml'])).toContain('name="Työkuorma"');
    return Object.entries(entries).filter(([name]) => name.endsWith('.xml'))
      .map(([, bytes]) => strFromU8(bytes)).join('\n');
  }
  try {
    const plain = await workbook(false);
    expect(plain).toContain(fullName);
    expect(plain).toContain(unresolved);
    const privateWorkbook = await workbook(true);
    expect(privateWorkbook).not.toContain(fullName);
    expect(privateWorkbook).not.toContain(unresolved);
    expect(new Set(privateWorkbook.match(/käyttäjä\d+/g)).size).toBe(2);
  } finally {
    db.updateOne('settings', { _id: settings._id }, original === undefined
      ? { $unset: { anonymizeExportUsers: '' } }
      : { $set: { anonymizeExportUsers: original } });
  }
});

test('Burnup and Burndown exports carry earlier completions into the first report day', async ({ boardPage: page, request, board, user }) => {
  const { unzipSync, strFromU8 } = require('fflate');
  const { boardId } = board;
  const first = new Date();
  first.setUTCHours(0, 0, 0, 0);
  first.setUTCDate(first.getUTCDate() - 3);
  const earlier = new Date(first.getTime() - 86400000);
  db.updateOne('cards', { boardId, title: 'Alpha Card' }, {
    $set: { createdAt: first, endAt: earlier },
  });
  db.updateOne('cards', { boardId, title: 'Beta Card' }, { $set: { createdAt: first } });
  for (const [chart, firstNumber, secondNumber] of [['burnup', 2, 1], ['burndown', 1, 2]]) {
    await page.goto(`/b/${boardId}/${board.slug}?view=${chart}`);
    const report = page.locator('.weekly-flow-view');
    await expect(report.locator('h2')).toHaveText(chart === 'burnup' ? 'Burnup' : 'Burndown');
    const date = first.toISOString().slice(0, 10);
    const cells = report.locator('tbody tr').filter({ hasText: date }).locator('td');
    await expect(cells.first()).toHaveText(date);
    await expect.poll(async () => (await cells.allTextContents()).slice(1).map(Number)).toEqual([firstNumber, secondNumber]);
    const response = await request.get('/api/boards/' + boardId + '/charts/' + chart + '/exportExcel', {
      headers: { Authorization: 'Bearer ' + user.token },
    });
    expect(response.status()).toBe(200);
    const files = unzipSync(new Uint8Array(await response.body()));
    const sheet = strFromU8(files['xl/worksheets/sheet1.xml']);
    const firstData = [...sheet.matchAll(/<row\b[^>]*>(.*?)<\/row>/gs)]
      .map(([, row]) => row).find(row => row.includes(date));
    expect(firstData).toBeDefined();
    const workbookCells = [...firstData.matchAll(/<c\b[^>]*>(.*?)<\/c>/gs)];
    const values = workbookCells.slice(1).map(([, cell]) => Number(cell.match(/<(v|t)\b[^>]*>([^<]+)<\/\1>/)?.[2]));
    expect(values, firstData).toEqual([firstNumber, secondNumber]);
  }
});

test('Disabling exports hides the board report download menu and refuses direct downloads', { tag: '@site-wide' }, async ({ boardPage: page, board, user }) => {
  const settings = db.findOne('settings', {});
  try {
    db.updateOne('settings', { _id: settings._id }, { $set: { disableAllExport: true } });
    for (const [view, title, chart] of [['burnup', 'Burnup', 'burnup'], ['time-in-list', 'Time in List', 'timeInList']]) {
      await page.goto(`/b/${board.boardId}/${board.slug}?view=${view}`);
      const report = page.locator('.weekly-flow-view');
      await expect(report.locator('h2')).toHaveText(title);
      await expect(report.locator('.js-export-chart')).toHaveCount(0);
      for (const format of ['PDF', 'Excel']) {
        const response = await page.request.get(`/api/boards/${board.boardId}/charts/${chart}/export${format}`, {
          headers: { Authorization: 'Bearer ' + user.token },
        });
        expect(response.status()).toBe(403);
      }
    }
  } finally {
    db.updateOne('settings', { _id: settings._id }, settings.disableAllExport === undefined
      ? { $unset: { disableAllExport: '' } }
      : { $set: { disableAllExport: settings.disableAllExport } });
  }
});

test('Time Excel report uses the signed-in reader language', async ({ request, board, user }) => {
  const { unzipSync, strFromU8 } = require('fflate');
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': 'fi' } });
  const response = await request.get(`/api/boards/${board.boardId}/charts/time/exportExcel`, {
    headers: { Authorization: 'Bearer ' + user.token },
  });
  expect(response.status()).toBe(200);
  const files = unzipSync(new Uint8Array(await response.body()));
  const sheet = strFromU8(files['xl/worksheets/sheet1.xml']);
  expect(sheet).toMatch(/(?:>| - )Aika</);
  expect(strFromU8(files['xl/workbook.xml'])).toContain('name="Aika"');
});

test('Dashboard summarizes cards by assignee, label, and list and exports the counts', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const label = { _id: db.uid('dashboard-label'), name: 'Dashboard project', color: 'green' };
  const audit = { _id: db.uid('dashboard-audit-label'), name: 'Dashboard audit', color: 'blue' };
  db.updateOne('boards', { _id: boardId }, { $set: { labels: [label, audit] } });
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.fullname': 'Dashboard owner' } });
  db.updateOne('lists', { _id: board.listIds[0] }, { $set: { title: 'Dashboard inbox' } });
  db.updateOne('cards', { boardId, title: 'Alpha Card' }, {
    $set: { listId: board.listIds[0], assignees: [user.id], labelIds: [label._id, audit._id] },
  });
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-dashboard-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Dashboard');
  for (const name of ['Assignees', 'Labels', 'Lists', 'Dashboard owner', 'Dashboard project', 'Dashboard inbox']) {
    await expect(report.getByRole('cell', { name, exact: true })).toBeVisible();
  }
  for (const name of ['Dashboard owner', 'Dashboard project']) {
    const row = report.locator('tbody tr').filter({ hasText: name });
    await expect(row.locator('td').last()).toHaveText('1 (33.3%)');
  }
  await expect(report.locator('tbody td:first-child').filter({ hasText: /^Dashboard (audit|project)$/ }))
    .toHaveText(['Dashboard audit', 'Dashboard project']);
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const href = await page.locator('.js-pop-over').getByRole('link', { name: format, exact: true }).getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/dashboard/export' + format);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});

test('Dashboard export anonymizes unresolved assignees without changing the board view', { tag: '@site-wide' }, async ({ boardPage: page, board, user }) => {
  const { unzipSync, strFromU8 } = require('fflate');
  const settings = db.findOne('settings', {});
  const original = settings.anonymizeExportUsers;
  const fullName = 'Dashboard Export Identity';
  const unresolved = db.uid('dashboard-unresolved-person');
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.fullname': fullName } });
  db.updateOne('cards', { boardId: board.boardId, title: 'Alpha Card' }, {
    $set: { assignees: [user.id, unresolved] },
  });
  try {
    db.updateOne('settings', { _id: settings._id }, { $set: { anonymizeExportUsers: true } });
    await page.goto(`/b/${board.boardId}/${board.slug}?view=dashboard`);
    const report = page.locator('.weekly-flow-view');
    await expect(report.getByRole('cell', { name: fullName, exact: true })).toBeVisible();
    await expect(report.getByRole('cell', { name: unresolved, exact: true })).toBeVisible();
    const response = await page.request.get(`/api/boards/${board.boardId}/charts/dashboard/exportExcel`, {
      headers: { Authorization: 'Bearer ' + user.token },
    });
    expect(response.status()).toBe(200);
    const files = unzipSync(new Uint8Array(await response.body()));
    const workbook = strFromU8(files['xl/worksheets/sheet1.xml']);
    expect(workbook).not.toContain(fullName);
    expect(workbook).not.toContain(unresolved);
    expect(new Set(workbook.match(/\buser\d+\b/g)).size).toBe(2);
  } finally {
    db.updateOne('settings', { _id: settings._id }, original === undefined
      ? { $unset: { anonymizeExportUsers: '' } }
      : { $set: { anonymizeExportUsers: original } });
  }
});

test('Throughput Histogram puts Sunday and Monday completions in separate weeks', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  db.updateOne('cards', { boardId, title: 'Alpha Card' }, {
    $set: { endAt: new Date('2026-03-01T23:59:59Z') },
  });
  db.updateOne('cards', { boardId, title: 'Beta Card' }, {
    $set: { endAt: new Date('2026-03-02T00:00:00Z') },
  });
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-throughput-histogram-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Throughput Histogram');
  await expect(report.locator('tbody td')).toHaveText(['2026-02-23', '1', '2026-03-02', '1']);
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const href = await page.locator('.js-pop-over').getByRole('link', { name: format, exact: true }).getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/throughputHistogram/export' + format);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});

test('Lead Time and Cycle Time use their respective start dates and export the durations', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  db.updateOne('cards', { boardId, title: 'Alpha Card' }, {
    $set: {
      createdAt: new Date('2026-03-01T00:00:00Z'),
      startAt: new Date('2026-03-03T00:00:00Z'),
      endAt: new Date('2026-03-04T12:00:00Z'),
    },
  });
  await page.reload();
  for (const [view, title, chart, days] of [
    ['lead-time', 'Lead Time', 'leadTime', 3.5], ['cycle-time', 'Cycle Time', 'cycleTime', 1.5],
  ]) {
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator(`.js-pop-over .js-open-${view}-view`).click();
    const report = page.locator('.weekly-flow-view');
    await expect(report.locator('h2')).toHaveText(title);
    const cells = report.locator('tbody tr').filter({ hasText: 'Alpha Card' }).locator('td');
    await expect(cells).toHaveText(['Alpha Card', '2026-03-04T12:00:00.000Z', '3.5', '1.5']);
    await expect(report.locator('.weekly-flow-bars li').filter({ hasText: 'Alpha Card' }).locator('meter'))
      .toHaveAttribute('value', String(days));
    await report.locator('.js-export-chart').click();
    for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
      const href = await page.locator('.js-pop-over').getByRole('link', { name: format, exact: true }).getAttribute('href');
      expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/' + chart + '/export' + format);
      const response = await page.request.get(href);
      expect(response.ok()).toBe(true);
      expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
    }
    await page.keyboard.press('Escape');
  }
});

test('Control Chart reports the rolling mean and population deviation', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const startAt = new Date('2026-03-01T00:00:00Z');
  for (const [title, day] of [['Alpha Card', 2], ['Beta Card', 4]]) {
    db.updateOne('cards', { boardId, title }, {
      $set: { startAt, endAt: new Date(Date.UTC(2026, 2, day)) },
    });
  }
  for (const day of [5, 6, 7, 8]) {
    db.insertOne('cards', {
      _id: db.uid('control-window'), boardId, listId: board.listIds[0], swimlaneId: board.swimlaneId,
      title: 'Control sample ' + day, startAt, endAt: new Date(Date.UTC(2026, 2, day)), archived: false,
    });
  }
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-control-chart-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Control');
  await expect(report.locator('tbody tr').filter({ hasText: 'Beta Card' }).locator('td'))
    .toHaveText(['Beta Card', '2026-03-04T00:00:00.000Z', '3', '2', '1']);
  await expect(report.locator('tbody tr')).toHaveCount(6);
  await expect(report.locator('tbody tr').filter({ hasText: 'Control sample 8' }).locator('td'))
    .toHaveText(['Control sample 8', '2026-03-08T00:00:00.000Z', '7', '5', '1.41']);
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const href = await page.locator('.js-pop-over').getByRole('link', { name: format, exact: true }).getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/controlChart/export' + format);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});

test('Flow Efficiency compares logged and elapsed hours and caps the percentage', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  for (const [title, spentTime] of [['Alpha Card', 6], ['Beta Card', 12345.67]]) {
    db.updateOne('cards', { boardId, title }, { $set: {
      startAt: new Date('2026-03-01T00:00:00Z'),
      endAt: new Date('2026-03-02T00:00:00Z'),
      spentTime,
    } });
  }
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-flow-efficiency-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Flow Efficiency');
  for (const [name, values] of [['Alpha Card', ['25', '6', '24']], ['Beta Card', ['100', '12345.67', '12345.67']]]) {
    await expect(report.locator('tbody tr').filter({ hasText: name }).locator('td')).toHaveText([name, ...values]);
  }
  await expect(report.locator('.weekly-flow-bars li').filter({ hasText: 'Alpha Card' })).toContainText('25%');
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const href = await page.locator('.js-pop-over').getByRole('link', { name: format, exact: true }).getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/flowEfficiency/export' + format);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    const body = await response.body();
    expect(body.subarray(0, signature.length).toString()).toBe(signature);
    if (format === 'Excel') {
      const { unzipSync, strFromU8 } = require('fflate');
      const files = unzipSync(new Uint8Array(body));
      const sheet = strFromU8(files['xl/worksheets/sheet1.xml']);
      const row = [...sheet.matchAll(/<row\b[^>]*>(.*?)<\/row>/gs)]
        .map(([, cells]) => cells).find(cells => cells.includes('Beta Card'));
      expect(row).toBeDefined();
      const values = [...row.matchAll(/<v>([^<]+)<\/v>/g)].map(([, value]) => Number(value));
      expect(values, row).toEqual([100, 12345.67, 12345.67]);
    }
  }
});

test('WIP Run replays moves, archives and restores in both flow reports', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const first = new Date();
  first.setUTCHours(0, 0, 0, 0);
  first.setUTCDate(first.getUTCDate() - 5);
  const eventDate = day => new Date(first.getTime() + day * 86400000);
  const middle = db.uid('wip-middle');
  for (const id of board.listIds.slice(2)) db.updateOne('lists', { _id: id }, { $set: { archived: true } });
  db.updateOne('lists', { _id: board.listIds[0] }, { $set: { sort: 0 } });
  db.updateOne('lists', { _id: board.listIds[1] }, { $set: { sort: 2 } });
  db.insertOne('lists', { _id: middle, boardId, swimlaneId: card.swimlaneId, title: 'WIP Middle',
    sort: 1, archived: false, wipLimit: { enabled: true, value: 3 } });
  db.updateOne('cards', { _id: card._id }, { $set: { createdAt: first, listId: middle } });
  for (const [day, activityType, listId] of [
    [0, 'createCard', board.listIds[0]], [1, 'moveCard', middle],
    [2, 'archivedCard', middle], [3, 'restoredCard', middle],
  ]) {
    db.insertOne('activities', {
      _id: db.uid('wip-event'), boardId, cardId: card._id, listId, activityType, createdAt: eventDate(day),
    });
  }
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-wip-run-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('WIP Run');
  for (const [day, count] of [[0, 0], [1, 1], [2, 0], [3, 1]]) {
    const date = eventDate(day).toISOString().slice(0, 10);
    await expect(report.locator('tbody tr').filter({ hasText: date }).locator('td')).toHaveText([date, String(count), '3']);
  }
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const href = await page.locator('.js-pop-over').getByRole('link', { name: format, exact: true }).getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/wipRun/export' + format);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
  await page.keyboard.press('Escape');
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-cumulative-flow-view').click();
  await expect(report.locator('h2')).toHaveText('Cumulative Flow');
  await expect(report.locator('thead th').nth(2)).toHaveText('WIP Middle');
  for (const [day, counts] of [[0, ['1', '0', '0']], [1, ['1', '1', '0']], [2, ['0', '0', '0']], [3, ['1', '1', '0']]]) {
    const date = eventDate(day).toISOString().slice(0, 10);
    await expect(report.locator('tbody tr').filter({ hasText: date }).locator('td')).toHaveText([date, ...counts]);
  }
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const href = await page.locator('.js-pop-over').getByRole('link', { name: format, exact: true }).getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/cumulativeFlow/export' + format);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});

test('Aging WIP keeps missing ages unknown and flags stays above the historical threshold', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const [listId, otherListId] = board.listIds;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const now = Date.now();
  const day = offset => new Date(now - offset * 86400000);
  db.updateOne('cards', { _id: card._id }, { $set: { listId, createdAt: day(10) } });
  db.updateOne('cards', { boardId, title: 'Beta Card' }, { $set: { listId, createdAt: day(10) } });
  db.updateOne('lists', { _id: listId }, { $set: { title: 'Aging stage' } });
  function event(cardId, activityType, listId, createdAt, oldListId) {
    db.insertOne('activities', { _id: db.uid('aging-event'), boardId, cardId, activityType, listId, createdAt, oldListId });
  }
  for (let i = 1; i <= 5; i++) {
    const historical = db.uid('aging-historical');
    event(historical, 'createCard', listId, day(30));
    event(historical, 'moveCard', otherListId, day(30 - i), listId);
  }
  event(card._id, 'createCard', listId, day(10));
  event(card._id, 'moveCard', listId, day(1), listId);
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-aging-wip-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Aging WIP');
  await expect(report.locator('tbody tr').filter({ hasText: 'Alpha Card' }).locator('td'))
    .toHaveText(['Alpha Card', 'Aging stage', '10', '5', '5', 'Outside limit']);
  await expect(report.locator('tbody tr').filter({ hasText: 'Beta Card' }).locator('td'))
    .toHaveText(['Beta Card', 'Aging stage', 'Unknown', '5', '5', '']);
  db.insertOne('changeHistory', {
    _id: db.uid('aging-position'), boardId, entityType: 'card', entityId: card._id,
    group: 'position', changeType: 'moved', createdAt: day(2),
    previousContent: { listId }, newContent: { listId: otherListId },
  });
  db.insertOne('changeHistory', {
    _id: db.uid('aging-position'), boardId, entityType: 'card', entityId: card._id,
    group: 'position', changeType: 'moved', createdAt: day(1),
    previousContent: { listId: otherListId }, newContent: { listId },
  });
  await page.reload();
  await expect(report.locator('tbody tr').filter({ hasText: 'Alpha Card' }).locator('td'))
    .toHaveText(['Alpha Card', 'Aging stage', '1', '8', '6', '']);
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const href = await page.locator('.js-pop-over').getByRole('link', { name: format, exact: true }).getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/agingWip/export' + format);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});

test('Process Behavior calculates moving ranges and control limits', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  for (const [title, day] of [['Alpha Card', 2], ['Beta Card', 4]]) {
    db.updateOne('cards', { boardId, title }, { $set: {
      startAt: new Date('2026-03-01T00:00:00Z'), endAt: new Date(Date.UTC(2026, 2, day)),
    } });
  }
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-process-behavior-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Process Behavior (XmR)');
  await expect(report.locator('tbody tr').filter({ hasText: 'Alpha Card' }).locator('td').nth(6)).toHaveText('Unknown');
  await expect(report.locator('tbody tr').filter({ hasText: 'Beta Card' }).locator('td'))
    .toHaveText(['Beta Card', '2026-03-04T00:00:00.000Z', '3', '2', '-3.32', '7.32', '2', '2', '6.53', '']);
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const href = await page.locator('.js-pop-over').getByRole('link', { name: format, exact: true }).getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/processBehavior/export' + format);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});

test('Size vs Cycle Time reads Planning Poker and selected numerical estimates', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const field = db.uid('size-field');
  db.insertOne('customFields', { _id: field, boardIds: [boardId], name: 'Story points', type: 'number' });
  db.updateOne('cards', { boardId, title: 'Alpha Card' }, { $set: {
    startAt: new Date('2026-03-01T00:00:00Z'), endAt: new Date('2026-03-03T00:00:00Z'),
    poker: { estimation: '3' }, customFields: [{ _id: field, value: 8 }],
  } });
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-size-cycle-time-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Work Item Size vs. Cycle Time');
  const cells = report.locator('tbody tr').filter({ hasText: 'Alpha Card' }).locator('td');
  await expect(cells).toHaveText(['Alpha Card', 'Planning Poker', '3', '2', '2026-03-03T00:00:00.000Z']);
  const picker = report.locator('.js-chart-size-field');
  await expect(picker).toHaveValue('poker');
  await picker.selectOption({ label: 'Story points' });
  await report.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(picker).toHaveValue(field);
  await expect(cells).toHaveText(['Alpha Card', 'Story points', '8', '2', '2026-03-03T00:00:00.000Z']);
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const href = await page.locator('.js-pop-over').getByRole('link', { name: format, exact: true }).getAttribute('href');
    const url = new URL(href, page.url());
    expect(url.pathname).toBe('/api/boards/' + boardId + '/charts/sizeCycleTime/export' + format);
    expect(url.searchParams.get('sizeField')).toBe(field);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});

test('Blocker Analysis displays completed and open dependency episodes', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const blocker = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const blocked = db.findOne('cards', { boardId, title: 'Beta Card' });
  const list = db.findOne('lists', { _id: blocked.listId });
  const dependencies = [{ cardId: blocker._id, type: 'is-blocked-by' }];
  const day = offset => new Date(Date.UTC(2026, 2, 1 + offset));
  for (const [offset, previous, next] of [[0, [], dependencies], [2, dependencies, []]]) {
    db.insertOne('changeHistory', {
      _id: db.uid('blocker-history'), boardId, entityType: 'card', entityId: blocked._id,
      group: 'dependencies', changeType: 'edited', createdAt: day(offset),
      previousContent: { field: 'cardDependencies', value: previous },
      newContent: { field: 'cardDependencies', value: next },
    });
  }

  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-blocker-analysis-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Blocker Analysis');
  const summary = report.locator('table').nth(0).locator('tbody tr');
  const episodes = report.locator('table').nth(1).locator('tbody tr');
  await expect(summary.locator('td')).toHaveText(['Alpha Card', '1', '0', '2', '0', 'Beta Card', list.title]);
  await expect(episodes.locator('td')).toHaveText([
    'Alpha Card', 'Beta Card', list.title, day(0).toISOString(), day(2).toISOString(), '2',
  ]);

  const start = new Date(Date.now() - 86400000);
  db.updateOne('cards', { _id: blocked._id }, { $set: { cardDependencies: dependencies } });
  db.insertOne('changeHistory', {
    _id: db.uid('blocker-history'), boardId, entityType: 'card', entityId: blocked._id,
    group: 'dependencies', changeType: 'edited', createdAt: start,
    previousContent: { field: 'cardDependencies', value: [] },
    newContent: { field: 'cardDependencies', value: dependencies },
  });
  await page.reload();
  await expect(summary.locator('td')).toHaveText(['Alpha Card', '2', '1', '3', '0', 'Beta Card', list.title]);
  await expect(episodes.last().locator('td').nth(3)).toHaveText(start.toISOString());
  const nextList = db.findOne('lists', { boardId, _id: { $ne: list._id } });
  const movedAt = new Date(start.getTime() + 43200000);
  db.updateOne('cards', { _id: blocked._id }, { $set: { listId: nextList._id } });
  db.insertOne('changeHistory', {
    _id: db.uid('blocker-position'), boardId, entityType: 'card', entityId: blocked._id,
    group: 'position', changeType: 'moved', createdAt: movedAt,
    previousContent: { boardId, listId: list._id },
    newContent: { boardId, listId: nextList._id },
  });
  await page.reload();
  await expect(summary.locator('td')).toHaveText([
    'Alpha Card', '3', '1', '3', '0', 'Beta Card', list.title + ', ' + nextList.title,
  ]);
  await expect(episodes.nth(1).locator('td')).toHaveText([
    'Alpha Card', 'Beta Card', list.title, start.toISOString(), movedAt.toISOString(), '0.5',
  ]);
  await expect(episodes.last().locator('td')).toHaveText([
    'Alpha Card', 'Beta Card', nextList.title, movedAt.toISOString(), 'Open episodes', '0.5',
  ]);

  const completedAt = new Date(start.getTime() + 64800000);
  const reopenedAt = new Date(start.getTime() + 75600000);
  const completed = { field: 'endAt', value: completedAt.getTime(), isDate: true };
  const open = { field: 'endAt', value: null };
  const recordCompletion = (createdAt, previousContent, newContent) => db.insertOne('changeHistory', {
    _id: db.uid('blocker-completion'), boardId, entityType: 'card', entityId: blocker._id,
    group: 'dates', changeType: 'edited', createdAt, previousContent, newContent,
  });

  db.updateOne('cards', { _id: blocker._id }, { $set: { endAt: completedAt } });
  recordCompletion(completedAt, open, completed);
  await page.reload();
  await expect(summary.locator('td')).toHaveText([
    'Alpha Card', '3', '0', '2.75', '0', 'Beta Card', list.title + ', ' + nextList.title,
  ]);
  await expect(episodes.last().locator('td')).toHaveText([
    'Alpha Card', 'Beta Card', nextList.title, movedAt.toISOString(), completedAt.toISOString(), '0.25',
  ]);

  db.updateOne('cards', { _id: blocker._id }, { $unset: { endAt: '' } });
  recordCompletion(reopenedAt, completed, open);
  await page.reload();
  await expect(summary.locator('td').nth(1)).toHaveText('4');
  await expect(summary.locator('td').nth(2)).toHaveText('1');
  await expect(episodes.last().locator('td')).toHaveText([
    'Alpha Card', 'Beta Card', nextList.title, reopenedAt.toISOString(), 'Open episodes', /^0\.1[23]$/,
  ]);

  // Older cards can have a dependency without a recorded start.
  db.deleteMany('changeHistory', { boardId, entityId: { $in: [blocked._id, blocker._id] } });
  await page.reload();
  await expect(summary.locator('td')).toHaveText([
    'Alpha Card', '1', '1', '0', '1', 'Beta Card', nextList.title,
  ]);
  await expect(episodes.locator('td')).toHaveText([
    'Alpha Card', 'Beta Card', nextList.title, 'Unknown', 'Open episodes', 'Unknown',
  ]);

  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const href = await page.locator('.js-pop-over').getByRole('link', { name: format, exact: true }).getAttribute('href');
    expect(new URL(href, page.url()).pathname).toBe('/api/boards/' + boardId + '/charts/blockerAnalysis/export' + format);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});

test('Monte Carlo explains missing throughput and keeps zero days visible', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const yesterday = new Date(Date.now() - 86400000);
  db.updateOne('cards', { boardId, title: 'Alpha Card' }, { $set: { createdAt: yesterday } });
  await page.goto(`/b/${boardId}/${board.slug}?view=monte-carlo`);
  const report = page.locator('.weekly-flow-view');
  await expect(report.getByRole('status')).toHaveText('Not enough finished cards to forecast');
  await expect(report.locator('table').first().locator('tbody tr')).toHaveCount(0);
  await expect(report.locator('table').nth(1).locator('tbody tr').last().locator('td'))
    .toHaveText([yesterday.toISOString().slice(0, 10), '0']);
});

test('Monte Carlo shows forecast probabilities and daily throughput', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const yesterday = new Date(Date.now() - 86400000);
  const createdAt = new Date(yesterday.getTime() - 86400000);
  db.updateOne('cards', { boardId, title: 'Alpha Card' }, { $set: { createdAt, endAt: yesterday } });
  await page.reload();
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-monte-carlo-view').click();
  const report = page.locator('.weekly-flow-view');
  await expect(report.locator('h2')).toHaveText('Monte Carlo Forecasts');
  await expect(report.locator('table').first().locator('tbody tr').first().locator('td').first()).toHaveText('50%');
  await expect(report.locator('table').nth(1).locator('tbody tr').filter({
    has: page.getByRole('cell', { name: yesterday.toISOString().slice(0, 10), exact: true }),
  }).locator('td').last()).toHaveText('1');
  // Two full UTC days with one completion on each yield an exact forecast.
  db.updateOne('cards', { boardId, title: 'Beta Card' }, { $set: { createdAt, endAt: createdAt } });
  const date = offset => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
  const targetDate = date(7);
  const options = { targetCount: '4', targetDate, historyDays: '7' };
  const form = report.locator('.js-chart-forecast-form');
  const invalid = new URL(page.url());
  invalid.searchParams.set('targetDate', date(-1));
  await page.goto(invalid.href);
  await expect(report.getByRole('alert')).toHaveText('Error');
  await expect(report.locator('.js-export-chart')).toHaveCount(0);
  await expect(form.locator('[name="targetDate"]')).toHaveValue(date(-1));
  for (const [key, value] of Object.entries(options)) await form.locator(`[name="${key}"]`).fill(value);
  await form.getByRole('button', { name: 'Apply', exact: true }).click();
  for (const [key, value] of Object.entries(options)) await expect(form.locator(`[name="${key}"]`)).toHaveValue(value);
  for (const [index, probability] of ['50%', '70%', '85%', '95%'].entries()) {
    await expect(report.locator('table').first().locator('tbody tr').nth(index).locator('td'))
      .toHaveText([probability, '4', '4', date(4), targetDate, '7', '2']);
  }
  await report.locator('.js-export-chart').click();
  for (const [format, signature] of [['Excel', 'PK'], ['PDF', '%PDF']]) {
    const href = await page.locator('.js-pop-over').getByRole('link', { name: format, exact: true }).getAttribute('href');
    const download = new URL(href, page.url());
    expect(download.pathname).toBe('/api/boards/' + boardId + '/charts/monteCarlo/export' + format);
    for (const [key, value] of Object.entries(options)) expect(download.searchParams.get(key)).toBe(value);
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature);
  }
});
