'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('a conditional cross-board move carries the accompanying card edit', async ({ request, user, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const path = '/api/boards/' + board.boardId + '/lists/' + card.listId + '/cards/' + card._id;
  const auth = { Authorization: 'Bearer ' + user.token };
  const destination = db.seedBoard({ ownerId: user.id });
  try {
    const current = await request.get(path, { headers: auth });
    const headers = { ...auth, 'If-Match': current.headers().etag };
    const placement = { newBoardId: destination.boardId, newSwimlaneId: destination.swimlaneId };
    const rejected = await request.put(path, {
      headers, data: { ...placement, newListId: 'missingList', description: 'Rejected' },
    });
    expect(rejected.ok()).toBe(false);
    expect((await request.get(path, { headers: auth })).headers().etag).toBe(headers['If-Match']);
    const accepted = await request.put(path, {
      headers, data: { ...placement, newListId: destination.listIds[0], description: 'Moved with edit' },
    });
    expect(accepted.status(), await accepted.text()).toBe(200);
    expect(db.findOne('cards', { _id: card._id })).toMatchObject({
      boardId: destination.boardId, listId: destination.listIds[0], description: 'Moved with edit',
    });
  } finally {
    db.cleanup({ boardIds: [destination.boardId] });
  }
});
