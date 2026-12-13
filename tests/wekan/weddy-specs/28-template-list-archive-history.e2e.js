'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('one history action replays the template-list archive with its cards', async ({ boardPage: page, board, user }) => {
  const listId = board.listIds[0];
  const card = db.findOne('cards', { boardId: board.boardId, listId });
  const otherCard = db.findOne('cards', { boardId: board.boardId, listId: board.listIds[1] });
  db.updateOne('lists', { _id: listId }, { $set: { type: 'template-list' } });
  const secondId = db.uid('template-card');
  db.insertOne('cards', { ...card, _id: secondId, title: 'Second template card', sort: Number(card.sort ?? 0) + 1 });

  const route = `/api/boards/${board.boardId}/lists/${listId}`;
  const headers = { Authorization: `Bearer ${user.token}` };
  const archiveState = () => [db.findOne('lists', { _id: listId }).archived,
    db.getCard(card._id).archived, db.getCard(secondId).archived];
  const reverse = name => page.evaluate(([method, id]) => Meteor.callAsync(method, id), [name, board.boardId]);

  for (const [action, archived] of [['archive', true], ['unarchive', false]]) {
    expect((await page.request.post(`${route}/${action}`, { headers })).status()).toBe(200);
    expect(archiveState()).toEqual([archived, archived, archived]);
    await reverse('changeHistory.undoLast');
    expect(archiveState()).toEqual([!archived, !archived, !archived]);
    await reverse('changeHistory.redoLast');
    expect(archiveState()).toEqual([archived, archived, archived]);
  }
  expect(db.getCard(otherCard._id).archived).toBe(false);
  for (const entityId of [card._id, secondId]) {
    expect(db.find('changeHistory', { boardId: board.boardId, entityId, group: 'lifecycle' })).toHaveLength(2);
  }
});
