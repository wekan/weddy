'use strict';

const { test, expect } = require('../fixtures');
const db = require('../helpers/db');

test('REST card deletion checks the list before removing a card or its checklist', async ({ request, user, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const checklistId = db.uid('checklist');
  db.insertOne('checklists', {
    _id: checklistId, boardId: board.boardId, cardId: card._id,
    title: 'Steps', sort: 0, createdAt: new Date(), modifiedAt: new Date(),
  });
  const headers = { Authorization: `Bearer ${user.token}` };
  const path = list => `/api/boards/${board.boardId}/lists/${list}/cards/${card._id}`;
  try {
    const wrong = await request.delete(path(board.listIds[1]), { headers });
    expect(wrong.status()).toBe(404);
    expect(await wrong.json()).toEqual({ error: 'Card not found' });
    expect(db.findOne('cards', { _id: card._id })).toEqual(card);
    expect(db.findOne('checklists', { _id: checklistId })).not.toBeNull();

    const removed = await request.delete(path(card.listId), { headers });
    expect(removed.status()).toBe(200);
    expect(db.findOne('cards', { _id: card._id })).toBeNull();
    expect(db.findOne('checklists', { _id: checklistId })).toBeNull();
    const repeat = await request.delete(path(card.listId), { headers });
    expect(repeat.status()).toBe(404);
    expect(await repeat.json()).toEqual({ error: 'Card not found' });
  } finally {
    db.deleteOne('checklists', { _id: checklistId });
  }
});
