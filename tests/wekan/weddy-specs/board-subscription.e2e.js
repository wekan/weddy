'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken } = require('../tests/playwright/helpers/auth');

test('board subscriptions drop revoked access and share only assigned cards', async ({ page, board, user2 }) => {
  const id = board.boardId;
  const original = db.getBoard(id);
  const cards = db.find('cards', { boardId: id });
  const update = fields => db.updateOne('boards', { _id: id }, { $set: fields });
  const read = () => page.evaluate(boardId => {
    const local = Meteor.connection._mongo_livedata_collections;
    return local.boards.findOne(boardId) && local.cards.find({ boardId }).fetch().map(card => card._id).sort();
  }, id);
  update({ permission: 'instance' });
  await loginWithToken(page, user2.id, user2.token);
  await page.goto('/public', { waitUntil: 'domcontentloaded' });
  await page.evaluate(boardId => {
    window.first = Meteor.subscribe('board', boardId);
    window.second = Meteor.subscribe('board', boardId);
  }, id);
  await expect.poll(read).toEqual(cards.filter(card => !card.archived).map(card => card._id).sort());
  await page.evaluate(() => window.first.stop());
  update({ permission: 'private' });
  await expect.poll(read, { timeout: 10000 }).toBeUndefined();
  db.updateOne('cards', { _id: cards[0]._id }, { $set: { assignees: [user2.id] } });
  update({ members: [...original.members, { userId: user2.id, isActive: true, isNormalAssignedOnly: true }] });
  await expect.poll(read, { timeout: 10000 }).toEqual([cards[0]._id]);
  await page.evaluate(() => window.second.stop());
  expect(await read()).toBeUndefined();
});
