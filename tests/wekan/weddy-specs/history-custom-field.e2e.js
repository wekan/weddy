'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('Card History replays and restores a REST custom field edit', async ({ boardPage: page, board, user }) => {
  const boardId = board.boardId;
  const { _id: cardId, listId } = db.findOne('cards', { boardId });
  const scope = { boardId, entityId: cardId, group: 'customFields' };
  const headers = { Authorization: `Bearer ${user.token}` };
  const base = `/api/boards/${boardId}`;
  const field = await page.request.post(`${base}/custom-fields`, {
    headers, data: { name: 'Review field', type: 'text' },
  });
  expect(field.status()).toBe(200);
  const { _id: fieldId } = await field.json();
  const other = await page.request.post(`${base}/custom-fields`, {
    headers, data: { name: 'Other field', type: 'text' },
  });
  expect(other.status()).toBe(200);
  const { _id: otherId } = await other.json();
  db.updateOne('cards', { _id: cardId }, { $set: { customFields: [
    { _id: fieldId, value: null }, { _id: otherId, value: 'Unchanged' },
  ] } });
  const value = () => db.findOne('cards', { _id: cardId }).customFields.find(f => f._id === fieldId).value;
  const edit = async value => {
    const cardPath = `${base}/lists/${listId}/cards/${cardId}`;
    const current = await page.request.get(cardPath, { headers });
    expect(current.status()).toBe(200);
    const etag = current.headers().etag;
    expect(etag).toBeTruthy();
    const response = await page.request.post(`${cardPath}/customFields/${fieldId}`, {
      headers: { ...headers, 'If-Match': etag }, data: { value },
    });
    expect(response.status()).toBe(200);
  };
  const replay = async (method, result) => {
    const response = await page.request.post(`/_methods/changeHistory.${method}`, { data: [boardId] });
    expect(response.status()).toBe(200);
    expect((await response.json()).result).toMatchObject(result);
  };
  const rejectStale = async (method, key, changedId) => {
    const saved = db.findOne('cards', { _id: cardId }).customFields;
    const newer = saved.map(entry => entry._id === changedId ? { ...entry, value: 'Newer edit' } : entry);
    db.updateOne('cards', { _id: cardId }, { $set: { customFields: newer } });
    const response = await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] });
    const outcome = await response.json();
    if (outcome.error) expect(outcome.error).toBe('history-conflict');
    else expect(outcome.result[key]).toBe(false);
    expect(db.findOne('cards', { _id: cardId }).customFields).toEqual(newer);
    db.updateOne('cards', { _id: cardId }, { $set: { customFields: saved } });
  };
  try {
    const first = 'Review notes\n日本語';
    await edit(first);
    const change = db.findOne('changeHistory', { ...scope, changeType: 'edited' });
    expect(change?.newContent.value).toContainEqual({ _id: fieldId, value: first });
    await rejectStale('undoLast', 'undone', otherId);
    await replay('undoLast', { undone: true });
    expect(value()).toBeNull();
    await rejectStale('redoLast', 'redone', fieldId);
    await replay('redoLast', { redone: true });
    expect(value()).toBe(first);
    await edit('Replacement');

    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const row = page.locator(`.js-history-row[data-id="${change._id}"]`);
    await expect(row.locator('.history-content')).toContainText('Review field: — → Review notes 日本語');
    await expect(row.locator('.history-content')).not.toContainText('Unchanged');
    await expect(row.locator('.history-content')).not.toContainText(fieldId);
    await expect(page.locator('.history-content').filter({ hasText: 'Review field: Review notes 日本語 → Replacement' })).toHaveCount(1);
    await row.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(value).toBe(first);
  } finally {
    db.deleteMany('changeHistory', scope);
    db.deleteMany('customFields', { _id: fieldId });
    db.deleteMany('customFields', { _id: otherId });
  }
});

for (const changeType of ['added', 'removed']) {
  test(`History replays custom fields ${changeType} with one snapshot`, async ({ boardPage: page, board, user }) => {
    const { boardId } = board;
    const { _id: cardId } = db.findOne('cards', { boardId });
    const field = await page.request.post(`/api/boards/${boardId}/custom-fields`, {
      headers: { Authorization: `Bearer ${user.token}` }, data: { name: 'Score', type: 'number' },
    });
    expect(field.status()).toBe(200);
    const { _id: fieldId } = await field.json();
    const known = { field: 'customFields', value: [{ _id: fieldId, value: 0 }] };
    const added = changeType === 'added';
    const _id = db.uid('history');
    const selector = { _id: cardId };
    const read = () => db.findOne('cards', selector).customFields ?? [];
    try {
      db.insertOne('changeHistory', {
        _id, boardId, entityType: 'card', entityId: cardId, cardId, group: 'customFields',
        changeType, userId: user.id, createdAt: new Date(), undone: false,
        previousContent: added ? null : known, newContent: added ? known : null,
      });
      for (const [method, key, full] of [['undoLast', 'undone', added], ['redoLast', 'redone', !added]]) {
        const replay = async () => (await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] })).json();
        const newer = [{ _id: fieldId, value: 42 }];
        db.updateOne('cards', selector, { $set: { customFields: newer } });
        const blocked = await replay();
        if (blocked.error) expect(blocked.error).toBe('history-conflict');
        else expect(blocked.result[key]).toBe(false);
        expect(read()).toEqual(newer);
        db.updateOne('cards', selector, full ? { $set: { customFields: known.value } }
          : added ? { $set: { customFields: [] } } : { $unset: { customFields: '' } });
        expect(await replay()).toMatchObject({ result: { [key]: true } });
        expect(read()).toEqual(full ? [] : known.value);
      }
    } finally {
      db.deleteMany('changeHistory', { boardId, _id });
      db.deleteMany('customFields', { _id: fieldId });
    }
  });
}

test('History distinguishes incomplete custom field edits from clears and ignores reordered fields', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId });
  const field = await page.request.post(`/api/boards/${boardId}/custom-fields`, {
    headers: { Authorization: `Bearer ${user.token}` }, data: { name: 'Score', type: 'number' },
  });
  expect(field.status()).toBe(200);
  const { _id } = await field.json();
  const snapshot = (...entries) => ({ field: 'customFields', value: entries });
  const zero = { _id, value: 0 };
  const other = { _id: db.uid('other'), value: 'Unchanged' };
  const known = snapshot(zero);
  const ids = [];
  const cases = [
    ['edited', null, known, 'Score: 0'],
    ['edited', known, null, 'Score: 0'],
    ['added', null, known, 'Score: — → 0'],
    ['removed', known, null, 'Score: 0 → —'],
    ['edited', known, snapshot(), 'Score: 0 → —'],
    ['edited', known, snapshot({ _id, value: null }), 'Score: 0 → —'],
    ['edited', snapshot({ _id }), known, 'Score: 0'],
    ['edited', known, snapshot(zero, { _id, value: 5 }), 'Score: 0'],
    ['edited', snapshot(other, zero), snapshot(zero, other), '—'],
    ['edited', { field: 'title', value: 'Unrelated' }, known, 'Score: 0'],
  ];
  try {
    for (const [changeType, previousContent, newContent] of cases) {
      const id = db.uid('history');
      ids.push(id);
      db.insertOne('changeHistory', { _id: id, boardId, entityType: 'card', entityId: cardId, cardId,
        group: 'customFields', changeType, userId: user.id, createdAt: new Date(), previousContent, newContent });
    }
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    for (const [index, id] of ids.entries()) {
      await expect(page.locator(`.js-history-row[data-id="${id}"] .history-content`)).toHaveText(cases[index][3]);
    }
  } finally {
    db.deleteMany('changeHistory', { _id: { $in: ids } });
    db.deleteOne('customFields', { _id });
  }
});

test('History names dropdown choices within the card board and preserves selection order', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId });
  const single = db.uid('field'), multi = db.uid('field'), foreign = db.uid('field');
  const id = db.uid('history');
  const settings = { dropdownItems: [{ _id: 'a', name: 'First <A>' }, { _id: 'b', name: 'Second & last' }] };
  const snapshot = (one, many) => ({ field: 'customFields', value: [
    { _id: single, value: one }, { _id: multi, value: many }, { _id: foreign, value: one },
  ] });
  try {
    db.insertMany('customFields', [
      { _id: single, boardIds: [boardId], name: 'Stage', type: 'dropdown', settings },
      { _id: multi, boardIds: [boardId], name: 'Tags', type: 'dropdownMultiSelect', settings },
      { _id: foreign, boardIds: [db.uid('board')], name: 'Private field', type: 'dropdown', settings },
    ]);
    db.insertOne('changeHistory', { _id: id, boardId, entityType: 'card', entityId: cardId, cardId,
      group: 'customFields', changeType: 'edited', userId: user.id, createdAt: new Date(),
      previousContent: snapshot('a', []), newContent: snapshot('b', ['b', 'gone', 'a']) });
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const summary = page.locator(`.js-history-row[data-id="${id}"] .history-content`);
    await expect(summary).toHaveText('Stage: First <A> → Second & last; Tags: — → Second & last, gone, First <A>');
    db.updateOne('customFields', { _id: single }, { $set: { 'settings.dropdownItems': [{ _id: 'a', name: 'Renamed' }] } });
    await page.reload();
    await expect(summary).toContainText('Stage: Renamed → b');
  } finally {
    db.deleteOne('changeHistory', { _id: id });
    db.deleteMany('customFields', { _id: { $in: [single, multi, foreign] } });
  }
});

test('History formats custom dates, currency and checkboxes without losing zero or false', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId });
  const date = db.uid('field'), cost = db.uid('field'), paid = db.uid('field');
  const id = db.uid('history');
  const snapshot = (when, amount, checked) => ({ field: 'customFields', value: [
    { _id: date, value: when }, { _id: cost, value: amount }, { _id: paid, value: checked },
  ] });
  try {
    db.updateOne('boards', { _id: boardId }, { $set: { dateFormatOverride: true, dateFormat: 'DD-MM-YYYY-date-only' } });
    db.insertMany('customFields', [
      { _id: date, boardIds: [boardId], name: 'Invoice', type: 'date' },
      { _id: cost, boardIds: [boardId], name: 'Fee', type: 'currency', settings: { currencyCode: 'EUR' } },
      { _id: paid, boardIds: [boardId], name: 'Paid', type: 'checkbox' },
    ]);
    db.insertOne('changeHistory', { _id: id, boardId, entityType: 'card', entityId: cardId, cardId,
      group: 'customFields', changeType: 'edited', userId: user.id, createdAt: new Date(),
      previousContent: snapshot(Date.UTC(2027, 0, 15, 12), 0, false),
      newContent: snapshot('2027-02-20T12:00:00Z', 12.5, true) });
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const summary = page.locator(`.js-history-row[data-id="${id}"] .history-content`);
    await expect(summary).toHaveText('Invoice: 15-01-2027 → 20-02-2027; Fee: 0 EUR → 12.5 EUR; Paid: No → Yes');
    db.updateOne('changeHistory', { _id: id }, { $set: { newContent: snapshot(null, null, null) } });
    await page.reload();
    await expect(summary).toHaveText('Invoice: 15-01-2027 → —; Fee: 0 EUR → —; Paid: No → —');
  } finally {
    db.deleteOne('changeHistory', { _id: id });
    db.deleteMany('customFields', { _id: { $in: [date, cost, paid] } });
    db.updateOne('boards', { _id: boardId }, { $unset: { dateFormatOverride: '', dateFormat: '' } });
  }
});

test('History renders String Template inputs without borrowing current titles', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId });
  const field = db.uid('field'), id = db.uid('history');
  const snapshot = value => ({ field: 'customFields', value: [{ _id: field, value }] });
  try {
    db.insertOne('customFields', { _id: field, boardIds: [boardId], name: 'Codes', type: 'stringtemplate',
      settings: { stringtemplateFormat: '#%{value}', stringtemplateSeparator: ' / ' } });
    db.insertOne('changeHistory', { _id: id, boardId, entityType: 'card', entityId: cardId, cardId,
      group: 'customFields', changeType: 'edited', userId: user.id, createdAt: new Date(),
      previousContent: snapshot(['A 1']), newContent: snapshot(['<B>', 'C']) });
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const summary = page.locator(`.js-history-row[data-id="${id}"] .history-content`);
    await expect(summary).toHaveText('Codes: #A 1 → #<B> / #C');
    db.updateOne('customFields', { _id: field }, { $set: { 'settings.stringtemplateFormat': '%{card.title}/%{value|urlencode}' } });
    await page.reload();
    await expect(summary).toHaveText('Codes: %{card.title}/A%201 → %{card.title}/%3CB%3E / %{card.title}/C');
    db.updateOne('changeHistory', { _id: id }, { $set: { newContent: snapshot([]) } });
    await page.reload();
    await expect(summary).toHaveText('Codes: %{card.title}/A%201 → —');
    db.updateOne('customFields', { _id: field }, { $set: { 'settings.stringtemplateFormat': 'Fixed' } });
    db.updateOne('changeHistory', { _id: id }, { $set: { newContent: snapshot(['D']) } });
    await page.reload();
    await expect(summary).toHaveText('Codes: ["A 1"] → ["D"]');
  } finally {
    db.deleteOne('changeHistory', { _id: id });
    db.deleteOne('customFields', { _id: field });
  }
});
