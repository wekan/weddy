'use strict';
// #1173 on Weddy: a list's and a swimlane's menu offer WeKan's Export and
// Import pop-overs (exportScopeBody). A list's Export links carry the list's
// scope and the selection, and its JSON is that list's cards only; its Import
// brings a WeKan export in after the list, as WeKan's importScoped does.
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('a list export includes only the selected list', async ({ boardPage: page, board }) => {
  const list = board.listIds[0];
  const cardsOf = listId => db.find('cards', { boardId: board.boardId, listId }).map(c => c.title).sort();
  await page.locator(`#js-list-${list} .js-open-list-menu`).first().click();
  await page.locator('.js-pop-over .js-export-list').click();
  await expect(page.locator('.js-pop-over .js-scope-title')).toHaveText('Export list');
  const json = page.locator('.js-pop-over a.js-scope-link[data-path="export"]:not([data-format]):not([data-query*="attachments=false"])');
  const href = await json.getAttribute('href');
  expect(new URL(href, page.url()).searchParams.get('listId')).toBe(list);
  // Untick Comments: the links say so.
  await page.locator('.js-pop-over .js-export-field-toggle[data-field="comments"]').click();
  expect(new URL(await json.getAttribute('href'), page.url()).searchParams.get('fields')).not.toContain('comments');
  const exported = await (await page.request.get(await json.getAttribute('href'))).json();
  expect(exported.cards.map(c => c.title).sort()).toEqual(cardsOf(list));
  expect(exported.lists.map(l => l._id)).toEqual([list]);
  // Excel and PDF of the list answer too.
  for (const path of ['exportExcel', 'exportPDF']) {
    const link = page.locator(`.js-pop-over a.js-scope-link[data-path="${path}"]`);
    expect(new URL(await link.getAttribute('href'), page.url()).searchParams.get('listId')).toBe(list);
    expect((await page.request.get(await link.getAttribute('href'))).status()).toBe(200);
  }
  await page.locator('.js-pop-over .js-close-pop-over').click();
});

function seedMonthlyChecklist(boardId, cardId) {
  const lastResetAt = new Date('2026-01-01T00:00:00.000Z');
  db.insertOne('checklists', {
    _id: db.uid('checklist'), boardId, cardId, title: 'Monthly review',
    sort: 0, resetInterval: 'monthly', lastResetAt, createdAt: lastResetAt, modifiedAt: lastResetAt,
  });
}

function expectImportedMonthlyChecklist(cardId, importStarted) {
  const checklist = db.findOne('checklists', { cardId, title: 'Monthly review' });
  expect(checklist).toMatchObject({ resetInterval: 'monthly' });
  expect(Date.parse(checklist.lastResetAt)).toBeGreaterThanOrEqual(importStarted - 1000);
  expect(Date.parse(checklist.lastResetAt)).toBeLessThanOrEqual(Date.now());
}

for (const format of ['json', 'zip']) {
  test(`a list import brings a ${format.toUpperCase()} export in after the selected list`, async ({ boardPage: page, board, user }) => {
    const list = board.listIds[0];
    const { _id: sourceCardId, title: sourceTitle } = db.findOne('cards', { boardId: board.boardId, listId: list });
    seedMonthlyChecklist(board.boardId, sourceCardId);
    const syncState = {
      syncCredentialIncarnation: 'original-list-identity',
      syncSource: { type: 'jira', projectKey: 'DEMO' },
      importSyncStatus: { sourceKey: 'original-source', statusId: '42' },
    };
    db.updateOne('lists', { _id: list }, { $set: syncState });
    const response = await page.request.get(`/api/boards/${board.boardId}/export?listId=${encodeURIComponent(list)}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status()).toBe(200);
    const exported = await response.json();
    let buffer = Buffer.from(JSON.stringify(exported));
    if (format === 'zip') {
      const archive = await page.request.get(`/api/boards/${board.boardId}/exportZip?listId=${encodeURIComponent(list)}`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      expect(archive.status()).toBe(200);
      buffer = await archive.body();
    }
    // The list's Import: the same file comes in as a new list after it.
    const lists = () => db.find('lists', { boardId: board.boardId }).length;
    const before = lists();
    await page.locator(`#js-list-${list} .js-open-list-menu`).first().click();
    await page.locator('.js-pop-over .js-import-list').click();
    await expect(page.locator('.js-pop-over .js-scope-title')).toHaveText('Import list');
    const importStarted = Date.now();
    await page.locator('.js-pop-over .js-scope-import-file').setInputFiles({
      name: `list.${format}`, mimeType: `application/${format}`, buffer,
    });
    await expect(page.locator('.js-pop-over .js-scope-import-status')).toContainText('Imported:');
    await expect.poll(lists).toBe(before + 1);
    const added = db.find('lists', { boardId: board.boardId }).filter(l => !exported.lists.some(e => e._id === l._id) && l.title === exported.lists[0].title);
    expect(added).toHaveLength(1);
    expect(added[0].syncCredentialIncarnation).toEqual(expect.any(String));
    expect(added[0].syncCredentialIncarnation).not.toBe('');
    expect(added[0].syncCredentialIncarnation).not.toBe(syncState.syncCredentialIncarnation);
    expect(added[0]).not.toHaveProperty('syncSource');
    expect(added[0]).not.toHaveProperty('importSyncStatus');
    expect(db.findOne('lists', { _id: list })).toMatchObject(syncState);
    const ordered = db.find('lists', { boardId: board.boardId }).sort((a, b) => a.sort - b.sort);
    expect(ordered[ordered.findIndex(row => row._id === list) + 1]._id).toBe(added[0]._id);
    expect(db.find('cards', { listId: added[0]._id }).map(card => card.title).sort())
      .toEqual(exported.cards.map(card => card.title).sort());

    const importedCard = db.findOne('cards', { boardId: board.boardId, listId: added[0]._id, title: sourceTitle });
    expectImportedMonthlyChecklist(importedCard._id, importStarted);

    // A file that is not JSON says so, and imports nothing.
    await page.locator('.js-pop-over .js-scope-import-file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{broken') });
    await expect(page.locator('.js-pop-over .js-scope-import-status')).toHaveText('That file is not a WeKan export');
    expect(lists()).toBe(before + 1);
  });
}

test('a swimlane\'s menu offers its Export, scoped to the swimlane', async ({ boardPage: page, board }) => {
  await page.locator('.js-open-swimlane-menu').first().click();
  await page.locator('.js-pop-over .js-export-swimlane').click();
  await expect(page.locator('.js-pop-over .js-scope-title')).toHaveText('Export swimlane');
  const href = await page.locator('.js-pop-over a.js-scope-link[data-path="export"]').first().getAttribute('href');
  expect(new URL(href, page.url()).searchParams.get('swimlaneId')).toBe(board.swimlaneId);
  const exported = await (await page.request.get(href)).json();
  expect(exported.swimlanes.map(s => s._id)).toEqual([board.swimlaneId]);
});

for (const format of ['json', 'zip']) {
  test(`a swimlane import inserts a ${format.toUpperCase()} export after the selected swimlane`, async ({ boardPage: page, board, user }) => {
    const lane = board.swimlaneId;
    const sourceList = board.listIds[0];
    const { _id: sourceCardId, title: sourceTitle } = db.findOne('cards', { boardId: board.boardId, swimlaneId: lane });
    seedMonthlyChecklist(board.boardId, sourceCardId);
    const syncState = {
      syncCredentialIncarnation: 'original-swimlane-list-identity',
      syncSource: { type: 'jira', projectKey: 'DEMO' },
      importSyncStatus: { sourceKey: 'original-source', statusId: '42' },
    };
    db.updateOne('lists', { _id: sourceList }, { $set: syncState });
    const route = format === 'zip' ? 'exportZip' : 'export';
    const response = await page.request.get(`/api/boards/${board.boardId}/${route}?swimlaneId=${encodeURIComponent(lane)}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status()).toBe(200);
    const lanes = () => db.find('swimlanes', { boardId: board.boardId }).sort((a, b) => a.sort - b.sort);
    const before = lanes();
    await page.locator('.js-open-swimlane-menu').first().click();
    await page.locator('.js-pop-over .js-import-swimlane').click();
    await expect(page.locator('.js-pop-over .js-scope-title')).toHaveText('Import swimlane');
    const importStarted = Date.now();
    await page.locator('.js-pop-over .js-scope-import-file').setInputFiles({
      name: `lane.${format}`, mimeType: `application/${format}`, buffer: await response.body(),
    });
    await expect(page.locator('.js-pop-over .js-scope-import-status')).toContainText('Imported:');
    const ordered = lanes();
    expect(ordered).toHaveLength(before.length + 1);
    const imported = ordered[ordered.findIndex(row => row._id === lane) + 1];
    expect(before.some(row => row._id === imported._id)).toBe(false);
    const titles = id => db.find('cards', { boardId: board.boardId, swimlaneId: id }).map(card => card.title).sort();
    expect(titles(lane)).not.toHaveLength(0);
    expect(titles(imported._id)).toEqual(titles(lane));
    const importedCards = db.find('cards', { boardId: board.boardId, swimlaneId: imported._id });
    const listIds = [...new Set(importedCards.map(card => card.listId))];
    expect(listIds.length).toBeGreaterThan(0);
    const identities = new Set([syncState.syncCredentialIncarnation]);
    for (const id of listIds) {
      const list = db.findOne('lists', { _id: id, boardId: board.boardId });
      expect(list?._id).toBeTruthy();
      expect(list.swimlaneId).toBe(imported._id);
      expect(list.syncCredentialIncarnation).toEqual(expect.any(String));
      expect(list.syncCredentialIncarnation).not.toBe('');
      expect(identities.has(list.syncCredentialIncarnation)).toBe(false);
      identities.add(list.syncCredentialIncarnation);
      expect(list).not.toHaveProperty('syncSource');
      expect(list).not.toHaveProperty('importSyncStatus');
    }
    expect(db.findOne('lists', { _id: sourceList })).toMatchObject(syncState);
    const importedCard = db.findOne('cards', { boardId: board.boardId, swimlaneId: imported._id, title: sourceTitle });
    expectImportedMonthlyChecklist(importedCard._id, importStarted);
  });
}

for (const format of ['json', 'zip']) {
  test(`a card import inserts a ${format.toUpperCase()} export below the selected card`, async ({ boardPage: page, board, user }) => {
    const source = db.findOne('cards', { boardId: board.boardId, title: 'Beta Card' });
    const target = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
    db.insertOne('card_comments', {
      _id: db.uid('comment'), boardId: board.boardId, cardId: source._id, userId: user.id,
      text: 'Keep this comment only on the source card', createdAt: new Date(), modifiedAt: new Date(),
    });
    const oldReset = new Date('2026-01-01T00:00:00.000Z');
    db.insertOne('checklists', {
      _id: db.uid('checklist'), boardId: board.boardId, cardId: source._id, title: 'Weekly review',
      sort: 0, resetInterval: 'weekly', lastResetAt: oldReset, createdAt: oldReset, modifiedAt: oldReset,
    });
    db.insertOne('checklists', {
      _id: db.uid('checklist'), boardId: board.boardId, cardId: source._id, title: 'Unscheduled review',
      sort: 1, createdAt: oldReset, modifiedAt: oldReset,
    });
    db.insertOne('checklists', {
      _id: db.uid('checklist'), boardId: board.boardId, cardId: source._id, title: 'Disabled review',
      sort: 2, resetInterval: 'none', lastResetAt: oldReset, createdAt: oldReset, modifiedAt: oldReset,
    });
    const route = format === 'zip' ? 'exportZip' : 'export';
    const response = await page.request.get(`/api/boards/${board.boardId}/${route}?cardId=${encodeURIComponent(source._id)}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status()).toBe(200);
    const cards = () => db.find('cards', { boardId: board.boardId, listId: target.listId, swimlaneId: target.swimlaneId })
      .sort((a, b) => a.sort - b.sort);
    const before = cards();
    await page.goto(`/b/${board.boardId}/${board.slug}/${target._id}`);
    await page.locator('.js-open-card-details-menu').click();
    await page.locator('.js-pop-over .js-import-card').click();
    await expect(page.locator('.js-pop-over .js-scope-title')).toHaveText('Import card');
    await page.locator('.js-pop-over .js-close-pop-over').click();
    await expect(page.locator('.js-pop-over .js-scope-import-file')).toHaveCount(0);
    expect(cards()).toHaveLength(before.length);
    await page.locator('.js-open-card-details-menu').click();
    await page.locator('.js-pop-over .js-import-card').click();
    const comments = page.locator('.js-pop-over .js-export-field-toggle[data-field="comments"]');
    await comments.click();
    await expect(comments).toHaveAttribute('aria-checked', 'false');
    const importStarted = Date.now();
    await page.locator('.js-pop-over .js-scope-import-file').setInputFiles({
      name: `card.${format}`, mimeType: `application/${format}`, buffer: await response.body(),
    });
    await expect(page.locator('.js-pop-over .js-scope-import-status')).toContainText('Imported:');
    const ordered = cards();
    expect(ordered).toHaveLength(before.length + 1);
    const imported = ordered[ordered.findIndex(card => card._id === target._id) + 1];
    expect(imported.title).toBe(source.title);
    const checklist = db.findOne('checklists', { cardId: imported._id, title: 'Weekly review' });
    expect(checklist).toMatchObject({ resetInterval: 'weekly' });
    expect(Date.parse(checklist.lastResetAt)).toBeGreaterThanOrEqual(importStarted - 1000);
    expect(Date.parse(checklist.lastResetAt)).toBeLessThanOrEqual(Date.now());
    const unscheduled = db.findOne('checklists', { cardId: imported._id, title: 'Unscheduled review' });
    expect(unscheduled).toBeTruthy();
    expect(unscheduled.resetInterval ?? null).toBeNull();
    expect(unscheduled.lastResetAt ?? null).toBeNull();
    const disabled = db.findOne('checklists', { cardId: imported._id, title: 'Disabled review' });
    expect(disabled).toMatchObject({ resetInterval: 'none', lastResetAt: checklist.lastResetAt });
    expect(before.some(card => card._id === imported._id)).toBe(false);
    expect(db.find('card_comments', { cardId: source._id })).toHaveLength(1);
    expect(db.find('card_comments', { cardId: imported._id })).toHaveLength(0);
  });
}

test('a listless swimlane import creates a list in the imported swimlane', async ({ boardPage: page, board }) => {
  const title = 'Imported swimlane without lists';
  const file = {
    _format: 'wekan-board-1.0.0',
    title,
    swimlanes: [{ _id: 'source-lane', title }],
    lists: [],
    cards: [{ _id: 'source-card', swimlaneId: 'source-lane', title: 'Imported card without a list' }],
  };
  await page.locator('.js-open-swimlane-menu').first().click();
  await page.locator('.js-pop-over .js-import-swimlane').click();
  await page.locator('.js-pop-over .js-scope-import-file').setInputFiles({
    name: 'swimlane.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)),
  });
  await expect(page.locator('.js-pop-over .js-scope-import-status')).toContainText('Imported:');
  const lane = db.findOne('swimlanes', { boardId: board.boardId, title });
  expect(lane?._id).toBeTruthy();
  const lists = db.find('lists', { boardId: board.boardId, swimlaneId: lane._id });
  expect(lists).toHaveLength(1);
  const [list] = lists;
  expect(list.syncCredentialIncarnation).toEqual(expect.any(String));
  expect(list.syncCredentialIncarnation).not.toBe('');
  const card = db.findOne('cards', { boardId: board.boardId, title: file.cards[0].title });
  expect(card).toMatchObject({ listId: list._id, swimlaneId: lane._id });
});

test('a listless multi-swimlane import creates a fallback list per occupied swimlane', async ({ boardPage: page, board, user2 }) => {
  const title = 'Multiple swimlanes without lists';
  const swimlanes = ['First', 'Second', 'Empty'].map(name => ({ _id: name.toLowerCase(), title: title + ' ' + name }));
  const cards = ['first', 'second', 'second'].map((swimlaneId, index) => ({
    _id: 'source-card-' + index, swimlaneId, title: 'Imported card ' + index,
  }));
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [{ userId: user2.id, level: 'watching' }] },
  });
  const notices = () => db.findOne('users', { _id: user2.id }).profile.notifications || [];
  const before = notices();
  const importActivities = () => db.find('activities', { boardId: board.boardId, activityType: 'importBoard' })
    .map(activity => activity._id).sort();
  const beforeActivities = importActivities();
  await page.locator('.js-open-swimlane-menu').first().click();
  await page.locator('.js-pop-over .js-import-swimlane').click();
  await page.locator('.js-pop-over .js-scope-import-file').setInputFiles({
    name: 'swimlanes.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ _format: 'wekan-board-1.0.0', title, swimlanes, lists: [], cards })),
  });
  await expect(page.locator('.js-pop-over .js-scope-import-status')).toContainText('Imported:');
  const identities = new Set();
  for (const source of swimlanes) {
    const lane = db.findOne('swimlanes', { boardId: board.boardId, title: source.title });
    expect(lane?._id).toBeTruthy();
    const expectedCards = cards.filter(card => card.swimlaneId === source._id);
    const lists = db.find('lists', { boardId: board.boardId, swimlaneId: lane._id });
    expect(lists).toHaveLength(expectedCards.length ? 1 : 0);
    if (!expectedCards.length) continue;
    const [list] = lists;
    expect(list.syncCredentialIncarnation).toEqual(expect.any(String));
    expect(list.syncCredentialIncarnation).not.toBe('');
    identities.add(list.syncCredentialIncarnation);
    for (const card of expectedCards) {
      expect(db.findOne('cards', { boardId: board.boardId, title: card.title }))
        .toMatchObject({ listId: list._id, swimlaneId: lane._id });
    }
  }
  expect(identities.size).toBe(2);
  expect(importActivities()).toEqual(beforeActivities);
  expect(notices()).toEqual(before);
});

test('full WeKan board import restarts checklist reset schedules', async ({ boardPage: page, board, user }) => {
  const { _id: cardId, title } = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  seedMonthlyChecklist(board.boardId, cardId);
  const response = await page.request.get(`/api/boards/${board.boardId}/export`, {
    headers: { Authorization: `Bearer ${user.token}` },
  });
  expect(response.status()).toBe(200);
  const document = await response.json();
  const [monthly] = document.checklists.filter(checklist => checklist.title === 'Monthly review');
  document.checklists.push(
    { ...monthly, _id: db.uid('checklist'), title: 'Legacy timestamp', resetInterval: null },
    { ...monthly, _id: db.uid('checklist'), title: 'Invalid interval', resetInterval: 'yearly' },
  );
  let importedBoardId;
  try {
    const importStarted = Date.now();
    const imported = await page.request.post('/_methods/importBoard', {
      data: [document, { membersMode: 'me' }, 'wekan'],
    });
    const body = await imported.json();
    importedBoardId = body.result;
    expect(importedBoardId, JSON.stringify(body)).toEqual(expect.any(String));
    const card = db.findOne('cards', { boardId: importedBoardId, title });
    expectImportedMonthlyChecklist(card._id, importStarted);
    for (const title of ['Legacy timestamp', 'Invalid interval']) {
      const checklist = db.findOne('checklists', { cardId: card._id, title });
      expect(checklist).toBeTruthy();
      expect(checklist.resetInterval ?? null).toBeNull();
      expect(checklist.lastResetAt ?? null).toBeNull();
    }
  } finally {
    if (importedBoardId) db.cleanup({ boardIds: [importedBoardId] });
  }
});
