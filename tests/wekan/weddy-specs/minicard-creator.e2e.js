'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('minicard creator shows initials or avatar only when enabled', async ({ boardPage: page, board, user2 }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  db.addBoardMember({ boardId: board.boardId, userId: user2.id });
  db.updateOne('cards', { _id: card._id }, { $set: { userId: user2.id } });
  db.updateOne('users', { _id: user2.id }, { $set: {
    'profile.fullname': 'Card Author', 'profile.initials': 'CA',
  } });
  const mini = page.locator('.js-minicard[data-card-id="' + card._id + '"]');
  const creator = mini.locator('.minicard-creator .member');

  await page.reload();
  await expect(mini).toBeVisible();
  await expect(creator).toHaveCount(0);
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsCreatorOnMinicard: true } });
  await page.reload();
  await expect(creator).toHaveAttribute('title', 'Card Author');
  await expect(creator).toHaveText('CA');

  const avatar = '/cdn/storage/avatars/fixture-avatar.png';
  db.updateOne('users', { _id: user2.id }, { $set: { 'profile.avatarUrl': avatar } });
  await page.reload();
  await expect(creator.locator('img')).toHaveAttribute('src', avatar);
  await expect(creator.locator('img')).toHaveAttribute('alt', 'Card Author');

  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsCreatorOnMinicard: false } });
  await page.reload();
  await expect(mini).toBeVisible();
  await expect(creator).toHaveCount(0);
  expect(db.findOne('cards', { _id: card._id }).userId).toBe(user2.id);
});
