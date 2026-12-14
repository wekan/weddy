'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('minicard stickers respect the board visibility setting', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  db.updateOne('cards', { _id: card._id }, { $set: { stickers: [
    { icon: 'star', name: '<Review>', highlight: 'green' },
    { icon: 'flag' },
    { icon: 'bad icon', name: 'Invalid sticker' },
  ] } });
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsStickersOnMinicard: true } });
  await page.reload();
  const mini = page.locator('.js-minicard[data-card-id="' + card._id + '"]');
  const stickers = mini.locator('.minicard-sticker');
  await expect(stickers).toHaveCount(2);
  await expect(stickers.nth(0)).toHaveAttribute('title', '<Review>');
  await expect(stickers.nth(0).locator('.fa-star.sticker-green')).toHaveCount(1);
  await expect(stickers.nth(1)).toHaveAttribute('title', 'flag');

  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsStickersOnMinicard: false } });
  await page.reload();
  await expect(mini).toBeVisible();
  await expect(stickers).toHaveCount(0);
});

test('linked minicards show stickers only while the source card is readable', async ({ boardPage: page, board, user, user2 }) => {
  const sourceBoard = db.seedBoard({ ownerId: user2.id, cardTitlesPerList: [['Source card']] });
  const source = db.findOne('cards', { boardId: sourceBoard.boardId });
  const link = db.uid('linked-card');
  try {
    db.updateOne('boards', { _id: sourceBoard.boardId }, { $set: { permission: 'private' } });
    db.updateOne('cards', { _id: source._id }, { $set: { type: 'cardType-card', stickers: [
      { icon: 'star', name: 'Linked review' },
    ] } });
    db.addBoardMember({ boardId: sourceBoard.boardId, userId: user.id });
    db.insertOne('cards', {
      _id: link, boardId: board.boardId, listId: board.listIds[0], swimlaneId: board.swimlaneId,
      type: 'cardType-linkedCard', linkedId: source._id, title: 'Linked card', archived: false, sort: 900,
    });
    await page.reload();
    const mini = page.locator('.js-minicard[data-card-id="' + link + '"]');
    const sticker = mini.locator('.minicard-sticker');
    await expect(sticker).toHaveAttribute('title', 'Linked review');

    db.updateOne('boards', { _id: sourceBoard.boardId }, { $pull: { members: { userId: user.id } } });
    await page.reload();
    await expect(mini).toBeVisible();
    await expect(sticker).toHaveCount(0);
  } finally {
    db.cleanup({ boardIds: [sourceBoard.boardId] });
  }
});
