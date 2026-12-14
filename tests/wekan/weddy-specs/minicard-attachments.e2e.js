'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('minicard attachment names and counts follow independent settings and exclude deleted files', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const boardSelector = { _id: boardId };
  const path = `/b/${boardId}/${board.slug}`;
  const mini = page.locator(`.js-minicard[data-card-id="${cardId}"]`);
  const count = mini.locator('.minicard-attachment-count');
  const names = mini.locator('.minicard-attachment-name');
  await page.goto(`${path}/${cardId}`);
  for (const name of ['first.txt', 'second.txt']) {
    await page.locator('.card-attachmentGallery .js-add-attachment').click();
    await page.locator('.js-pop-over input.js-attach-file').setInputFiles({
      name, mimeType: 'text/plain', buffer: Buffer.from(name),
    });
    await expect.poll(() => db.findOne('attachments', { 'meta.cardId': cardId, name })?._id).toBeTruthy();
    await expect(page.locator('.js-pop-over input.js-attach-file')).toHaveCount(0);
  }
  db.updateOne('boards', boardSelector, { $set: { allowsBadgeAttachmentOnMinicard: true } });
  await page.goto(path);
  await expect(count).toHaveText('2');
  await expect(names).toHaveCount(0);

  const first = db.findOne('attachments', { 'meta.cardId': cardId, name: 'first.txt' });
  const removed = await page.request.delete(`/api/attachment/delete/${first._id}`, {
    headers: { Authorization: `Bearer ${user.token}` },
  });
  expect(removed.ok()).toBe(true);
  db.updateOne('boards', boardSelector, { $set: { allowsAttachmentListOnMinicard: true } });
  await page.reload();
  await expect(count).toHaveText('1');
  await expect(names).toHaveText(['second.txt']);

  db.updateOne('boards', boardSelector, { $set: { allowsBadgeAttachmentOnMinicard: false } });
  await page.reload();
  await expect(count).toHaveCount(0);
  await expect(names).toHaveText(['second.txt']);
});

test('linked minicard attachments disappear when source access is revoked', async ({ boardPage: page, board, user, user2 }) => {
  const sourceBoard = db.seedBoard({ ownerId: user2.id, cardTitlesPerList: [['Source card']] });
  const source = db.findOne('cards', { boardId: sourceBoard.boardId });
  const link = db.uid('linked-card');
  try {
    db.updateOne('boards', { _id: sourceBoard.boardId }, { $set: { permission: 'private' } });
    db.updateOne('cards', { _id: source._id }, { $set: { type: 'cardType-card' } });
    db.addBoardMember({ boardId: sourceBoard.boardId, userId: user.id });
    db.insertOne('attachments', {
      _id: db.uid('attachment'), name: 'Source notes.txt', createdAt: new Date(),
      meta: { boardId: sourceBoard.boardId, cardId: source._id },
    });
    db.insertOne('cards', {
      _id: link, boardId: board.boardId, listId: board.listIds[0], swimlaneId: board.swimlaneId,
      type: 'cardType-linkedCard', linkedId: source._id, title: 'Linked card', archived: false, sort: 900,
    });
    db.updateOne('boards', { _id: board.boardId }, {
      $set: { allowsBadgeAttachmentOnMinicard: true, allowsAttachmentListOnMinicard: true },
    });
    await page.reload();
    const mini = page.locator(`.js-minicard[data-card-id="${link}"]`);
    const count = mini.locator('.minicard-attachment-count');
    const names = mini.locator('.minicard-attachment-name');
    await expect(count).toHaveText('1');
    await expect(names).toHaveText(['Source notes.txt']);

    db.updateOne('boards', { _id: sourceBoard.boardId }, { $pull: { members: { userId: user.id } } });
    await page.reload();
    await expect(mini).toBeVisible();
    await expect(count).toHaveCount(0);
    await expect(names).toHaveCount(0);
  } finally {
    db.deleteMany('attachments', { 'meta.cardId': source._id });
    db.cleanup({ boardIds: [sourceBoard.boardId] });
  }
});

test('hiding the minicard cover preserves the card details cover', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const path = '/b/' + boardId + '/' + board.slug;
  await page.goto(path + '/' + cardId);
  await page.locator('.card-attachmentGallery .js-add-attachment').click();
  await page.locator('.js-pop-over input.js-attach-file').setInputFiles({
    name: 'cover.png', mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=', 'base64'),
  });
  const attachment = { 'meta.cardId': cardId, name: 'cover.png' };
  await expect.poll(() => db.findOne('attachments', attachment)?._id).toBeTruthy();
  const coverId = db.findOne('attachments', attachment)._id;
  db.updateOne('cards', { _id: cardId }, { $set: { coverId } });
  const mini = page.locator('.js-minicard[data-card-id="' + cardId + '"]');
  const cover = mini.locator('.minicard-cover img');
  await page.goto(path);
  const original = '/cdn/storage/attachments/' + coverId;
  await expect(cover).toHaveAttribute('src', new RegExp('^' + original + '(/thumbnail)?$'));

  const otherCard = db.findOne('cards', { boardId, title: 'Beta Card' });
  db.updateOne('cards', { _id: otherCard._id }, { $set: { coverId } });
  await page.reload();
  const otherMini = page.locator('.js-minicard[data-card-id="' + otherCard._id + '"]');
  await expect(otherMini).toBeVisible();
  await expect(otherMini.locator('.minicard-cover img')).toHaveCount(0);
  await expect(cover).toHaveAttribute('src', new RegExp('^' + original + '(/thumbnail)?$'));

  db.updateOne('boards', { _id: boardId }, { $set: { allowsCoverAttachmentOnMinicard: false } });
  await page.reload();
  await expect(cover).toHaveCount(0);
  await mini.locator('.minicard-title').click();
  await expect(page.locator('.card-details-cover-image')).toBeVisible();
  expect(db.findOne('cards', { _id: cardId }).coverId).toBe(coverId);

  db.updateOne('boards', { _id: boardId }, { $set: { allowsCoverAttachmentOnMinicard: true } });
  await page.goto(path);
  await expect(cover).toBeVisible();
  const removed = await page.request.delete('/api/attachment/delete/' + coverId, {
    headers: { Authorization: 'Bearer ' + user.token },
  });
  expect(removed.ok()).toBe(true);
  db.updateOne('cards', { _id: cardId }, { $set: { coverId } });
  await page.reload();
  await expect(cover).toHaveCount(0);
  await mini.locator('.minicard-title').click();
  await expect(page.locator('.card-details-cover-image')).toHaveCount(0);
});
