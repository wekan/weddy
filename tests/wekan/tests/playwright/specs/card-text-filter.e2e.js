'use strict';
const { test, expect: baseExpect } = require('../fixtures');
const db = require('../helpers/db');
const { openBoard } = require('../helpers/auth');

test('literal text filter finds every text source across a large board and respects edits and access changes', async ({ loggedInPage: page, board, user }) => {
  const expect = baseExpect;
  const cards = db.find('cards', { boardId: board.boardId });
  const [title, description, comment] = cards;
  const term = '[Needle].*';
  const extra = [];
  for (let i = 0; i < 35; i++) extra.push({ ...title, _id: `text-${board.boardId}-${i}`, title: `Plain ${i}`, sort: 100 + i });
  db.insertMany('cards', extra);
  const checklist = extra[33], item = extra[34];
  db.updateOne('cards', { _id: title._id }, { $set: { title: term } });
  db.updateOne('cards', { _id: description._id }, { $set: { description: term.toUpperCase() } });
  db.insertOne('card_comments', { _id: `comment-${board.boardId}`, boardId: board.boardId, cardId: comment._id, text: term, userId: user.id, createdAt: new Date() });
  db.insertOne('checklists', { _id: `checklist-${board.boardId}`, boardId: board.boardId, cardId: checklist._id, title: term, sort: 0 });
  db.insertOne('checklists', { _id: `items-${board.boardId}`, boardId: board.boardId,
    cardId: item._id, title: 'Item container', sort: 0 });
  db.insertOne('checklistItems', { _id: `item-${board.boardId}`, checklistId: `items-${board.boardId}`, boardId: board.boardId, cardId: item._id, title: term, sort: 0, isFinished: false });
  await openBoard(page, board.boardId, board.slug);
  await page.locator('.js-open-filter-view').click();
  const input = page.locator('.js-field-card-filter');
  const ids = () => page.locator('.board-canvas .js-minicard').evaluateAll(rows => rows.map(row => row.dataset.cardId).sort());
  await input.fill(term); await input.press('Tab');
  await expect.poll(ids).toEqual([title, description, comment, checklist, item].map(card => card._id).sort());
  db.updateOne('card_comments', { _id: `comment-${board.boardId}` }, { $set: { text: 'No longer matches' } });
  await page.reload();
  await expect.poll(ids).toEqual([title, description, checklist, item].map(card => card._id).sort());
  db.deleteOne('checklists', { _id: `checklist-${board.boardId}` });
  await page.reload();
  await expect.poll(ids).toEqual([title, description, item].map(card => card._id).sort());
  // Stored child boardId cannot widen a card's scope.
  db.updateOne('checklistItems', { _id: `item-${board.boardId}` }, { $set: { boardId: 'unrelated-board' } });
  await page.reload();
  await expect.poll(ids).toEqual([title._id, description._id].sort());
  // A changed membership must narrow the text match stream as well as cards.
  db.updateOne('cards', { _id: title._id }, { $set: { assignees: [user.id] } });
  const original = db.findOne('boards', { _id: board.boardId });
  db.updateOne('boards', { _id: board.boardId }, { $set: { members: original.members.map(member => member.userId === user.id
    ? { ...member, isAdmin: false, isReadAssignedOnly: true } : member) } });
  await page.reload();
  await expect.poll(ids).toEqual([title._id]);
  db.updateOne('boards', { _id: board.boardId }, { $set: { members: original.members } });
  await page.reload();
  await expect.poll(ids).toEqual([title._id, description._id].sort());
  await input.fill('no matches'); await input.press('Tab'); await expect.poll(ids).toEqual([]);
  await input.fill(term); await input.press('Tab'); await expect.poll(ids).toEqual([title._id, description._id].sort());
  db.updateOne('boards', { _id: board.boardId }, { $set: { members: [], permission: 'private' } });
  const denied = await page.reload();
  expect(denied.status()).toBe(404);
  await expect.poll(ids).toEqual([]);
});
