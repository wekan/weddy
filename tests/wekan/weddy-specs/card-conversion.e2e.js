'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken } = require('../tests/playwright/helpers/auth');

test('assigned members convert their card once and respect list locks', async ({ page, board, user2 }) => {
  const original = db.getBoard(board.boardId);
  const card = db.find('cards', { boardId: board.boardId })[0];
  const created = [];
  const convert = () => page.evaluate(async id => {
    try { return { id: await Meteor.callAsync('createBoardFromCard', id) }; }
    catch (error) { return { error: error.error }; }
  }, card._id);
  const lock = write => db.updateOne('lists', { _id: card.listId }, {
    $set: { roleExceptions: { 'normal-assigned-only': { write } } },
  });
  try {
    db.updateOne('boards', { _id: board.boardId }, { $set: {
      permission: 'instance', color: 'green',
      members: [...original.members, { userId: user2.id, isActive: true, isNormalAssignedOnly: true }],
    } });
    db.updateOne('cards', { _id: card._id }, { $set: { assignees: [user2.id] }, $unset: { type: '' } });
    lock(false);
    await loginWithToken(page, user2.id, user2.token);
    expect(await convert()).toEqual({ error: 'not-authorized' });
    lock(true);
    const result = await convert();
    if (result.id) created.push(result.id);
    expect(result.id, JSON.stringify(result)).toBeTruthy();
    expect(db.getBoard(result.id)).toMatchObject({ title: card.title, permission: 'instance', color: 'green' });
    expect(db.find('swimlanes', { boardId: result.id })).toHaveLength(1);
    expect(db.findOne('cards', { _id: card._id })).toMatchObject({
      type: 'cardType-linkedBoard', linkedId: result.id, title: card.title, listId: card.listId, assignees: [user2.id],
    });
    expect(await convert()).toEqual({ error: 'invalid-linked-card' });
  } finally {
    db.cleanup({ boardIds: created });
  }
});
