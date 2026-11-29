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
