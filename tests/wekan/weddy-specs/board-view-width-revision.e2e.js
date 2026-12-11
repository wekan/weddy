'use strict';

const { test, expect } = require('../tests/playwright/fixtures');

test('board view width updates reject stale revisions', async ({ request, user, board }) => {
  const url = '/api/boards/' + board.boardId + '/boardViewSettings';
  const headers = { Authorization: 'Bearer ' + user.token };
  const before = await request.get(url, { headers });
  expect(before.status()).toBe(200);
  const oldTag = before.headers().etag;
  expect(oldTag).toMatch(/^"[0-9]+"$/);
  const data = { autoWidth: true, defaultListWidth: 350 };
  expect((await request.put(url, { headers, data })).status()).toBe(428);
  const matched = { ...headers, 'If-Match': oldTag };
  const responses = await Promise.all([
    request.put(url, { headers: matched, data }),
    request.put(url, { headers: matched, data: { defaultListWidth: 450 } }),
  ]);
  expect(responses.map(response => response.status()).sort()).toEqual([200, 412]);
  const accepted = responses.find(response => response.ok());
  const current = await request.get(url, { headers });
  expect(current.headers().etag).toBe(accepted.headers().etag);
  expect(current.headers().etag).not.toBe(oldTag);
  expect(await current.json()).toMatchObject({
    defaultListWidth: accepted === responses[0] ? 350 : 450,
  });
});
