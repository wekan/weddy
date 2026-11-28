'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithToken } = require('../tests/playwright/helpers/auth');
const db = require('../tests/playwright/helpers/db');

for (const [entityType, collection, field, firstValue, secondValue] of [
  ['list', 'lists', 'title', 'Review <first>', 'Review final'],
  ['swimlane', 'swimlanes', 'title', 'Review <first>', 'Review final'],
  ['list', 'lists', 'color', 'red', '#00aaff'],
]) {
  test(`History shows and restores ${entityType} ${field} values changed through REST`, async ({ page, board, user }) => {
    const boardId = board.boardId;
    const { _id: entityId, [field]: originalValue } = db.findOne(collection, { boardId });
    const scope = { boardId, entityId, entityType, 'newContent.field': field };
    try {
      for (const value of [firstValue, secondValue]) {
        const response = await page.request.put(`/api/boards/${boardId}/${collection}/${entityId}`, {
          headers: { Authorization: `Bearer ${user.token}` },
          data: { [field]: value },
        });
        expect(response.status()).toBe(200);
      }

      const first = db.findOne('changeHistory', { ...scope, 'newContent.value': firstValue });
      const second = db.findOne('changeHistory', { ...scope, 'newContent.value': secondValue });
      expect(first?.previousContent?.value ?? '').toBe(originalValue ?? '');
      expect(second?.previousContent.value).toBe(firstValue);

      await loginWithToken(page, user.id, user.token);
      await page.goto(`/b/${boardId}/history?${entityType}=${entityId}`);
      const row = id => page.locator(`.js-history-row[data-id="${id}"]`);
      await expect(row(first._id).locator('.history-content')).toHaveText(firstValue);
      await expect(row(second._id).locator('.history-content')).toHaveText(secondValue);
      await row(first._id).locator('.js-history-select').check();
      await page.locator('.js-history-restore').click();

      await expect.poll(() => db.findOne(collection, { _id: entityId })[field]).toBe(firstValue);
      await expect.poll(() => db.findOne('changeHistory', { ...scope, restoredFromId: first._id }))
        .toMatchObject({ changeType: 'restored', newContent: { field, value: firstValue } });
    } finally {
      db.deleteMany('changeHistory', scope);
    }
  });
}

test('History restores a recorded swimlane color', async ({ page, board, user }) => {
  const boardId = board.boardId;
  const { _id: entityId } = db.findOne('swimlanes', { boardId });
  const rowId = db.uid('swimlane-history');
  try {
    db.updateOne('swimlanes', { _id: entityId }, { $set: { color: '#00aaff' } });
    db.insertOne('changeHistory', {
      _id: rowId, boardId, swimlaneId: entityId, entityId, entityType: 'swimlane',
      userId: user.id, group: 'title', changeType: 'edited', createdAt: new Date(),
      previousContent: { field: 'color', value: 'blue' },
      newContent: { field: 'color', value: 'red' },
    });
    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/history?swimlane=${entityId}`);
    const row = page.locator(`.js-history-row[data-id="${rowId}"]`);
    await expect(row.locator('.history-content')).toHaveText('red');
    await row.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('swimlanes', { _id: entityId }).color).toBe('red');
    await expect.poll(() => db.findOne('changeHistory', { boardId, restoredFromId: rowId }))
      .toMatchObject({ entityId, changeType: 'restored', newContent: { field: 'color', value: 'red' } });
  } finally {
    db.deleteMany('changeHistory', { boardId, $or: [{ _id: rowId }, { restoredFromId: rowId }] });
  }
});
