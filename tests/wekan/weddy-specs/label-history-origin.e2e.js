'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { rowHashIsValid } = require('../models/lib/changeHistoryIntegrity');

test('#6973: REST label deletion records the label and its assignments', async ({ request, user, board }) => {
  const boardUrl = '/api/boards/' + board.boardId;
  const label = { _id: db.uid('label'), name: 'Undo this label', color: 'green' };
  const existing = { _id: db.uid('label'), name: 'Keep this label', color: 'red' };
  const card = db.findOne('cards', { boardId: board.boardId });
  db.updateOne('boards', { _id: board.boardId }, { $set: { labels: [label, existing] } });
  db.updateOne('cards', { _id: card._id }, { $set: { labelIds: [label._id, existing._id] } });
  const auth = { Authorization: 'Bearer ' + user.token };
  const current = await request.get(boardUrl, { headers: auth });
  const removed = await request.delete(boardUrl + '/labels/' + label._id, {
    headers: { ...auth, 'If-Match': current.headers().etag },
  });
  expect(removed.status()).toBe(200);
  expect(db.findOne('cards', { _id: card._id }).labelIds).toEqual([existing._id]);
  const history = db.findOne('changeHistory', { boardId: board.boardId, entityId: label._id, group: 'labels' });
  expect(history).toMatchObject({ entityType: 'board', changeType: 'removed', userId: user.id, source: 'rest' });
  expect(rowHashIsValid({ ...history, createdAt: new Date(history.createdAt) })).toBe(true);
  expect(history.previousContent).toEqual({ label, index: 0, cardIds: [card._id] });
});
