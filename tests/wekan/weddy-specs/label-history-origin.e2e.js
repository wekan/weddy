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
  const panel = await request.get('/b/' + board.boardId + '/history', {
    headers: { Cookie: 'meteor_login_token=' + user.token },
  });
  expect(panel.status()).toBe(200);
  const markup = await panel.text();
  const row = markup.match(/<tr[^>]*>[^]*?<\/tr>/g).find(html => html.includes(label.name));
  expect(row).toContain('history-author');
  expect(row).toContain(user.username);
  expect(row).toContain('history-source');
  expect(row).toContain('REST API');
  const replay = async (method, id) => {
    const response = await request.post('/_methods/changeHistory.' + method, {
      headers: { Cookie: 'meteor_login_token=' + user.token }, data: [id],
    });
    const data = await response.json();
    expect(response.status(), JSON.stringify(data)).toBe(200);
    return data.result;
  };
  expect(await replay('undoLast', board.boardId)).toMatchObject({ undone: true, entityId: label._id });
  expect(db.findOne('boards', { _id: board.boardId }).labels).toEqual([label, existing]);
  expect(db.findOne('cards', { _id: card._id }).labelIds).toEqual(expect.arrayContaining([label._id, existing._id]));
  expect(db.findOne('changeHistory', { restoredFromId: history._id })).toMatchObject({ source: 'web' });
  expect(await replay('redoLast', board.boardId)).toMatchObject({ redone: true, entityId: label._id });
  expect(db.findOne('boards', { _id: board.boardId }).labels).toEqual([existing]);
  expect(db.findOne('cards', { _id: card._id }).labelIds).toEqual([existing._id]);
  expect(await replay('restore', history._id)).toMatchObject({ restored: 1 });
  expect(db.findOne('boards', { _id: board.boardId }).labels).toEqual([label, existing]);
  expect(db.findOne('cards', { _id: card._id }).labelIds).toContain(label._id);
});
