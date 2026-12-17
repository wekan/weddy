'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithToken } = require('../tests/playwright/helpers/auth');
const db = require('../tests/playwright/helpers/db');

async function updateWithRevision(request, path, token, data) {
  const headers = { Authorization: `Bearer ${token}` };
  const current = await request.get(path, { headers });
  expect(current.status()).toBe(200);
  const etag = current.headers().etag;
  expect(etag).toBeTruthy();
  return request.put(path, { headers: { ...headers, 'If-Match': etag }, data });
}

async function rejectStaleReplay(page, boardId, cardId, field, method, key, expected, newer) {
  const selector = { _id: cardId };
  db.updateOne('cards', selector, { $set: { [field]: newer } });
  const result = await page.request.post(`/_methods/changeHistory.${method}`, { data: [boardId] });
  const blocked = await result.json();
  if (blocked.error) expect(blocked.error).toBe('history-conflict');
  else expect(blocked.result[key]).toBe(false);
  const current = db.findOne('cards', selector)[field];
  if (newer instanceof Date) expect(new Date(current).getTime()).toBe(newer.getTime());
  else expect(current).toEqual(newer);
  db.updateOne('cards', selector, expected === null ? { $unset: { [field]: '' } } : { $set: { [field]: expected } });
}

async function checkTextReplay(page, boardId, collection, entityId, field, before, after) {
  const selector = { _id: entityId };
  const read = () => db.findOne(collection, selector)[field] ?? '';
  const newer = field === 'color' ? '#00ff00' : 'Newer text';
  for (const [method, key, expected, target] of [
    ['undoLast', 'undone', after, before],
    ['redoLast', 'redone', before, after],
  ]) {
    const replay = async () => {
      const response = await page.request.post(`/_methods/changeHistory.${method}`, { data: [boardId] });
      return response.json();
    };
    db.updateOne(collection, selector, { $set: { [field]: newer } });
    const blocked = await replay();
    if (blocked.error) expect(blocked.error).toBe('history-conflict');
    else expect(blocked.result[key]).toBe(false);
    expect(read()).toBe(newer);
    db.updateOne(collection, selector, { $set: { [field]: expected } });
    expect(await replay()).toMatchObject({ result: { [key]: true } });
    expect(read()).toBe(target);
  }
}

for (const [entityType, collection, field, firstValue, secondValue] of [
  ['list', 'lists', 'title', 'Review <first>', 'Review final'],
  ['card', 'cards', 'title', 'Review <first>', 'Review final'],
  ['card', 'cards', 'description', 'Draft <notes>', 'Final notes'],
  ['swimlane', 'swimlanes', 'title', 'Review <first>', 'Review final'],
  ['list', 'lists', 'color', 'red', '#00aaff'],
  ['card', 'cards', 'color', 'red', 'blue'],
]) {
  test(`History shows and restores ${entityType} ${field} values changed through REST`, async ({ page, board, user }) => {
    const boardId = board.boardId;
    const { _id: entityId, listId, [field]: originalValue } = db.findOne(collection, { boardId });
    const scope = { boardId, entityId, entityType, 'newContent.field': field };
    const path = entityType === 'card' ? `lists/${listId}/cards` : collection;
    try {
      for (const value of [firstValue, secondValue]) {
        const response = await updateWithRevision(page.request, `/api/boards/${boardId}/${path}/${entityId}`, user.token, { [field]: value });
        expect(response.status()).toBe(200);
      }

      const first = db.findOne('changeHistory', { ...scope, 'newContent.value': firstValue });
      const second = db.findOne('changeHistory', { ...scope, 'newContent.value': secondValue });
      expect(first?.previousContent?.value ?? '').toBe(originalValue ?? '');
      expect(second?.previousContent.value).toBe(firstValue);

      await loginWithToken(page, user.id, user.token);
      await checkTextReplay(page, boardId, collection, entityId, field, firstValue, secondValue);
      await page.goto(`/b/${boardId}/history?${entityType}=${entityId}`);
      const row = id => page.locator(`.js-history-row[data-id="${id}"]`);
      await expect(row(first._id).locator('.history-content'))
        .toHaveText(['color', 'description'].includes(field) ? `${originalValue || '—'} → ${firstValue}` :
          originalValue ? `${originalValue} → ${firstValue}` : firstValue);
      await expect(row(second._id).locator('.history-content'))
        .toHaveText(`${firstValue} → ${secondValue}`);
      await row(first._id).locator('.js-history-select').check();
      await page.locator('.js-history-restore').click();

      await expect.poll(() => db.findOne(collection, { _id: entityId })[field]).toBe(firstValue);
      await expect.poll(() => db.findOne('changeHistory', { ...scope, restoredFromId: first._id }))
        .toMatchObject({ changeType: 'restored', newContent: { field, value: firstValue } });
      if (entityType === 'list' && field === 'color') {
        const url = `/api/boards/${boardId}/${path}/${entityId}`;
        const invalid = await updateWithRevision(page.request, url, user.token, { color: false });
        expect(invalid.status()).toBe(400);
        expect(db.findOne(collection, { _id: entityId }).color).toBe(firstValue);
        const renamed = await updateWithRevision(page.request, url, user.token, { color: null, title: 'Color unchanged' });
        expect(renamed.status()).toBe(200);
        expect(db.findOne(collection, { _id: entityId }).color).toBe(firstValue);
      }
      if (field === 'color' || field === 'description') {
        const response = await updateWithRevision(page.request, `/api/boards/${boardId}/${path}/${entityId}`, user.token, { [field]: '' });
        expect(response.status()).toBe(200);
        const cleared = db.findOne('changeHistory', { ...scope, 'newContent.value': '' });
        expect(cleared?.previousContent.value).toBe(firstValue);
        if (entityType === 'list') {
          const repeated = await updateWithRevision(page.request, `/api/boards/${boardId}/${path}/${entityId}`, user.token, { color: '' });
          expect(repeated.status()).toBe(200);
          expect(db.find('changeHistory', { ...scope, 'newContent.value': '' }).map(row => row._id)).toEqual([cleared._id]);
        }
        await checkTextReplay(page, boardId, collection, entityId, field, firstValue, '');
        await page.reload();
        await expect(row(cleared._id).locator('.history-content')).toHaveText(`${firstValue} → —`);
        await row(first._id).locator('.js-history-select').check();
        await page.locator('.js-history-restore').click();
        await expect.poll(() => db.findOne(collection, { _id: entityId })[field]).toBe(firstValue);
        await row(cleared._id).locator('.js-history-select').check();
        await page.locator('.js-history-restore').click();
        await expect.poll(() => db.findOne(collection, { _id: entityId })[field] ?? '').toBe('');
        await expect.poll(() => db.findOne('changeHistory', { ...scope, restoredFromId: cleared._id }))
          .toMatchObject({ changeType: 'restored', newContent: { field, value: '' } });
      }
    } finally {
      db.deleteMany('changeHistory', scope);
    }
  });
}

test('Board History restores card, list and swimlane titles together only within scope', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId });
  const targets = [
    ['card', card._id, `lists/${card.listId}/cards`],
    ['list', card.listId, 'lists'],
    ['swimlane', db.findOne('swimlanes', { boardId })._id, 'swimlanes'],
  ];
  const sources = [];
  const row = id => page.locator(`.js-history-row[data-id="${id}"]`);
  try {
    for (const [entityType, entityId, path] of targets) {
      const scope = { boardId, entityType, entityId, 'newContent.field': 'title' };
      const earlier = `Earlier <${entityType}>`;
      const later = `Current ${entityType}`;
      for (const title of [earlier, later]) {
        const response = await updateWithRevision(page.request,
          `/api/boards/${boardId}/${path}/${entityId}`, user.token, { title });
        expect(response.status()).toBe(200);
      }
      const source = db.findOne('changeHistory', { ...scope, 'newContent.value': earlier });
      sources.push({ scope, earlier, later, id: source._id });
    }

    await page.goto(`/b/${boardId}/history?card=${card._id}`);
    await row(sources[0].id).locator('.js-history-select').check();
    const status = await page.locator('.js-history-restore-form').evaluate(async (form, ids) => {
      const body = new URLSearchParams(new FormData(form));
      for (const id of ids) body.append('id', id);
      return (await fetch(form.action, { method: 'POST', body })).status;
    }, sources.slice(1).map(source => source.id));
    expect(status).toBe(403);
    for (const { scope, later, id } of sources) {
      expect(db.findOne(scope.entityType + 's', { _id: scope.entityId }).title).toBe(later);
      expect(db.find('changeHistory', { ...scope, restoredFromId: id })).toHaveLength(0);
    }

    await page.goto(`/b/${boardId}/history`);
    for (const { id } of sources) await row(id).locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    for (const { scope, earlier, later, id } of sources) {
      await expect.poll(() => db.findOne(scope.entityType + 's', { _id: scope.entityId }).title).toBe(earlier);
      const restored = db.find('changeHistory', { ...scope, restoredFromId: id });
      expect(restored).toMatchObject([{
        changeType: 'restored', restoredByUserId: user.id,
        previousContent: { field: 'title', value: later },
        newContent: { field: 'title', value: earlier },
      }]);
      await expect(row(restored[0]._id).locator('.history-content')).toHaveText(`${later} → ${earlier}`);
    }

    // Each restored row is one undo step. Check the entire board after
    // every step so a replay cannot silently change a sibling entity.
    const expected = sources.map(source => source.earlier);
    for (const [method, key, order, value] of [
      ['undoLast', 'undone', [2, 1, 0], 'later'],
      ['redoLast', 'redone', [0, 1, 2], 'earlier'],
    ]) {
      for (const index of order) {
        const response = await page.request.post(`/_methods/changeHistory.${method}`, { data: [boardId] });
        expect(response.status()).toBe(200);
        expect(await response.json()).toMatchObject({ result: { [key]: true } });
        expected[index] = sources[index][value];
        expect(sources.map(({ scope }) =>
          db.findOne(scope.entityType + 's', { _id: scope.entityId }).title)).toEqual(expected);
      }
    }
  } finally {
    for (const { scope } of sources) db.deleteMany('changeHistory', scope);
  }
});

test('Card History restores selected fields together and records each displaced value', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId, listId } = db.findOne('cards', { boardId });
  const path = `/api/boards/${boardId}/lists/${listId}/cards/${cardId}`;
  const scope = { boardId, entityType: 'card', entityId: cardId };
  const earlier = { title: 'Review <one>', description: 'First draft', color: 'red' };
  const later = { title: 'Review two', description: 'Second draft', color: 'blue' };
  try {
    for (const data of [earlier, later]) {
      const result = await updateWithRevision(page.request, path, user.token, data);
      expect(result.status()).toBe(200);
    }
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const row = id => page.locator(`.js-history-row[data-id="${id}"]`);
    const selected = [];
    for (const field of ['title', 'description']) {
      const source = db.findOne('changeHistory', {
        ...scope, 'newContent.field': field, 'newContent.value': earlier[field],
      });
      expect(source).toBeTruthy();
      await row(source._id).locator('.js-history-select').check();
      selected.push([field, source._id]);
    }
    const status = await page.locator('.js-history-restore-form').evaluate(async form => {
      const body = new URLSearchParams(new FormData(form));
      body.append('id', 'MissingHistoryRow');
      return (await fetch(form.action, { method: 'POST', body })).status;
    });
    expect(status).toBe(403);
    expect(db.findOne('cards', { _id: cardId })).toMatchObject(later);
    expect(db.find('changeHistory', { ...scope, changeType: 'restored' })).toHaveLength(0);

    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('cards', { _id: cardId }))
      .toMatchObject({ ...earlier, color: later.color });
    for (const [field, restoredFromId] of selected) {
      const filter = { ...scope, restoredFromId };
      await expect.poll(() => db.findOne('changeHistory', filter)).toMatchObject({
        changeType: 'restored', restoredByUserId: user.id,
        previousContent: { field, value: later[field] },
        newContent: { field, value: earlier[field] },
      });
      const restored = db.findOne('changeHistory', filter);
      await expect(row(restored._id).locator('.history-content'))
        .toHaveText(`${later[field]} → ${earlier[field]}`);
    }
    expect(db.find('changeHistory', { ...scope, changeType: 'restored', 'newContent.field': 'color' })).toHaveLength(0);
  } finally {
    db.deleteMany('changeHistory', scope);
  }
});

test('Card History restores selected revisions oldest first and ignores duplicate IDs', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId, listId } = db.findOne('cards', { boardId });
  const path = `/api/boards/${boardId}/lists/${listId}/cards/${cardId}`;
  const scope = { boardId, entityId: cardId, entityType: 'card', 'newContent.field': 'title' };
  try {
    const ids = [];
    for (const title of ['First version', 'Second version', 'Current version']) {
      const result = await updateWithRevision(page.request, path, user.token, { title });
      expect(result.status()).toBe(200);
      ids.push(db.findOne('changeHistory', { ...scope, 'newContent.value': title })._id);
    }
    const [first, second] = ids;
    const response = await page.request.post('/_methods/changeHistory.restore', {
      data: [[second, first, first]],
    });
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ result: { restored: 2, skipped: 0 } });
    expect(db.findOne('cards', { _id: cardId }).title).toBe('Second version');
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    for (const [source, before, after] of [
      [first, 'Current version', 'First version'],
      [second, 'First version', 'Second version'],
    ]) {
      const restored = db.findOne('changeHistory', { ...scope, restoredFromId: source });
      expect(restored.previousContent.value).toBe(before);
      await expect(page.locator(`.js-history-row[data-id="${restored._id}"] .history-content`))
        .toHaveText(`${before} → ${after}`);
    }
    for (const [method, key, title] of [
      ['undoLast', 'undone', 'First version'],
      ['undoLast', 'undone', 'Current version'],
      ['redoLast', 'redone', 'First version'],
      ['redoLast', 'redone', 'Second version'],
    ]) {
      const replay = await page.request.post(`/_methods/changeHistory.${method}`, { data: [boardId] });
      expect(replay.status()).toBe(200);
      expect(await replay.json()).toMatchObject({ result: { [key]: true } });
      expect(db.findOne('cards', { _id: cardId }).title).toBe(title);
    }
  } finally {
    db.deleteMany('changeHistory', scope);
  }
});

for (const [entityType, field, group, value] of [
  ['card', 'color', 'title', '#00aaff'],
  ['list', 'color', 'title', '#00aaff'],
  ['swimlane', 'color', 'title', '#00aaff'],
  ['card', 'description', 'description', 'Draft <one> & notes'],
  ['comment', 'text', 'comments', 'Review <two> & reply'],
]) {
  test(`History shows one-sided ${entityType} ${field} changes`, async ({ boardPage: page, board, user }) => {
    const { boardId } = board;
    const cardId = db.findOne('cards', { boardId })._id;
    const entityId = entityType === 'comment' ? db.uid('comment') : db.findOne(entityType + 's', { boardId })._id;
    const content = { field, value };
    const rows = [];
    try {
      if (entityType === 'comment') {
        db.insertOne('card_comments', { _id: entityId, boardId, cardId, userId: user.id, text: value, createdAt: new Date() });
      }
      for (const [changeType, previousContent, newContent, summary] of [
        ['added', null, content, `— → ${value}`],
        ['removed', content, null, `${value} → —`],
        ['edited', null, content, value],
        ['edited', content, null, value],
      ]) {
        const _id = db.uid('field-history');
        db.insertOne('changeHistory', {
          _id, boardId, entityType, entityId, userId: user.id,
          ...(entityType === 'card' ? { cardId: entityId } : entityType === 'comment' ? { cardId } : {}),
          group, changeType, createdAt: new Date(), previousContent, newContent,
        });
        rows.push({ _id, summary });
      }
      const filter = entityType === 'comment' ? `card=${cardId}` : `${entityType}=${entityId}`;
      await page.goto(`/b/${boardId}/history?${filter}`);
      for (const { _id, summary } of rows) {
        await expect(page.locator(`.js-history-row[data-id="${_id}"] .history-content`)).toHaveText(summary);
      }
    } finally {
      if (entityType === 'comment') db.deleteOne('card_comments', { _id: entityId });
      db.deleteMany('changeHistory', { boardId, _id: { $in: rows.map(row => row._id) } });
    }
  });
}

test('History restores a swimlane color changed from the board', async ({ page, board, user }) => {
  const boardId = board.boardId;
  const { _id: entityId } = db.findOne('swimlanes', { boardId });
  const scope = { boardId, entityId, entityType: 'swimlane', 'newContent.field': 'color' };
  const color = '#00aaff';
  try {
    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/${board.slug}`);
    const menu = page.locator(`.js-open-swimlane-menu[data-swimlane="${entityId}"]`);
    const form = page.locator('.js-pop-over .js-swimlane-color-form');
    await menu.click();
    await form.locator('input[type="color"]').fill(color);
    await form.getByRole('button', { name: 'Apply', exact: true }).click();
    await expect.poll(() => db.findOne('swimlanes', { _id: entityId }).color).toBe(color);
    const recorded = db.findOne('changeHistory', { ...scope, 'newContent.value': color });
    expect(recorded).not.toBeNull();

    await page.goto(`/b/${boardId}/${board.slug}`);
    const header = page.locator(`.js-swimlane-header[data-swimlane="${entityId}"]`);
    await expect(header).toHaveCSS('border-inline-start-color', 'rgb(0, 170, 255)');
    await menu.click();
    await expect(form.locator('input[type="color"]')).toHaveValue(color);
    await form.locator('button[name="clear"]').click();
    await expect.poll(() => db.findOne('swimlanes', { _id: entityId }).color).toBe('');

    await checkTextReplay(page, boardId, 'swimlanes', entityId, 'color', color, '');
    await page.goto(`/b/${boardId}/history?swimlane=${entityId}`);
    const row = page.locator(`.js-history-row[data-id="${recorded._id}"]`);
    await expect(row.locator('.history-content')).toHaveText(`— → ${color}`);
    await row.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('swimlanes', { _id: entityId }).color).toBe(color);
    await expect.poll(() => db.findOne('changeHistory', { ...scope, restoredFromId: recorded._id }))
      .toMatchObject({ changeType: 'restored', newContent: { field: 'color', value: color } });
  } finally {
    db.deleteMany('changeHistory', scope);
  }
});

for (const [field, label] of [['receivedAt', 'Received'], ['startAt', 'Start'], ['dueAt', 'Due'], ['endAt', 'End']]) {
  test(`History shows when a card ${label} date is set, changed, cleared and restored`, async ({ boardPage: page, board, user }) => {
    const { _id: cardId, listId, title } = db.findOne('cards', { boardId: board.boardId });
    const url = `/api/boards/${board.boardId}/lists/${listId}/cards/${cardId}`;
    const [first, second] = ['2027-01-02T10:00:00.123Z', '2027-02-03T11:00:00.987Z'];
    const readDate = () => {
      const value = db.findOne('cards', { _id: cardId })[field];
      return value == null ? null : new Date(value).toISOString();
    };
    const setDate = async (date, input = date) => {
      const response = await updateWithRevision(page.request, url, user.token, { [field]: input });
      expect(response.ok()).toBe(true);
      await expect.poll(readDate).toBe(date);
    };
    const replayDate = async (before, after) => {
      for (const [method, key, date] of [['undoLast', 'undone', before], ['redoLast', 'redone', after]]) {
        const expected = method === 'undoLast' ? after : before;
        await rejectStaleReplay(page, board.boardId, cardId, field, method, key,
          expected === null ? null : new Date(expected), new Date('2028-03-04T10:00:00.654Z'));
        const response = await page.request.post(`/_methods/changeHistory.${method}`, { data: [board.boardId] });
        expect(response.status()).toBe(200);
        expect(await response.json()).toMatchObject({ result: { [key]: true } });
        await expect.poll(readDate).toBe(date);
      }
    };
    await setDate(first, '2027-01-02T12:30:00.123+02:30');
    const scope = { boardId: board.boardId, cardId, group: 'dates' };
    const originalRows = db.find('changeHistory', scope).map(row => row._id).sort();
    expect(originalRows).toHaveLength(1);
    await setDate(first, '2027-01-02T05:00:00.123-05:00');
    expect(db.find('changeHistory', scope).map(row => row._id).sort()).toEqual(originalRows);
    const invalid = await updateWithRevision(page.request, url, user.token, {
      title: 'Rejected date update', [field]: 'not-a-date',
    });
    expect(invalid.status()).toBe(400);
    expect(db.findOne('cards', { _id: cardId }).title).toBe(title);
    expect(db.findOne('changeHistory', { boardId: board.boardId, entityId: cardId,
      'newContent.field': 'title', 'newContent.value': 'Rejected date update' })).toBeNull();
    expect(readDate()).toBe(first);
    expect(db.find('changeHistory', scope).map(row => row._id).sort()).toEqual(originalRows);
    await replayDate(null, first);
    const headers = { Authorization: `Bearer ${user.token}` };
    const before = await page.request.get(url, { headers });
    expect(before.status()).toBe(200);
    const staleRevision = before.headers().etag;
    expect(staleRevision).toBeTruthy();
    await setDate(second, '2027-02-03T06:00:00.987-05:00');
    const changedRows = db.find('changeHistory', scope).map(row => row._id).sort();
    const stale = await page.request.put(url, {
      headers: { ...headers, 'If-Match': staleRevision }, data: { [field]: '2027-05-06T14:00:00.456Z' },
    });
    expect(stale.status()).toBe(412);
    expect(readDate()).toBe(second);
    expect(db.find('changeHistory', scope).map(row => row._id).sort()).toEqual(changedRows);
    await replayDate(first, second);
    const combined = await updateWithRevision(page.request, url, user.token, {
      title: 'Date review', [field]: '2027-03-04T10:00:00.456Z',
    });
    expect(combined.status()).toBe(200);
    expect(readDate()).toBe('2027-03-04T10:00:00.456Z');
    expect(db.findOne('cards', { _id: cardId }).title).toBe('Date review');
    await setDate(second);
    await setDate(null);
    await replayDate(second, null);
    await page.goto(`/b/${board.boardId}/history?card=${cardId}`);
    const dated = db.findOne('changeHistory', { ...scope, changeType: 'added', 'newContent.field': field, 'newContent.value': Date.parse(first) });
    const edited = db.findOne('changeHistory', { ...scope, changeType: 'edited', 'newContent.field': field, 'newContent.value': Date.parse(second) });
    const cleared = db.findOne('changeHistory', { ...scope, changeType: 'removed', 'previousContent.field': field, 'previousContent.value': Date.parse(second) });
    expect(dated?.newContent.isDate).toBe(true);
    for (const [entry, text] of [[dated, /— → .+/], [edited, /[^—]+ → [^—]+/], [cleared, /.+ → —/]]) {
      expect(entry).toBeTruthy();
      const row = page.locator(`.js-history-row[data-id="${entry._id}"]`);
      await expect(row.locator('.history-group')).toHaveText(label);
      await expect(row.locator('.history-content')).toHaveText(text);
    }
    await page.locator(`.js-history-row[data-id="${dated._id}"] .js-history-select`).check();
    await page.locator('.js-history-restore').click();
    await expect.poll(readDate).toBe(first);
    expect(db.findOne('cards', { _id: cardId }).title).toBe('Date review');
    await expect.poll(() => db.findOne('changeHistory', { ...scope, restoredFromId: dated._id }))
      .toMatchObject({ changeType: 'restored', newContent: dated.newContent });
    const titleRow = db.findOne('changeHistory', { boardId: board.boardId, entityId: cardId,
      'newContent.field': 'title', 'newContent.value': 'Date review' });
    expect(titleRow).toBeTruthy();
    const rename = await updateWithRevision(page.request, url, user.token, { title: 'Later title' });
    expect(rename.status()).toBe(200);
    await page.reload();
    await page.locator(`.js-history-row[data-id="${titleRow._id}"] .js-history-select`).check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('cards', { _id: cardId }).title).toBe('Date review');
    expect(readDate()).toBe(first);
    await page.locator(`.js-history-row[data-id="${cleared._id}"] .js-history-select`).check();
    await page.locator('.js-history-restore').click();
    await expect.poll(readDate).toBe(second);
    expect(db.findOne('cards', { _id: cardId }).title).toBe('Date review');
    await expect.poll(() => db.findOne('changeHistory', { ...scope, restoredFromId: cleared._id }))
      .toMatchObject({
        changeType: 'restored',
        previousContent: { field, value: Date.parse(first), isDate: true },
        newContent: { field, value: Date.parse(second), isDate: true },
      });
  });
}

for (const field of ['members', 'assignees', 'labelIds']) {
  test(`History shows and restores card ${field === 'labelIds' ? 'labels' : field}`, async ({ boardPage: page, board, user }) => {
    const { boardId } = board;
    const { _id: cardId, listId } = db.findOne('cards', { boardId });
    const label = { _id: db.uid('history-label'), name: 'Ready to review', color: 'blue' };
    if (field === 'labelIds') db.updateOne('boards', { _id: boardId }, { $push: { labels: label } });
    const id = field === 'labelIds' ? label._id : user.id;
    const name = field === 'labelIds' ? label.name : db.findOne('users', { _id: user.id }).username;
    const path = `/api/boards/${boardId}/lists/${listId}/cards/${cardId}`;
    const scope = { boardId, cardId, 'newContent.field': field };
    for (const value of [[id], []]) {
      const response = await updateWithRevision(page.request, path, user.token, { [field]: value });
      expect(response.ok()).toBe(true);
    }

    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const rows = db.find('changeHistory', scope);
    const added = rows.find(row => row.newContent.value.includes(id));
    const removed = rows.find(row => row.newContent.value.length === 0);
    expect(added).toBeTruthy();
    expect(removed).toBeTruthy();
    for (const [method, key, expected, target] of [
      ['undoLast', 'undone', [], [id]], ['redoLast', 'redone', [id], []],
    ]) {
      await rejectStaleReplay(page, boardId, cardId, field, method, key, expected, target);
      const response = await page.request.post(`/_methods/changeHistory.${method}`, { data: [boardId] });
      expect(await response.json()).toMatchObject({ result: { [key]: true } });
      expect(db.findOne('cards', { _id: cardId })[field]).toEqual(target);
    }
    for (const [entry, summary] of [[added, `— → ${name}`], [removed, `${name} → —`]]) {
      const row = page.locator(`.js-history-row[data-id="${entry._id}"]`);
      await expect(row.locator('.history-content')).toHaveText(summary);
      await row.locator('.js-history-select').check();
      await page.locator('.js-history-restore').click();
      await expect.poll(() => db.findOne('cards', { _id: cardId })[field]).toEqual(entry.newContent.value);
      await expect.poll(() => db.findOne('changeHistory', { ...scope, restoredFromId: entry._id }))
        .toMatchObject({ changeType: 'restored', newContent: entry.newContent });
    }
  });
}

for (const [label, field, input] of [
  ['overtime', 'isOvertime', 'isOverTime'],
  ['due completion', 'dueComplete', 'dueComplete'],
]) {
  test(`Card History shows and restores ${label} changes`, async ({ boardPage: page, board, user }) => {
    const { _id: cardId, listId } = db.findOne('cards', { boardId: board.boardId });
    const rows = { boardId: board.boardId, cardId, 'newContent.field': field };
    const path = `/api/boards/${board.boardId}/lists/${listId}/cards/${cardId}`;
    db.updateOne('cards', { _id: cardId }, { $set: { [field]: false } });
    try {
      for (const value of [true, false]) {
        const result = await updateWithRevision(page.request, path, user.token, { [input]: value });
        expect(result.ok()).toBe(true);
      }
      const enabled = db.findOne('changeHistory', { ...rows, 'newContent.value': true });
      const disabled = db.findOne('changeHistory', { ...rows, 'newContent.value': false });
      expect(enabled?.previousContent.value).toBe(false);
      expect(disabled?.previousContent.value).toBe(true);
      const readValue = () => db.findOne('cards', { _id: cardId })[field];
      for (const [method, key, value] of [['undoLast', 'undone', true], ['redoLast', 'redone', false]]) {
        await rejectStaleReplay(page, board.boardId, cardId, field, method, key, !value, value);
        const response = await page.request.post(`/_methods/changeHistory.${method}`, { data: [board.boardId] });
        expect(response.status()).toBe(200);
        expect(await response.json()).toMatchObject({ result: { [key]: true } });
        await expect.poll(readValue).toBe(value);
      }
      await page.goto(`/b/${board.boardId}/history?card=${cardId}`);
      const row = id => page.locator(`.js-history-row[data-id="${id}"]`);
      await expect(row(enabled._id).locator('.history-content')).toHaveText('No → Yes');
      await expect(row(disabled._id).locator('.history-content')).toHaveText('Yes → No');
      for (const [entry, value] of [[enabled, true], [disabled, false]]) {
        await row(entry._id).locator('.js-history-select').check();
        await page.locator('.js-history-restore').click();
        await expect.poll(readValue).toBe(value);
      }
    } finally {
      db.deleteMany('changeHistory', rows);
    }
  });
}

test('History back arrow follows the page direction', async ({ boardPage: page, board, user }) => {
  for (const [language, direction, transform] of [['ar', 'rtl', 'matrix(-1, 0, 0, 1, 0, 0)'], ['en', 'ltr', 'none']]) {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': language } });
    await page.goto(`/b/${board.boardId}/history`);
    await expect(page.locator('html')).toHaveCSS('direction', direction);
    const back = page.locator('.js-history-back');
    const arrow = back.locator('.history-back-arrow');
    await expect(back).toBeVisible();
    await expect(arrow).toHaveAttribute('aria-hidden', 'true');
    await expect(arrow).toHaveCSS('transform', transform);
    await back.click();
    await expect(page.locator('.board-wrapper')).toBeVisible();
  }
});

test('Card History restores fractional spent time and zero from selected rows', async ({ boardPage: page, board, user }) => {
  const { _id: cardId, listId } = db.findOne('cards', { boardId: board.boardId });
  const path = `/api/boards/${board.boardId}/lists/${listId}/cards/${cardId}`;
  const hours = 1.2345678901234567;
  const scope = { boardId: board.boardId, cardId, 'newContent.field': 'spentTime' };
  const entries = [];
  for (const spentTime of [hours, 0]) {
    const response = await updateWithRevision(page.request, path, user.token, { spentTime });
    expect(response.ok()).toBe(true);
    const entry = db.findOne('changeHistory', { ...scope, 'newContent.value': spentTime });
    expect(entry?.newContent.value).toBe(spentTime);
    entries.push(entry);
  }

  for (const [method, key, expected, target] of [
    ['undoLast', 'undone', 0, hours], ['redoLast', 'redone', hours, 0],
  ]) {
    await rejectStaleReplay(page, board.boardId, cardId, 'spentTime', method, key, expected, 7.25);
    const response = await page.request.post(`/_methods/changeHistory.${method}`, { data: [board.boardId] });
    expect(await response.json()).toMatchObject({ result: { [key]: true } });
    expect(db.findOne('cards', { _id: cardId }).spentTime).toBe(target);
  }

  await page.goto(`/b/${board.boardId}/history?card=${cardId}`);
  const row = id => page.locator(`.js-history-row[data-id="${id}"]`);
  await expect(row(entries[1]._id).locator('.history-content')).toHaveText(`${hours} → 0`);
  for (const entry of entries) {
    await row(entry._id).locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('cards', { _id: cardId }).spentTime).toBe(entry.newContent.value);
    await expect.poll(() => db.findOne('changeHistory', { ...scope, restoredFromId: entry._id }))
      .toMatchObject({ changeType: 'restored', newContent: entry.newContent });
  }
});

for (const entityType of ['card', 'list', 'swimlane']) {
  test(`History replays a one-sided ${entityType} archive flag`, async ({ boardPage: page, board, user }) => {
    const { boardId } = board;
    const collection = entityType + 's';
    const { _id: entityId } = db.findOne(collection, { boardId });
    const selector = { _id: entityId };
    const snapshot = { field: 'archived', value: true };
    for (const changeType of ['added', 'removed']) {
      const added = changeType === 'added';
      const _id = db.uid('archive-history');
      db.insertOne('changeHistory', {
        _id, boardId, entityId, entityType, ...(entityType === 'card' ? { cardId: entityId } : {}),
        group: 'lifecycle', changeType, createdAt: new Date(), undone: false, userId: user.id,
        previousContent: added ? null : snapshot, newContent: added ? snapshot : null,
      });
      try {
        for (const [method, key, archived] of [['undoLast', 'undone', added], ['redoLast', 'redone', !added]]) {
          const replay = async () => (await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] })).json();
          db.updateOne(collection, selector, { $set: { archived: !archived } });
          const blocked = await replay();
          if (blocked.error) expect(blocked.error).toBe('history-conflict');
          else expect(blocked.result[key]).toBe(false);
          expect(db.findOne(collection, selector).archived).toBe(!archived);
          db.updateOne(collection, selector, archived ? { $set: { archived: true } } : { $unset: { archived: '' } });
          expect(await replay()).toMatchObject({ result: { [key]: true } });
          const current = db.findOne(collection, selector);
          expect(current.archived).toBe(!archived);
          expect(current.archivedAt != null).toBe(!archived);
        }
      } finally {
        db.deleteMany('changeHistory', { boardId, _id });
      }
    }
  });
}

for (const [entityType, collection] of [['list', 'lists'], ['swimlane', 'swimlanes']]) {
  test(`History shows ${entityType} deletion timestamp transitions`, async ({ page, board, user }) => {
    const { boardId } = board;
    const { _id: entityId } = db.findOne(collection, { boardId });
    const removed = { field: 'deletedAt', value: Date.parse('2026-10-01T10:20:00Z'), isDate: true };
    const active = { field: 'deletedAt', value: null };
    const rows = [
      { _id: db.uid('container-deletion-history'), previousContent: active, newContent: removed,
        label: 'Removed', summary: /^— → .+$/ },
      { _id: db.uid('container-restoration-history'), previousContent: removed, newContent: active,
        label: 'Restored', summary: /^.+ → —$/ },
    ];
    try {
      for (const { _id, previousContent, newContent } of rows) {
        db.insertOne('changeHistory', {
          _id, boardId, entityId, entityType, userId: user.id,
          group: 'lifecycle', changeType: 'edited', createdAt: new Date(), previousContent, newContent,
        });
      }
      await loginWithToken(page, user.id, user.token);
      await page.goto(`/b/${boardId}/history?${entityType}=${entityId}`);
      for (const { _id, label, summary } of rows) {
        const row = page.locator(`.js-history-row[data-id="${_id}"]`);
        await expect(row.locator('.history-content')).toHaveText(summary);
        await expect(row.locator('.history-group')).toHaveText(label);
      }
    } finally {
      db.deleteMany('changeHistory', { boardId, _id: { $in: rows.map(row => row._id) } });
    }
  });
}

test('History translates recurring card and checklist intervals', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId });
  const rows = [];
  try {
    for (const [entityType, before, after, summary] of [
      ['card', 'daily', 'weekly', 'Daily → Weekly'],
      ['card', 'monthly', 'none', 'Monthly → Off (do not recur automatically)'],
      ['card', 'weekly', 'weekly', 'Weekly'],
      ['card', null, 'monthly', '— → Monthly'],
      ['checklist', 'daily', 'none', 'Daily → Off (do not reset automatically)'],
      ['checklist', 'weekly', 'weekly', 'Weekly'],
    ]) {
      const _id = db.uid('interval-history');
      const field = entityType === 'card' ? 'recurrenceInterval' : 'resetInterval';
      db.insertOne('changeHistory', {
        _id, boardId, cardId, entityId: cardId, entityType, userId: user.id,
        group: entityType === 'card' ? 'dates' : 'checklists', changeType: 'edited', createdAt: new Date(),
        previousContent: { field, value: before },
        newContent: { field, value: after },
      });
      rows.push({ _id, summary, entityType });
    }
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    for (const { _id, summary, entityType } of rows) {
      await expect(page.locator(`.js-history-row[data-id="${_id}"] .history-group`))
        .toHaveText(entityType === 'card' ? 'Card recurrence' : 'Automatic reset');
      await expect(page.locator(`.js-history-row[data-id="${_id}"] .history-content`)).toHaveText(summary);
    }
  } finally {
    db.deleteMany('changeHistory', { boardId, _id: { $in: rows.map(row => row._id) } });
  }
});

for (const [field, group, value, fallback, newer, alternate] of [
  ['spentTime', 'dates', 0, null, 3.5, 3.5],
  ['isOvertime', 'dates', true, false, true, false],
  ['dueComplete', 'dates', true, false, true, false],
  ['showListOnMinicard', 'title', true, false, true, false],
  ['recurrenceInterval', 'dates', 'weekly', 'none', 'daily', 'monthly'],
]) {
  for (const [changeType, before, after] of [['added', null, value], ['removed', field === 'spentTime' ? 1.25 : value, null]]) {
    test(`History replays one-sided ${field} when ${changeType}`, async ({ boardPage: page, board, user }) => {
      const { boardId } = board;
      const { _id: cardId } = db.findOne('cards', { boardId });
      const snapshot = value => value === null ? null : { field, value };
      const _id = db.uid('card-field-history');
      db.insertOne('changeHistory', {
        _id, boardId, cardId, entityId: cardId, entityType: 'card', userId: user.id,
        group, changeType, createdAt: new Date(), undone: false,
        previousContent: snapshot(before), newContent: snapshot(after),
      });
      try {
        for (const [method, key, expected, target] of [
          ['undoLast', 'undone', after, before], ['redoLast', 'redone', before, after],
        ]) {
          await rejectStaleReplay(page, boardId, cardId, field, method, key, expected, expected === null ? newer : alternate);
          const response = await page.request.post(`/_methods/changeHistory.${method}`, { data: [boardId] });
          expect(await response.json()).toMatchObject({ result: { [key]: true } });
          expect(db.findOne('cards', { _id: cardId })[field] ?? fallback).toBe(target ?? fallback);
        }
      } finally {
        db.deleteMany('changeHistory', { boardId, _id });
      }
    });
  }
}

test('Card History distinguishes cleared spent time from zero', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId });
  const rows = [];
  try {
    for (const [before, after, summary] of [
      [1.25, null, '1.25 → —'], [null, 0, '— → 0'], [0, null, '0 → —'],
      [null, null, '—'], [0, 0, '0'],
    ]) {
      const _id = db.uid('spent-time-history');
      db.insertOne('changeHistory', {
        _id, boardId, cardId, entityId: cardId, entityType: 'card', userId: user.id,
        group: 'dates', changeType: 'edited', createdAt: new Date(),
        previousContent: { field: 'spentTime', value: before },
        newContent: { field: 'spentTime', value: after },
      });
      rows.push({ _id, summary });
    }
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    for (const { _id, summary } of rows) {
      await expect(page.locator(`.js-history-row[data-id="${_id}"] .history-content`)).toHaveText(summary);
    }
  } finally {
    db.deleteMany('changeHistory', { boardId, _id: { $in: rows.map(row => row._id) } });
  }
});

test('Card actions edit recurrence and record each interval in History', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const scope = { boardId, cardId, 'newContent.field': 'recurrenceInterval' };
  try {
    let previous = 'none';
    for (const interval of ['daily', 'weekly', 'monthly', 'none']) {
      await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
      await page.locator('.js-open-card-details-menu').first().click();
      const picker = page.locator('.js-pop-over .js-card-recurrence');
      await expect(picker).toHaveValue(previous);
      await picker.selectOption(interval);
      await expect.poll(() => db.findOne('cards', { _id: cardId }).recurrenceInterval).toBe(interval);
      await expect(picker).toHaveCount(0);
      expect(db.findOne('changeHistory', { ...scope, 'newContent.value': interval }))
        .toMatchObject({ group: 'dates', previousContent: { value: previous } });
      previous = interval;
    }
  } finally {
    db.deleteMany('changeHistory', scope);
  }
});

test('Card recurrence validates edits and supports undo redo and restore', async ({ page, board, user }) => {
  const boardId = board.boardId;
  const { _id: cardId, listId } = db.findOne('cards', { boardId });
  const path = `/api/boards/${boardId}/lists/${listId}/cards/${cardId}`;
  const scope = { boardId, entityId: cardId, entityType: 'card', 'newContent.field': 'recurrenceInterval' };
  try {
    const original = db.findOne('cards', { _id: cardId }).recurrenceInterval;
    const rejected = await updateWithRevision(page.request, path, user.token, { recurrenceInterval: 'yearly' });
    expect(rejected.status()).toBe(400);
    expect(db.findOne('cards', { _id: cardId }).recurrenceInterval).toBe(original);
    expect(db.find('changeHistory', scope)).toHaveLength(0);

    for (const recurrenceInterval of ['weekly', 'none']) {
      const result = await updateWithRevision(page.request, path, user.token, { recurrenceInterval });
      expect(result.status()).toBe(200);
    }
    const first = db.findOne('changeHistory', { ...scope, 'newContent.value': 'weekly' });
    const cleared = db.findOne('changeHistory', { ...scope, 'newContent.value': 'none' });
    expect(first?.group).toBe('dates');
    expect(cleared?.previousContent.value).toBe('weekly');
    await loginWithToken(page, user.id, user.token);
    expect(first.previousContent.value).toBe('none');
    for (const [action, expected] of [['undoLast', 'weekly'], ['redoLast', 'none']]) {
      if (action === 'redoLast') {
        db.updateOne('cards', { _id: cardId }, { $set: { recurrenceInterval: 'daily' } });
        const conflict = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
        const outcome = await conflict.json();
        if (outcome.error) expect(outcome.error).toBe('history-conflict');
        else expect(outcome.result.redone).toBe(false);
        expect(db.findOne('cards', { _id: cardId }).recurrenceInterval).toBe('daily');
        db.updateOne('cards', { _id: cardId }, { $set: { recurrenceInterval: 'weekly' } });
      }
      const response = await page.request.post('/_methods/changeHistory.' + action, { data: [boardId] });
      expect(response.status()).toBe(200);
      await expect.poll(() => db.findOne('cards', { _id: cardId }).recurrenceInterval).toBe(expected);
    }
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const row = id => page.locator(`.js-history-row[data-id="${id}"]`);
    await expect(row(cleared._id).locator('.history-content')).toHaveText('Weekly → Off (do not recur automatically)');
    await row(first._id).locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('cards', { _id: cardId }).recurrenceInterval).toBe('weekly');
    await expect.poll(() => db.findOne('changeHistory', { ...scope, restoredFromId: first._id }))
      .toMatchObject({ changeType: 'restored', newContent: { field: 'recurrenceInterval', value: 'weekly' } });
  } finally {
    db.deleteMany('changeHistory', scope);
  }
});

test('History rejects invalid spent time and restores a valid correction', async ({ page, board, user }) => {
  const boardId = board.boardId;
  const { _id: cardId, listId } = db.findOne('cards', { boardId });
  const path = `/api/boards/${boardId}/lists/${listId}/cards/${cardId}`;
  const scope = { boardId, entityId: cardId, entityType: 'card', 'newContent.field': 'spentTime' };
  try {
    const original = db.findOne('cards', { _id: cardId }).spentTime;
    const rejected = await updateWithRevision(page.request, path, user.token, { spentTime: -1 });
    expect(rejected.status()).toBe(400);
    expect(db.findOne('cards', { _id: cardId }).spentTime).toBe(original);
    expect(db.find('changeHistory', scope)).toHaveLength(0);

    for (const spentTime of [1.5, 0]) {
      const result = await updateWithRevision(page.request, path, user.token, { spentTime });
      expect(result.status()).toBe(200);
    }
    const first = db.findOne('changeHistory', { ...scope, 'newContent.value': 1.5 });
    const cleared = db.findOne('changeHistory', { ...scope, 'newContent.value': 0 });
    expect(first?.group).toBe('dates');
    expect(cleared?.previousContent.value).toBe(1.5);
    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const row = id => page.locator(`.js-history-row[data-id="${id}"]`);
    await expect(row(cleared._id).locator('.history-content')).toHaveText('1.5 → 0');
    await row(first._id).locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('cards', { _id: cardId }).spentTime).toBe(1.5);
    await expect.poll(() => db.findOne('changeHistory', { ...scope, restoredFromId: first._id }))
      .toMatchObject({ changeType: 'restored', newContent: { field: 'spentTime', value: 1.5 } });
  } finally {
    db.deleteMany('changeHistory', scope);
  }
});

test('Card History restores the minicard list-title preference', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  db.updateOne('cards', { _id: cardId }, { $set: { showListOnMinicard: false } });
  const scope = { boardId, cardId, 'newContent.field': 'showListOnMinicard' };
  try {
    for (const enabled of [true, false]) {
      await page.goto(`/b/${boardId}/${board.slug}`);
      const card = page.locator(`.js-minicard[data-card-id="${cardId}"]`);
      await card.locator('.js-open-minicard-details-menu').click();
      await page.locator('.js-pop-over .js-toggle-show-list-on-minicard').click();
      await expect.poll(() => db.findOne('cards', { _id: cardId }).showListOnMinicard).toBe(enabled);
    }
    const enabled = db.findOne('changeHistory', { ...scope, 'newContent.value': true });
    const disabled = db.findOne('changeHistory', { ...scope, 'newContent.value': false });
    expect(enabled?.previousContent.value).toBe(false);
    expect(disabled?.previousContent.value).toBe(true);
    for (const [method, key, value] of [['undoLast', 'undone', true], ['redoLast', 'redone', false]]) {
      await rejectStaleReplay(page, boardId, cardId, 'showListOnMinicard', method, key, !value, value);
      const result = await page.request.post(`/_methods/changeHistory.${method}`, { data: [boardId] });
      expect(result.status()).toBe(200);
      expect(await result.json()).toMatchObject({ result: { [key]: true } });
      await expect.poll(() => db.findOne('cards', { _id: cardId }).showListOnMinicard).toBe(value);
    }
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const row = page.locator(`.js-history-row[data-id="${enabled._id}"]`);
    await expect(row.locator('.history-group')).toHaveText('Show List on Minicard');
    await expect(row.locator('.history-content')).toHaveText('No → Yes');
    await row.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('cards', { _id: cardId }).showListOnMinicard).toBe(true);
    await expect.poll(() => db.findOne('changeHistory', { ...scope, restoredFromId: enabled._id }))
      .toMatchObject({ changeType: 'restored', newContent: { field: 'showListOnMinicard', value: true } });
    await page.goto(`/b/${boardId}/${board.slug}`);
    await expect(page.locator(`.js-minicard[data-card-id="${cardId}"] .minicard-list-name`))
      .toHaveText('List A');
  } finally {
    db.deleteMany('changeHistory', scope);
  }
});

for (const [field, group, value, label] of [
  ['isOvertime', 'dates', false, 'No'],
  ['dueComplete', 'dates', true, 'Yes'],
  ['showListOnMinicard', 'title', false, 'No'],
  ['recurrenceInterval', 'dates', 'weekly', 'Weekly'],
  ['spentTime', 'dates', 0, '0'],
  ['title', 'title', 'Review <draft>', 'Review <draft>'],
  ['dueAt', 'dates', 1795815000000, '2026-11-27 21:30'],
]) {
  test(`History distinguishes missing snapshots for ${field}`, async ({ boardPage: page, board, user }) => {
    const { boardId } = board;
    const { _id: cardId } = db.findOne('cards', { boardId });
    const present = { field, value };
    if (field === 'dueAt') present.isDate = true;
    const empty = { field, value: null };
    const rows = [];
    try {
      for (const [changeType, previousContent, newContent, summary] of [
        ['added', null, present, `— → ${label}`],
        ['removed', present, null, `${label} → —`],
        ['edited', null, present, label],
        ['edited', present, null, label],
        ['edited', empty, present, `— → ${label}`],
        ['edited', present, empty, `${label} → —`],
        ['edited', present, present, label],
        ['edited', { field: 'other', value: null }, present, label],
      ]) {
        const _id = db.uid('scalar-history');
        db.insertOne('changeHistory', {
          _id, boardId, cardId, entityId: cardId, entityType: 'card', userId: user.id,
          group, changeType, createdAt: new Date(), previousContent, newContent,
        });
        rows.push({ _id, summary });
      }
      await page.goto(`/b/${boardId}/history?card=${cardId}`);
      for (const { _id, summary } of rows) {
        await expect(page.locator(`.js-history-row[data-id="${_id}"] .history-content`)).toHaveText(summary);
      }
    } finally {
      db.deleteMany('changeHistory', { boardId, _id: { $in: rows.map(row => row._id) } });
    }
  });
}
