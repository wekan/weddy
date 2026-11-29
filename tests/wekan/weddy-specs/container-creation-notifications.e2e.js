'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('creating a list or swimlane notifies a board watcher', async ({ boardPage: page, board, user, user2 }) => {
  const notifications = (id) => db.findOne('users', { _id: id }).profile.notifications || [];
  const beforeWatcher = new Set(notifications(user2.id).map(note => note.activity));
  const beforeAuthor = new Set(notifications(user.id).map(note => note.activity));
  db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } }, $set: {
    watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }],
  } });

  for (const [collection, kind] of [['lists', 'createList'], ['swimlanes', 'createSwimlane']]) {
    const title = 'Notify ' + collection;
    const status = await page.evaluate(async ({ boardId, collection, title }) => {
      const result = await fetch('/b/' + encodeURIComponent(boardId) + '/' + collection, {
        method: 'POST', body: new URLSearchParams({ title }),
      });
      return result.status;
    }, { boardId: board.boardId, collection, title });
    expect(status).toBe(200);
    const created = db.findOne(collection, { boardId: board.boardId, title });
    const ref = collection === 'lists' ? 'listId' : 'swimlaneId';
    const activity = db.findOne('activities', { boardId: board.boardId, activityType: kind, [ref]: created._id });
    expect(activity).toBeTruthy();
    expect(beforeWatcher.has(activity._id)).toBe(false);
    expect(beforeAuthor.has(activity._id)).toBe(false);
    await expect.poll(() => notifications(user2.id).filter(note => note.activity === activity._id)).toHaveLength(1);
    expect(notifications(user.id).some(note => note.activity === activity._id)).toBe(false);
  }
});

test('renaming a board, list or swimlane notifies its board watcher once', async ({ boardPage: page, board, user, user2, request }) => {
  db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } }, $set: {
    watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }],
  } });

  const base = '/api/boards/' + board.boardId;
  for (const [route, kind, ref] of [
    [base + '/title', 'changedBoardTitle', {}],
    [base + '/lists/' + board.listIds[0], 'changedListTitle', { listId: board.listIds[0] }],
    [base + '/swimlanes/' + board.swimlaneId, 'changedSwimlaneTitle', { swimlaneId: board.swimlaneId }],
  ]) {
    const data = { title: 'New ' + kind };
    const headers = { Authorization: `Bearer ${user.token}` };
    expect((await request.put(route, { headers, data })).status()).toBe(200);
    expect((await request.put(route, { headers, data })).status()).toBe(200);
    const rows = db.find('activities', { boardId: board.boardId, activityType: kind, ...ref });
    expect(rows).toHaveLength(1);
    const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
      .filter(note => note.activity === rows[0]._id).length;
    await expect.poll(() => count(user2.id)).toBe(1);
    expect(count(user.id)).toBe(0);
  }

  const status = await page.evaluate(async ({ boardId, laneId }) => {
    const response = await fetch('/b/' + encodeURIComponent(boardId) + '/swimlanes/title', {
      method: 'POST', body: new URLSearchParams({ lane: laneId, title: 'Renamed from HTML5' }),
    });
    return response.status;
  }, { boardId: board.boardId, laneId: board.swimlaneId });
  expect(status).toBe(200);
  expect(db.find('activities', { boardId: board.boardId, activityType: 'changedSwimlaneTitle', swimlaneId: board.swimlaneId })).toHaveLength(2);
});

test('list archiving and archive restores notify board watchers', async ({ boardPage: page, board, user, user2, request }) => {
  db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } }, $set: {
    watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }],
  } });
  const listId = board.listIds[0];
  const path = '/api/boards/' + board.boardId + '/lists/' + listId;
  const headers = { Authorization: `Bearer ${user.token}` };
  const check = async (activityType, ref) => {
    const rows = db.find('activities', { boardId: board.boardId, activityType, ...ref });
    expect(rows).toHaveLength(1);
    const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
      .filter(note => note.activity === rows[0]._id).length;
    await expect.poll(() => count(user2.id)).toBe(1);
    expect(count(user.id)).toBe(0);
  };
  const restore = (kind, id) => page.evaluate(async ({ boardId, kind, id }) => {
    const response = await fetch('/b/' + encodeURIComponent(boardId) + '/archive/restore', {
      method: 'POST', body: new URLSearchParams({ kind, id }),
    });
    return response.status;
  }, { boardId: board.boardId, kind, id });

  expect((await request.post(path + '/archive', { headers })).status()).toBe(200);
  await check('archivedList', { listId });
  expect(await restore('lists', listId)).toBe(200);
  await check('restoredList', { listId });

  const laneId = db.uid('archivedLane');
  db.insertOne('swimlanes', { _id: laneId, title: 'Archived lane', boardId: board.boardId, type: 'swimlane', archived: true, sort: 2 });
  expect(await restore('swimlanes', laneId)).toBe(200);
  await check('restoredSwimlane', { swimlaneId: laneId });
});
