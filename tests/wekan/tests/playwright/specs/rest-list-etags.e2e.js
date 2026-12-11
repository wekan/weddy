'use strict';

const { test, expect } = require('../fixtures');

test('REST collection ETags track content and respect board access', async ({ request, user, user2, board }) => {
  const base = `/api/boards/${board.boardId}`;
  const listCards = `${base}/lists/${board.listIds[0]}/cards`;
  const headers = { Authorization: `Bearer ${user.token}` };
  const endpoints = [`${base}/lists`, listCards, `${base}/swimlanes/${board.swimlaneId}/cards`];
  const tags = [];
  for (const endpoint of endpoints) {
    const reply = await request.get(endpoint, { headers });
    expect(reply.status()).toBe(200);
    const tag = reply.headers().etag;
    expect(tag).toBeTruthy();
    tags.push(tag);
    const unchanged = await request.get(endpoint, {
      headers: { ...headers, 'If-None-Match': `"old", W/${tag}` },
    });
    expect(unchanged.status()).toBe(304);
    expect(await unchanged.text()).toBe('');
    const denied = await request.get(endpoint, {
      headers: { Authorization: `Bearer ${user2.token}`, 'If-None-Match': '*' },
    });
    expect(denied.status()).toBeGreaterThanOrEqual(400);
  }
  expect((await request.post(`${base}/lists`, { headers, data: { title: 'New list' } })).status()).toBe(200);
  expect((await request.post(listCards, {
    headers, data: { title: 'New card', swimlaneId: board.swimlaneId },
  })).status()).toBe(200);
  for (const [index, endpoint] of endpoints.entries()) {
    const changed = await request.get(endpoint, {
      headers: { ...headers, 'If-None-Match': tags[index] },
    });
    expect(changed.status()).toBe(200);
    expect(changed.headers().etag).not.toBe(tags[index]);
  }
});
