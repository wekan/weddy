'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('minicard member and assignee badges honor their own settings and legacy defaults', async ({ boardPage: page, board, user, user2 }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  const boardSelector = { _id: board.boardId };
  db.addBoardMember({ boardId: board.boardId, userId: user2.id });
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.fullname': 'Card Member' } });
  db.updateOne('users', { _id: user2.id }, { $set: { 'profile.fullname': 'Card Assignee' } });
  db.updateOne('cards', selector, { $set: { members: [user.id], assignees: [user2.id] } });

  const mini = page.locator('.js-minicard[data-card-id="' + card._id + '"]');
  const members = mini.locator('.js-minicard-members .member');
  const assignees = mini.locator('.js-minicard-assignees .member');
  db.updateOne('boards', boardSelector, {
    $unset: { allowsMembersOnMinicard: '', allowsAssigneeOnMinicard: '' },
    $set: { allowsMembers: false, allowsAssignee: true },
  });
  await page.reload();
  await expect(members).toHaveCount(0);
  await expect(assignees).toHaveAttribute('title', 'Card Assignee');

  db.updateOne('boards', boardSelector, {
    $set: { allowsMembersOnMinicard: true, allowsAssigneeOnMinicard: false },
  });
  await page.reload();
  await expect(members).toHaveAttribute('title', 'Card Member');
  await expect(assignees).toHaveCount(0);
  const avatar = '/cdn/storage/avatars/fixture-avatar.png';
  for (const person of [user, user2]) {
    db.updateOne('users', { _id: person.id }, { $set: { 'profile.avatarUrl': avatar } });
  }
  db.updateOne('boards', boardSelector, { $set: { allowsAssigneeOnMinicard: true } });
  await page.reload();
  await expect(members.locator('img')).toHaveAttribute('src', avatar);
  await expect(members.locator('img')).toHaveAttribute('alt', 'Card Member');
  await expect(assignees.locator('img')).toHaveAttribute('src', avatar);
  await expect(assignees.locator('img')).toHaveAttribute('alt', 'Card Assignee');
  expect(db.findOne('cards', selector)).toMatchObject({ members: [user.id], assignees: [user2.id] });
});
