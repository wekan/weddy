'use strict';

const { test, expect } = require('../fixtures');
const db = require('../helpers/db');

test('custom-field deletion removes only the matching card value', async ({ request, user, board }) => {
  const base = `/api/boards/${board.boardId}/custom-fields`;
  const headers = { Authorization: `Bearer ${user.token}` };
  const ids = [];
  try {
    for (const name of ['Remove field', 'Keep field']) {
      const response = await request.post(base, {
        headers, data: { name, type: 'text', settings: {} },
      });
      expect(response.status()).toBe(200);
      ids.push((await response.json())._id);
    }
    const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
    const retained = { _id: ids[1], value: 'Keep value' };
    db.updateOne('cards', { _id: card._id }, {
      $set: { customFields: [{ _id: ids[0], value: 'Remove value' }, retained] },
    });
    const deleted = await request.delete(`${base}/${ids[0]}`, { headers });
    expect(deleted.status()).toBe(200);
    expect(db.getCard(card._id).customFields).toEqual([retained]);
    expect(db.findOne('customFields', { _id: ids[1] })).toMatchObject({ name: 'Keep field' });
  } finally {
    for (const _id of ids) db.deleteOne('customFields', { _id });
  }
});
