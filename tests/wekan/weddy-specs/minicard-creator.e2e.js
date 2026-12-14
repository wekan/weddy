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

test('linked minicards show the source creator only while the source card is readable', async ({ boardPage: page, board, user, user2 }) => {
  const sourceBoard = db.seedBoard({ ownerId: user2.id, cardTitlesPerList: [['Source card']] });
  const source = db.findOne('cards', { boardId: sourceBoard.boardId });
  const link = db.uid('linked-card');
  try {
    db.updateOne('boards', { _id: sourceBoard.boardId }, { $set: { permission: 'private' } });
    db.updateOne('cards', { _id: source._id }, { $set: { type: 'cardType-card', userId: user2.id } });
    db.updateOne('users', { _id: user2.id }, { $set: { 'profile.fullname': 'Linked Author' } });
    db.addBoardMember({ boardId: sourceBoard.boardId, userId: user.id });
    db.insertOne('cards', {
      _id: link, boardId: board.boardId, listId: board.listIds[0], swimlaneId: board.swimlaneId,
      type: 'cardType-linkedCard', linkedId: source._id, title: 'Linked card', archived: false, sort: 900,
    });
    db.updateOne('boards', { _id: board.boardId }, { $set: { allowsCreatorOnMinicard: true } });
    await page.reload();
    const mini = page.locator('.js-minicard[data-card-id="' + link + '"]');
    const badge = mini.locator('.minicard-creator .member');
    await expect(badge).toHaveAttribute('title', 'Linked Author');
    const sourceLink = mini.locator('.js-linked-link');
    await expect(sourceLink).toHaveAttribute('href', `/b/${sourceBoard.boardId}/${sourceBoard.slug}/${source._id}`);
    await expect(sourceLink.locator('.fa-id-card')).toBeVisible();

    db.updateOne('boards', { _id: board.boardId }, { $set: { allowsLinkedCardOnMinicard: false } });
    await page.reload();
    await expect(sourceLink).toHaveCount(0);
    await expect(badge).toHaveAttribute('title', 'Linked Author');
    db.updateOne('boards', { _id: board.boardId }, { $set: { allowsLinkedCardOnMinicard: true } });
    await page.reload();
    await expect(sourceLink).toBeVisible();

    db.updateOne('boards', { _id: sourceBoard.boardId }, { $pull: { members: { userId: user.id } } });
    await page.reload();
    await expect(mini).toBeVisible();
    await expect(badge).toHaveCount(0);
    await expect(sourceLink).toHaveCount(0);
  } finally {
    db.cleanup({ boardIds: [sourceBoard.boardId] });
  }
});

test('linked-board minicards show a folder link only when enabled and readable', async ({ boardPage: page, board, user, user2 }) => {
  const target = db.seedBoard({ ownerId: user2.id });
  const link = db.uid('linked-board');
  const boardSelector = { _id: board.boardId };
  try {
    db.updateOne('boards', { _id: target.boardId }, { $set: { permission: 'private' } });
    db.addBoardMember({ boardId: target.boardId, userId: user.id });
    db.insertOne('cards', {
      _id: link, boardId: board.boardId, listId: board.listIds[0], swimlaneId: board.swimlaneId,
      type: 'cardType-linkedBoard', linkedId: target.boardId, title: 'Linked board', archived: false, sort: 900,
    });
    const mini = page.locator('.js-minicard[data-card-id="' + link + '"]');
    const folderLink = mini.locator('.js-linked-link');
    await page.reload();
    await expect(folderLink).toHaveAttribute('href', '/b/' + target.boardId + '/' + target.slug);
    await expect(folderLink.locator('.fa-folder')).toBeVisible();

    db.updateOne('boards', boardSelector, { $set: { allowsLinkedCardOnMinicard: false } });
    await page.reload();
    await expect(mini).toBeVisible();
    await expect(folderLink).toHaveCount(0);

    db.updateOne('boards', boardSelector, { $set: { allowsLinkedCardOnMinicard: true } });
    await page.reload();
    await expect(folderLink).toBeVisible();
    db.updateOne('boards', { _id: target.boardId }, { $pull: { members: { userId: user.id } } });
    await page.reload();
    await expect(mini).toBeVisible();
    await expect(folderLink).toHaveCount(0);
  } finally {
    db.cleanup({ boardIds: [target.boardId] });
  }
});
