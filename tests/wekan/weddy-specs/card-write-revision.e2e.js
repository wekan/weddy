'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('card REST edits apply all supplied fields under one revision', async ({ request, user, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const readUrl = '/api/cards/' + card._id;
  const url = '/api/boards/' + board.boardId + '/lists/' + card.listId + '/cards/' + card._id;
  const auth = { Authorization: 'Bearer ' + user.token };
  const read = await request.get(readUrl, { headers: auth });
  const initial = await read.json();
  const etag = read.headers().etag;
  expect(read.status()).toBe(200);
  expect(etag).toBe('"' + initial.revision + '"');
  expect((await request.put(url, { headers: auth, data: { title: 'Missing revision' } })).status()).toBe(428);
  const headers = { ...auth, 'If-Match': etag };
  expect((await request.put(url, { headers, data: { title: 'Invalid partial change', spentTime: -1 } })).status()).toBe(400);
  const results = await Promise.all(['One', 'Two'].map(title =>
    request.put(url, { headers, data: { title, description: title + ' details', dueAt: '2026-12-03T11:00:00Z' } })));
  expect(results.map(response => response.status()).sort()).toEqual([200, 412]);
  const stored = await (await request.get(url, { headers: auth })).json();
  const winner = results[0].ok() ? 'One' : 'Two';
  expect(stored).toMatchObject({ title: winner, description: winner + ' details', dueAt: '2026-12-03T11:00:00.000Z' });
  expect(stored.revision).not.toBe(initial.revision);
  const latest = '"' + stored.revision + '"';
  const moved = await request.put(url, {
    headers: { ...auth, 'If-Match': latest },
    data: { listId: board.listIds[1], description: 'Moved with both fields' },
  });
  expect(moved.status()).toBe(200);
  expect(await (await request.get(readUrl, { headers: auth })).json()).toMatchObject({
    listId: board.listIds[1], description: 'Moved with both fields',
  });
});
