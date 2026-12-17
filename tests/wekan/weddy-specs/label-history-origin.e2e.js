'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithToken } = require('../tests/playwright/helpers/auth');
const db = require('../tests/playwright/helpers/db');
const { rowHashIsValid } = require('../models/lib/changeHistoryIntegrity');

test('#6973: REST label deletion records the label and its assignments', async ({ request, page, user, board }) => {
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
  await loginWithToken(page, user.id, user.token);
  await page.goto('/b/' + board.boardId + '/history');
  const row = page.locator(`.js-history-row[data-id="${history._id}"]`);
  await expect(row.locator('.history-content')).toContainText(label.name);
  await expect(row.locator('.history-author')).toContainText(user.username);
  await expect(row.locator('.history-source')).toContainText('REST API');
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
  await page.reload();
  await row.locator('.js-history-select').check();
  await page.locator('.js-history-restore').click();
  await expect.poll(() => db.findOne('boards', { _id: board.boardId }).labels).toEqual([label, existing]);
  await expect.poll(() => db.findOne('cards', { _id: card._id }).labelIds)
    .toEqual(expect.arrayContaining([label._id, existing._id]));
  await expect.poll(() => db.findOne('changeHistory', {
    restoredFromId: history._id, changeType: 'restored', 'newContent.label._id': label._id,
  })).toMatchObject({ userId: user.id, source: 'web' });
});

test('board label History translates unnamed snapshots and shows renames', async ({ boardPage: page, user, board }) => {
  await page.evaluate(() => Meteor.callAsync('setLanguage', 'fi'));
  const fixtures = [
    [{ name: ' ', color: 'blue' }, null, 'sininen'],
    [null, { color: 'blue' }, 'sininen'],
    [{ name: 'Old <b>name</b>' }, { name: 'New & final' }, 'Old <b>name</b> → New & final'],
    [{ color: 'blue' }, { name: 'Named' }, 'sininen → Named'],
    [{ name: 'Same' }, { name: 'Same' }, 'Same'],
    [{ color: 'unknown-shade' }, null, 'unknown-shade'],
    [{ name: '' }, null, null],
  ];
  const ids = [];
  try {
    for (const [before, after] of fixtures) {
      const id = db.uid('history');
      const entityId = db.uid('label');
      ids.push({ id, entityId });
      db.insertOne('changeHistory', {
        _id: id, boardId: board.boardId, entityType: 'board', entityId, group: 'labels',
        changeType: !after ? 'removed' : before ? 'edited' : 'restored',
        userId: user.id, createdAt: new Date(),
        previousContent: before && { label: { _id: entityId, ...before } },
        newContent: after && { label: { _id: entityId, ...after } },
      });
    }
    await page.goto('/b/' + board.boardId + '/history');
    for (const [index, { id, entityId }] of ids.entries()) {
      const cell = page.locator(`.js-history-row[data-id="${id}"] .history-content`);
      await expect(cell).toHaveText(fixtures[index][2] || entityId);
      await expect(cell.locator('b')).toHaveCount(0);
    }
  } finally {
    db.deleteMany('changeHistory', { _id: { $in: ids.map(row => row.id) } });
  }
});
