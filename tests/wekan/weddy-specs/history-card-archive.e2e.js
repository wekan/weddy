'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithToken } = require('../tests/playwright/helpers/auth');
const db = require('../tests/playwright/helpers/db');

for (const [state, archived] of [['unarchived', false], ['archived', true]]) {
  test(`Card History restores an earlier ${state} state`, async ({ page, board, user }) => {
    const boardId = board.boardId;
    const card = db.findOne('cards', { boardId });
    const cardId = card._id;
    const rowId = db.uid('archive-history');
    const startingState = archived ? { archived: false } : { archived: true, archivedAt: new Date() };
    db.updateOne('cards', { _id: cardId }, { $set: startingState });
    db.insertOne('changeHistory', {
      _id: rowId, boardId, cardId, entityId: cardId, entityType: 'card',
      userId: user.id, group: 'lifecycle', changeType: 'edited', createdAt: new Date(),
      previousContent: { field: 'archived', value: !archived },
      newContent: { field: 'archived', value: archived },
    });
    try {
      await loginWithToken(page, user.id, user.token);
      await page.goto('/b/' + boardId + '/history?card=' + cardId);
      await page.locator('.js-history-select[value="' + rowId + '"]').check();
      await page.locator('.js-history-restore').click();
      await expect.poll(() => db.findOne('cards', { _id: cardId }).archived).toBe(archived);
      const { archivedAt } = db.findOne('cards', { _id: cardId });
      if (archived) {
        expect(new Date(archivedAt).getTime()).toBeGreaterThan(0);
      } else {
        expect(archivedAt ?? null).toBeNull();
      }
      await expect.poll(() => db.findOne('changeHistory', { boardId, restoredFromId: rowId }))
        .toMatchObject({ cardId, changeType: 'restored', newContent: { field: 'archived', value: archived } });
    } finally {
      db.deleteMany('changeHistory', { boardId, $or: [{ _id: rowId }, { restoredFromId: rowId }] });
    }
  });
}

test('Card History shows deletion timestamp transitions', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const deleted = { field: 'deletedAt', value: Date.parse('2026-10-01T10:20:00Z'), isDate: true };
  const active = { field: 'deletedAt', value: null };
  const rowIds = [db.uid('delete-history'), db.uid('restore-history')];
  const titleRow = db.uid('title-history');
  try {
    db.insertOne('changeHistory', {
      _id: titleRow, boardId, cardId, entityId: cardId, entityType: 'card', userId: user.id,
      group: 'title', changeType: 'edited', createdAt: new Date(),
      previousContent: { field: 'title', value: 'Before + review' },
      newContent: { field: 'title', value: 'Title changed' },
    });
    for (const [index, previousContent, newContent] of [[0, active, deleted], [1, deleted, active]]) {
      db.insertOne('changeHistory', {
        _id: rowIds[index], boardId, cardId, entityId: cardId, entityType: 'card', userId: user.id,
        group: 'lifecycle', changeType: 'edited', createdAt: new Date(), previousContent, newContent,
      });
    }
    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const summary = id => page.locator(`.js-history-row[data-id="${id}"] .history-content`);
    await expect(summary(rowIds[0])).toHaveText(/^— → .+$/);
    const label = id => page.locator(`.js-history-row[data-id="${id}"] .history-group`);
    await expect(label(rowIds[0])).toHaveText('Removed');
    await expect(label(rowIds[1])).toHaveText('Restored');
    await expect(summary(rowIds[1])).toHaveText(/^.+ → —$/);
    await expect(summary(titleRow)).toBeVisible();

    const controls = page.locator('.history-controls');
    await controls.locator('.js-history-group').selectOption('lifecycle');
    await controls.locator('button[type="submit"]').click();
    await expect(summary(titleRow)).toHaveCount(0);
    await expect(label(rowIds[0])).toHaveText('Removed');
    await expect(label(rowIds[1])).toHaveText('Restored');

    await controls.locator('.js-history-group').selectOption('');
    await controls.locator('.js-history-search').fill(' BEFORE + REVIEW ');
    await controls.locator('button[type="submit"]').click();
    await expect(summary(titleRow)).toContainText('Before + review');
    await expect(summary(rowIds[0])).toHaveCount(0);
    await expect(summary(rowIds[1])).toHaveCount(0);

    await controls.locator('.js-history-group').selectOption('lifecycle');
    await controls.locator('button[type="submit"]').click();
    await expect(controls.locator('.js-history-group')).toHaveValue('lifecycle');
    await expect(controls.locator('.js-history-search')).toHaveValue(/before \+ review/i);
    await expect(summary(titleRow)).toHaveCount(0);
    await expect(summary(rowIds[0])).toHaveCount(0);
    await expect(summary(rowIds[1])).toHaveCount(0);
  } finally {
    db.deleteMany('changeHistory', { boardId, _id: { $in: [...rowIds, titleRow] } });
  }
});
