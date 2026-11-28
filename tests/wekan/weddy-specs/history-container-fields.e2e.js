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
