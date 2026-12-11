'use strict';

const { test, expect } = require('../fixtures');
const db = require('../helpers/db');
const { putWithRevision } = require('../helpers/restRevision');

test('REST card edits persist empty titles and sort zero in JSON and form requests', async ({ request, user, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const path = `/api/boards/${card.boardId}/lists/${card.listId}/cards/${card._id}`;
  const headers = { Authorization: `Bearer ${user.token}` };
  for (const [mode, sort] of [['data', 0], ['form', '0']]) {
    const reset = await putWithRevision(request, path, { headers, data: { title: 'Reset', sort: 200 } });
    expect(reset.status()).toBe(200);
    const edit = await putWithRevision(request, path, { headers, [mode]: { title: '', sort } });
    expect(edit.status()).toBe(200);
    expect(await edit.json()).toEqual({ _id: card._id });
    expect(await (await request.get(path, { headers })).json()).toMatchObject({ title: '', sort: 0 });
    expect(db.findOne('cards', { _id: card._id })).toMatchObject({ title: '', sort: 0 });
  }
});
