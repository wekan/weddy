'use strict';
// WeKan's History on Weddy: Ctrl+Z undoes one's own last change on the board
// - a deleted list comes back - while typing in a field it does nothing to
// the board; and the board menu leads to the History table of the board.
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('Ctrl+Z on the board undoes a list deleted, and History lists it', async ({ boardPage: page, board }) => {
  const listId = board.listIds[0];
  const card = db.findOne('cards', { listId, boardId: board.boardId });
  const previouslyDeleted = db.uid('deleted-card');
  db.insertOne('cards', {
    ...card, _id: previouslyDeleted, title: 'Previously deleted', deletedAt: new Date(),
    deleteBatchId: 'earlier-batch',
  });
  const readCard = id => db.findOne('cards', { _id: id });
  const expectDeletionBatch = deleted => {
    const list = db.findOne('lists', { _id: listId });
    if (deleted) {
      expect(list.deleteBatchId).toBeTruthy();
      expect(readCard(card._id).deleteBatchId).toBe(list.deleteBatchId);
      expect(readCard(card._id).deletedAt).toBeTruthy();
    } else {
      expect(readCard(card._id).deletedAt).toBeFalsy();
      expect(readCard(card._id).deleteBatchId).toBeFalsy();
    }
    expect(readCard(previouslyDeleted).deleteBatchId).toBe('earlier-batch');
    expect(readCard(previouslyDeleted).deletedAt).toBeTruthy();
  };
  await page.goto(`/b/${board.boardId}/${board.slug}`);
  await expect(page.locator(`#js-list-${listId}`)).toBeVisible();
  await page.evaluate(id => Meteor.callAsync('lists.softRemove', id), listId);
  await page.reload();
  await expect(page.locator(`#js-list-${listId}`)).toHaveCount(0);
  expectDeletionBatch(true);
  // Negative: Ctrl+Z inside a field is the field's own undo.
  await page.locator('body').evaluate(() => {
    const i = document.createElement('input'); i.className = 'probe-input'; document.body.appendChild(i); i.focus();
  });
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(500);
  expect(db.findOne('lists', { _id: listId }).deletedAt).toBeTruthy();
  await page.locator('.probe-input').evaluate(i => { i.blur(); i.remove(); });
  await page.keyboard.press('Control+z');
  await expect(page.locator(`#js-list-${listId}`)).toBeVisible({ timeout: 15_000 });
  expect(db.findOne('lists', { _id: listId }).deletedAt).toBeFalsy();
  expectDeletionBatch(false);
  await page.keyboard.press('Control+Shift+z');
  await expect(page.locator(`#js-list-${listId}`)).toHaveCount(0);
  expect(db.findOne('lists', { _id: listId }).deletedAt).toBeTruthy();
  expectDeletionBatch(true);
  await page.keyboard.press('Control+z');
  await expect(page.locator(`#js-list-${listId}`)).toBeVisible();
  expect(db.findOne('lists', { _id: listId }).deletedAt).toBeFalsy();
  expectDeletionBatch(false);

  // The replay checkpoints appear in History but do not become undo targets.
  await page.goto(`/b/${board.boardId}/history`);
  await expect(page.locator('.js-history-row')).toHaveCount(4);
  await expect(page.locator('.history-table')).toContainText('Restored');
});
