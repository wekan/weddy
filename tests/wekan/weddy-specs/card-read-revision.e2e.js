'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('both REST card routes return the same current revision', async ({ request, user, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const urls = [
    '/api/cards/' + card._id,
    '/api/boards/' + board.boardId + '/lists/' + card.listId + '/cards/' + card._id,
  ];
  const headers = { Authorization: 'Bearer ' + user.token };
  const read = async title => {
    const tags = await Promise.all(urls.map(async url => {
      const response = await request.get(url, { headers });
      expect(response.status()).toBe(200);
      const data = await response.json();
      expect(data.title).toBe(title);
      expect(data.revision).toMatch(/^[1-9][0-9]*$/);
      expect(response.headers().etag).toBe('"' + data.revision + '"');
      return data.revision;
    }));
    expect(tags[0]).toBe(tags[1]);
    return tags[0];
  };
  const original = await read(card.title);
  db.updateOne('cards', { _id: card._id }, { $set: { title: 'Updated card' } });
  expect(await read('Updated card')).not.toBe(original);
});

test('a rejected card destination leaves the accompanying edit unchanged', async ({ request, user, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const url = '/api/boards/' + board.boardId + '/lists/' + card.listId + '/cards/' + card._id;
  const headers = { Authorization: 'Bearer ' + user.token };
  const expected = (await request.get(url, { headers })).headers().etag;
  const result = await request.put(url, {
    headers: { ...headers, 'If-Match': expected },
    data: { listId: 'missingList', description: 'This edit must roll back' },
  });
  expect(result.status()).toBe(400);
  const cardAfter = await request.get(url, { headers });
  expect(cardAfter.status()).toBe(200);
  expect(cardAfter.headers().etag).toBe(expected);
});
