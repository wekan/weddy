'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithToken } = require('../tests/playwright/helpers/auth');
const db = require('../tests/playwright/helpers/db');

for (const [entityType, collection] of [['list', 'lists'], ['swimlane', 'swimlanes']]) {
  test(`History shows and restores ${entityType} titles changed through REST`, async ({ page, board, user }) => {
    const boardId = board.boardId;
    const { _id: entityId, title: originalTitle } = db.findOne(collection, { boardId });
    const scope = { boardId, entityId, entityType, 'newContent.field': 'title' };
    const firstTitle = 'Review <first>';
    const secondTitle = 'Review final';
    try {
      for (const title of [firstTitle, secondTitle]) {
        const response = await page.request.put(`/api/boards/${boardId}/${collection}/${entityId}`, {
          headers: { Authorization: `Bearer ${user.token}` },
          data: { title },
        });
        expect(response.status()).toBe(200);
      }

      const first = db.findOne('changeHistory', { ...scope, 'newContent.value': firstTitle });
      const second = db.findOne('changeHistory', { ...scope, 'newContent.value': secondTitle });
      expect(first?.previousContent.value).toBe(originalTitle);
      expect(second?.previousContent.value).toBe(firstTitle);

      await loginWithToken(page, user.id, user.token);
      await page.goto(`/b/${boardId}/history?${entityType}=${entityId}`);
      const row = id => page.locator(`.js-history-row[data-id="${id}"]`);
      await expect(row(first._id).locator('.history-content')).toHaveText(firstTitle);
      await expect(row(second._id).locator('.history-content')).toHaveText(secondTitle);
      await row(first._id).locator('.js-history-select').check();
      await page.locator('.js-history-restore').click();

      await expect.poll(() => db.findOne(collection, { _id: entityId }).title).toBe(firstTitle);
      await expect.poll(() => db.findOne('changeHistory', { ...scope, restoredFromId: first._id }))
        .toMatchObject({ changeType: 'restored', newContent: { field: 'title', value: firstTitle } });
    } finally {
      db.deleteMany('changeHistory', scope);
    }
  });
}
