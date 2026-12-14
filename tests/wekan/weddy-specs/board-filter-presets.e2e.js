'use strict';
const { createHash } = require('node:crypto');
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken, openBoard } = require('../tests/playwright/helpers/auth');

test('private board presets save, restore, replace and delete filter combinations', async ({ boardPage: page, board, user, user2, browser }) => {
  db.addBoardMember({ boardId: board.boardId, userId: user2.id });
  await page.reload();
  await page.locator('.js-open-filter-view').click();
  const field = page.locator('.js-field-card-filter');
  const name = page.locator('.js-filter-preset-name');
  const save = page.locator('.js-save-filter-preset button');
  const select = page.locator('.js-filter-preset-select');
  const message = page.locator('.js-filter-preset-message');
  const cards = page.locator('.board-canvas .js-minicard');
  await field.fill('Alpha');
  await field.press('Enter');
  await expect(cards).toHaveCount(1);
  await page.locator('.js-due-unrestricted').focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.js-toggle-no-due-date-filter')).toBeChecked();
  await name.fill('Mine');
  await save.click();
  await expect(message).toHaveText('Filters saved.');
  const id = await select.locator('option', { hasText: 'Mine' }).getAttribute('value');
  const canonicalId = createHash('sha256').update(JSON.stringify([user.id, board.boardId, 'Mine'])).digest('hex');
  const canonical = id === 'wekan:' + canonicalId;
  if (process.env.WEKAN_EXPECT_CANONICAL_PRESETS === '1') expect(canonical).toBe(true);
  if (canonical) {
    const saved = db.findOne('savedCardFilters', { _id: canonicalId });
    expect(saved).toMatchObject({ ownerId: user.id, boardId: board.boardId, name: 'Mine',
      state: { version: 1, texts: { text: 'Alpha' }, due: 'noDate' } });
  }
  await page.locator('.js-clear-all').click();
  await expect(cards).toHaveCount(3);
  await page.reload();
  if (!(await field.isVisible())) await page.locator('.js-open-filter-view').click();
  await select.selectOption(id);
  await page.locator('.js-apply-filter-preset').click();
  await expect(message).toHaveText('Saved filters applied.');
  await expect(field).toHaveValue('Alpha');
  await expect(page.locator('.js-toggle-no-due-date-filter')).toBeChecked();
  await expect(cards).toHaveCount(1);
  await field.fill('Beta');
  await field.press('Enter');
  await expect(cards.first()).toContainText('Beta');
  await name.fill('Mine');
  await save.click();
  await expect(message).toHaveText('Filters saved.');
  await expect(select.locator('option', { hasText: 'Mine' })).toHaveCount(1);
  await expect(select.locator('option', { hasText: 'Mine' })).toHaveAttribute('value', id);
  if (canonical) expect(db.findOne('savedCardFilters', { _id: canonicalId }).state.texts.text).toBe('Beta');

  const other = await browser.newContext();
  try {
    const otherPage = await other.newPage();
    await loginWithToken(otherPage, user2.id, user2.token);
    await openBoard(otherPage, board.boardId, board.slug);
    const path = `/b/${board.boardId}/filter-presets`;
    const result = await otherPage.evaluate(async ({ path, id }) => {
      const owned = await fetch(path).then(response => response.json());
      const status = await fetch(path, { method: 'POST', body: new URLSearchParams({ operation: 'delete', id }) }).then(response => response.status);
      return { owned, status };
    }, { path, id });
    expect(result).toEqual({ owned: [], status: 404 });
  } finally { await other.close(); }

  await select.selectOption(id);
  await page.locator('.js-remove-filter-preset').click();
  await expect(message).toHaveText('Saved filters deleted.');
  await expect(select.locator('option', { hasText: 'Mine' })).toHaveCount(0);
});

test('restores and deletes a supported WeKan preset and keeps other owners private', async ({ boardPage: page, board, user, user2 }) => {
  const state = {
    version: 2,
    sets: { labelIds: [], excludedLabelIds: [], members: [], assignees: [], userId: [], archive: [],
      hideEmpty: [], customFields: [], cardDependencies: [], parentId: [] },
    texts: { title: '', text: 'Alpha', lists: '', advanced: '' },
    labelMode: 'or', due: 'noDate',
    dateRange: { field: 'dueAt', from: '', to: '', includeMissing: false },
    movementDate: { field: 'createdAt', from: '', to: '', includeMissing: false },
    dateRecency: { createdAt: '', modifiedAt: '' }, columnAge: { listId: '', days: 7 }, providers: {},
  };
  state.dateRecency = { createdAt: 'week', modifiedAt: 'older' };
  db.updateOne('cards', { boardId: board.boardId, title: 'Alpha Card' }, {
    $set: { createdAt: new Date(Date.now() - 3 * 86400000), modifiedAt: new Date(Date.now() - 45 * 86400000) },
  });
  const id = db.uid('preset');
  const otherId = db.uid('preset');
  db.insertMany('savedCardFilters', [
    { _id: id, boardId: board.boardId, ownerId: user.id, name: 'From WeKan', state },
    { _id: otherId, boardId: board.boardId, ownerId: user2.id, name: 'Other member', state },
    { _id: db.uid('preset'), boardId: board.boardId, ownerId: user.id, name: 'Unsupported', state: { ...state, version: 99 } },
    { _id: db.uid('preset'), boardId: board.boardId, ownerId: user.id, name: 'Unavailable provider',
      state: { ...state, texts: { ...state.texts, text: 'Beta' },
        providers: { 'example.future-filter': { version: 1, value: true } } } },
  ]);
  await page.reload();
  await page.locator('.js-open-filter-view').click();
  const select = page.locator('.js-filter-preset-select');
  await select.selectOption('wekan:' + id);
  await expect(select).not.toContainText('Other member');
  await page.locator('.js-apply-filter-preset').click();
  await expect(page.locator('.js-field-card-filter')).toHaveValue('Alpha');
  await expect(page.locator('.js-toggle-no-due-date-filter')).toBeChecked();
  await expect(page.locator('.board-canvas .js-minicard')).toHaveCount(1);
  const created = page.locator('input[name="filter-recency-createdAt"][value="week"]');
  const modified = page.locator('input[name="filter-recency-modifiedAt"][value="older"]');
  await expect(created).toBeChecked();
  await expect(modified).toBeChecked();
  for (const label of ['Unsupported', 'Unavailable provider']) {
    await select.selectOption({ label });
    await page.locator('.js-apply-filter-preset').click();
    await expect(page.locator('.js-filter-preset-message')).toContainText('Could not');
    await expect(page.locator('.js-field-card-filter')).toHaveValue('Alpha');
    await expect(created).toBeChecked();
    await expect(modified).toBeChecked();
  }
  const status = await page.evaluate(async ({ boardId, otherId }) => {
    const response = await fetch(`/b/${boardId}/filter-presets`, {
      method: 'POST', body: new URLSearchParams({ operation: 'delete', id: 'wekan:' + otherId }),
    });
    return response.status;
  }, { boardId: board.boardId, otherId });
  expect(status).toBe(404);
  expect(db.findOne('savedCardFilters', { _id: otherId }).name).toBe('Other member');

  await select.selectOption('wekan:' + id);
  await page.locator('.js-remove-filter-preset').click();
  await expect(page.locator('.js-filter-preset-message')).toHaveText('Saved filters deleted.');
  await expect(select.locator('option', { hasText: 'From WeKan' })).toHaveCount(0);
  expect(db.find('savedCardFilters', { _id: id })).toHaveLength(0);

});

test('Saved parent-card filter restores through the preset picker', async ({ boardPage: page, board, user }) => {
  const scope = { boardId: board.boardId };
  const parent = db.findOne('cards', { ...scope, title: 'Alpha Card' });
  const second = db.findOne('cards', { ...scope, title: 'Beta Card' });
  db.updateOne('cards', { _id: second._id }, { $set: { parentId: parent._id } });
  db.updateOne('cards', { ...scope, title: 'Gamma Card' }, { $set: { parentId: second._id } });
  db.insertOne('savedCardFilters', {
    _id: db.uid('preset'), boardId: board.boardId, ownerId: user.id, name: 'Two parents from WeKan',
    state: {
      version: 2,
      sets: { parentId: [parent._id, second._id] },
      texts: { title: '', text: '', lists: '', advanced: '' }, labelMode: 'or', due: null,
      dateRange: { field: 'createdAt', from: '', to: '', includeMissing: false },
      movementDate: { field: 'createdAt', from: '', to: '', includeMissing: false },
      dateRecency: { createdAt: '', modifiedAt: '' }, columnAge: { listId: '', days: 7 }, providers: {},
    },
  });
  await page.goto(`/b/${board.boardId}/${board.slug}?parent=${parent._id}`);
  const preset = page.locator('.js-board-filter-presets');
  if (!(await preset.isVisible())) await page.locator('.js-open-filter-view:visible').first().click();
  await page.locator(`.js-toggle-parent-filter[data-parent-id="${second._id}"]`).click();
  await expect(page.locator('.js-toggle-parent-filter[aria-pressed=true]')).toHaveCount(2);
  await preset.locator('.js-filter-preset-name').fill('Direct subtasks');
  await preset.locator('.js-save-filter-preset button').click();
  const select = preset.locator('.js-filter-preset-select');
  await expect(select.locator('option', { hasText: 'Direct subtasks' })).toHaveCount(1);
  await page.locator('.js-toggle-parent-filter[aria-pressed=true]').first().click();
  await expect(page.locator('.js-toggle-parent-filter[aria-pressed=true]')).toHaveCount(1);
  await page.locator('.js-toggle-parent-filter[aria-pressed=true]').click();
  const cards = page.locator('.board-canvas .js-minicard');
  await expect(cards).toHaveCount(3);
  await select.selectOption({ label: 'Direct subtasks' });
  await preset.locator('.js-apply-filter-preset').click();
  await expect(cards).toHaveCount(2);
  await expect(cards.filter({ hasText: 'Beta Card' })).toBeVisible();
  await expect(cards.filter({ hasText: 'Gamma Card' })).toBeVisible();

  await page.locator('.js-toggle-parent-filter[aria-pressed=true]').first().click();
  await expect(cards).toHaveCount(1);
  await select.selectOption({ label: 'Two parents from WeKan' });
  await preset.locator('.js-apply-filter-preset').click();
  await expect(page.locator('.js-toggle-parent-filter[aria-pressed=true]')).toHaveCount(2);
  await expect(cards.filter({ hasText: 'Beta Card' })).toBeVisible();
  await expect(cards.filter({ hasText: 'Gamma Card' })).toBeVisible();
  await expect(cards).toHaveCount(2);
});

test('List age filters hide only old cards in the selected list and restore from presets', async ({ boardPage: page, board, user, request }) => {
  const scope = { boardId: board.boardId };
  const old = db.findOne('cards', { ...scope, title: 'Alpha Card' });
  const date = new Date(Date.now() - 60 * 86400000);
  db.updateOne('cards', { _id: old._id }, { $set: { listEnteredAt: date } });
  db.updateOne('cards', { ...scope, title: 'Beta Card' }, {
    $set: { listId: old.listId }, $unset: { listEnteredAt: '' },
  });
  db.updateOne('cards', { ...scope, title: 'Gamma Card' }, { $set: { listEnteredAt: date } });
  await page.reload();
  await page.locator('.js-open-filter-view:visible').first().click();
  const form = page.locator('.js-column-age-filter');
  await form.locator('select').selectOption(old.listId);
  await form.locator('input').fill('30');
  await form.locator('button').click();
  const cards = page.locator('.board-canvas .js-minicard');
  await expect(cards).toHaveCount(2);
  await expect(cards.filter({ hasText: 'Beta Card' })).toBeVisible();
  await expect(cards.filter({ hasText: 'Gamma Card' })).toBeVisible();
  const preset = page.locator('.js-board-filter-presets');
  await preset.locator('.js-filter-preset-name').fill('Recent entries');
  await preset.locator('.js-save-filter-preset button').click();
  const select = preset.locator('.js-filter-preset-select');
  await expect(select.locator('option', { hasText: 'Recent entries' })).toHaveCount(1);
  await form.locator('select').selectOption('');
  await form.locator('button').click();
  await expect(cards).toHaveCount(3);
  await select.selectOption({ label: 'Recent entries' });
  await preset.locator('.js-apply-filter-preset').click();
  await expect(cards).toHaveCount(2);
  await expect(cards.filter({ hasText: 'Alpha Card' })).toHaveCount(0);

  const { putWithRevision } = require('../tests/playwright/helpers/restRevision');
  const headers = { Authorization: `Bearer ${user.token}` };
  const path = list => `/api/boards/${board.boardId}/lists/${list}/cards/${old._id}`;
  expect((await putWithRevision(request, path(old.listId), { headers, data: { title: 'Edited old card' } })).status()).toBe(200);
  expect(new Date(db.findOne('cards', { _id: old._id }).listEnteredAt)).toEqual(date);
  const destination = board.listIds.find(id => id !== old.listId);
  expect((await putWithRevision(request, path(old.listId), { headers, data: { listId: destination } })).status()).toBe(200);
  expect((await putWithRevision(request, path(destination), { headers, data: { listId: old.listId } })).status()).toBe(200);
  expect(new Date(db.findOne('cards', { _id: old._id }).listEnteredAt).getTime()).toBeGreaterThan(date.getTime());
  await page.reload();
  await expect(cards.filter({ hasText: 'Edited old card' })).toBeVisible();
});

test('Board bulk moves refresh list age only when cards change lists', async ({ boardPage: page, board }) => {
  const scope = { boardId: board.boardId };
  const alpha = db.findOne('cards', { ...scope, title: 'Alpha Card' });
  const beta = db.findOne('cards', { ...scope, title: 'Beta Card' });
  const original = new Date(Date.now() - 60 * 86400000);
  db.updateOne('cards', { _id: alpha._id }, { $set: { listEnteredAt: original } });
  db.updateOne('cards', { _id: beta._id }, { $set: { listEnteredAt: original } });
  const current = card => db.findOne('cards', { _id: card._id });
  const move = async (cards, listId) => {
    const response = await page.request.post('/_methods/moveBoardObjects', {
      data: [board.boardId, cards.map(card => ({ kind: 'card', id: card._id })),
        { boardId: board.boardId, swimlaneId: board.swimlaneId, listId }],
    });
    expect(response.ok()).toBe(true);
    expect((await response.json()).result.moved).toBe(cards.length);
  };

  await move([alpha], alpha.listId);
  expect(new Date(current(alpha).listEnteredAt)).toEqual(original);
  await move([alpha, beta], beta.listId);
  expect(current(alpha).listId).toBe(beta.listId);
  expect(new Date(current(alpha).listEnteredAt).getTime()).toBeGreaterThan(original.getTime());
  expect(new Date(current(beta).listEnteredAt)).toEqual(original);
  await page.goto(`/b/${board.boardId}/${board.slug}?columnAgeList=${beta.listId}&columnAgeDays=30`);
  await expect(page.locator('.js-minicard', { hasText: 'Alpha Card' })).toBeVisible();
  await expect(page.locator('.js-minicard', { hasText: 'Beta Card' })).toHaveCount(0);
});

test('Moving a card across boards refreshes its age in the destination list', async ({ boardPage: page, board, user }) => {
  const target = db.seedBoard({ ownerId: user.id, cardTitlesPerList: [['Old destination card']] });
  try {
    const sourceCard = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
    const targetCard = db.findOne('cards', { boardId: target.boardId, title: 'Old destination card' });
    const original = new Date(Date.now() - 60 * 86400000);
    for (const card of [sourceCard, targetCard]) {
      db.updateOne('cards', { _id: card._id }, { $set: { listEnteredAt: original } });
    }
    const response = await page.request.post('/_methods/moveBoardObjects', {
      data: [board.boardId, [{ kind: 'card', id: sourceCard._id }],
        { boardId: target.boardId, swimlaneId: target.swimlaneId, listId: targetCard.listId }],
    });
    expect(response.ok()).toBe(true);
    expect((await response.json()).result.moved).toBe(1);
    const moved = db.findOne('cards', { _id: sourceCard._id });
    expect(moved.boardId).toBe(target.boardId);
    expect(moved.listId).toBe(targetCard.listId);
    expect(new Date(moved.listEnteredAt).getTime()).toBeGreaterThan(original.getTime());
    expect(new Date(db.findOne('cards', { _id: targetCard._id }).listEnteredAt)).toEqual(original);

    await page.goto(`/b/${target.boardId}/${target.slug}?columnAgeList=${targetCard.listId}&columnAgeDays=30`);
    await expect(page.locator('.js-minicard', { hasText: 'Alpha Card' })).toBeVisible();
    await expect(page.locator('.js-minicard', { hasText: 'Old destination card' })).toHaveCount(0);
  } finally {
    db.cleanup({ boardIds: [target.boardId] });
  }
});

test('New cards get a list-entry timestamp from the server', async ({ boardPage: page, board, user, request }) => {
  const title = 'New card with list age';
  const started = Date.now();
  const response = await request.post(`/api/boards/${board.boardId}/lists/${board.listIds[0]}/cards`, {
    headers: { Authorization: `Bearer ${user.token}` },
    data: { title, swimlaneId: board.swimlaneId },
  });
  expect(response.ok()).toBe(true);
  const card = db.findOne('cards', { boardId: board.boardId, title });
  expect(new Date(card.listEnteredAt).getTime()).toBeGreaterThanOrEqual(started);
  await page.goto(`/b/${board.boardId}/${board.slug}?columnAgeList=${card.listId}&columnAgeDays=1`);
  await expect(page.locator('.js-minicard', { hasText: title })).toBeVisible();
});

test('Invalid list ages cannot replace a saved preset', async ({ boardPage: page, board }) => {
  const name = 'Validated age';
  const save = days => page.request.post(`/b/${board.boardId}/filter-presets`, {
    form: { name, query: new URLSearchParams({ columnAgeList: board.listIds[0], columnAgeDays: days }).toString() },
  });
  expect((await save('30')).ok()).toBe(true);
  for (const days of ['0', '1.5', '365001']) expect((await save(days)).status()).toBe(400);
  const preset = db.findOne('savedCardFilters', { boardId: board.boardId, name });
  expect(preset.state.columnAge).toEqual({ listId: board.listIds[0], days: 30 });
});

test('Switching to Calendar preserves the list-age filter', async ({ boardPage: page, board }) => {
  const scope = { boardId: board.boardId };
  const old = db.findOne('cards', { ...scope, title: 'Alpha Card' });
  const recent = db.findOne('cards', { ...scope, title: 'Beta Card' });
  const today = new Date();
  db.updateOne('cards', { _id: old._id }, {
    $set: { dueAt: today, listEnteredAt: new Date(today.getTime() - 60 * 86400000) },
  });
  db.updateOne('cards', { _id: recent._id }, { $set: { listId: old.listId, dueAt: today, listEnteredAt: today } });
  await page.goto(`/b/${board.boardId}/${board.slug}?columnAgeList=${old.listId}&columnAgeDays=30`);
  await page.locator('.js-toggle-board-view').click();
  await page.locator('.js-pop-over .js-open-cal-view').click();
  const calendar = page.locator('#calendar-view');
  await expect(calendar).toBeVisible();
  expect(new URL(page.url()).searchParams.get('columnAgeList')).toBe(old.listId);
  const events = JSON.parse(await calendar.getAttribute('data-events'));
  expect(events.some(event => event.id === recent._id)).toBe(true);
  expect(events.some(event => event.id === old._id)).toBe(false);
});

test('Switching to Calendar preserves the direct-subtasks filter', async ({ boardPage: page, board }) => {
  const scope = { boardId: board.boardId };
  const parent = db.findOne('cards', { ...scope, title: 'Alpha Card' });
  const child = db.findOne('cards', { ...scope, title: 'Beta Card' });
  const grandchild = db.findOne('cards', { ...scope, title: 'Gamma Card' });
  const dueAt = new Date();
  db.updateOne('cards', { _id: parent._id }, { $set: { dueAt } });
  db.updateOne('cards', { _id: child._id }, { $set: { dueAt, parentIds: [parent._id] } });
  db.updateOne('cards', { _id: grandchild._id }, { $set: { dueAt, parentId: child._id } });
  await page.goto(`/b/${board.boardId}/${board.slug}?parent=${parent._id}`);
  await page.locator('.js-toggle-board-view').click();
  await page.locator('.js-pop-over .js-open-cal-view').click();
  const calendar = page.locator('#calendar-view');
  await expect(calendar).toBeVisible();
  expect(new URL(page.url()).searchParams.get('parent')).toBe(parent._id);
  const events = JSON.parse(await calendar.getAttribute('data-events'));
  expect([...new Set(events.map(event => event.id))]).toEqual([child._id]);
});
