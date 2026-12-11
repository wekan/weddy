'use strict';

const { test, expect } = require('../fixtures');
const db = require('../helpers/db');
const { putWithRevision } = require('../helpers/restRevision');

test('#6974: share REST-created lists or bind them to an active swimlane', async ({ request, user, board }) => {
  const boardUrl = '/api/boards/' + board.boardId;
  const listsUrl = boardUrl + '/lists';
  const auth = { Authorization: 'Bearer ' + user.token };
  const create = data => request.post(listsUrl, { headers: auth, data });
  for (const [title, options, expected] of [
    ['Default lane', {}, board.swimlaneId],
    ['Shared empty', { swimlaneId: '' }, ''],
    ['Shared null', { swimlaneId: null }, ''],
  ]) {
    const created = await create({ title, ...options });
    expect(created.status()).toBe(200);
    const { _id } = await created.json();
    const list = await (await request.get(listsUrl + '/' + _id, { headers: auth })).json();
    expect(list.swimlaneId ?? '').toBe(expected);
  }

  expect((await create({ title: 'Invalid lane', swimlaneId: 'missing-lane' })).status()).toBe(400);

  const otherLane = await request.post(boardUrl + '/swimlanes', {
    headers: auth, data: { title: 'Destination' },
  });
  expect(otherLane.status()).toBe(200);
  const { _id: destination } = await otherLane.json();
  const url = listsUrl + '/' + board.listIds[0];
  expect((await putWithRevision(request, url, {
    headers: auth, data: { swimlaneId: 'missing-lane' },
  })).status()).toBe(400);
  for (const swimlaneId of ['', null]) {
    const moved = await putWithRevision(request, url, {
      headers: auth, data: { swimlaneId: destination },
    });
    expect(moved.status()).toBe(200);
    expect(db.findOne('cards', { listId: board.listIds[0] }).swimlaneId).toBe(destination);
    const shared = await putWithRevision(request, url, {
      headers: auth, data: { swimlaneId },
    });
    expect(shared.status()).toBe(200);
    expect((await (await request.get(url, { headers: auth })).json()).swimlaneId ?? '').toBe('');
    expect(db.findOne('cards', { listId: board.listIds[0] }).swimlaneId).toBe(destination);
  }
});

