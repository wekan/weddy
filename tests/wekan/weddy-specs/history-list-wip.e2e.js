'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithToken } = require('../tests/playwright/helpers/auth');
const db = require('../tests/playwright/helpers/db');
const words = require('../imports/i18n/data/en.i18n.json');

test('List History shows and restores a REST WIP limit', async ({ page, board, user }) => {
  const boardId = board.boardId;
  const listId = db.findOne('lists', { boardId })._id;
  const history = { boardId, entityId: listId, entityType: 'list', 'newContent.field': 'wipLimit' };
  const limit = { value: 3, enabled: true, soft: false };
  async function setLimit(wipLimit) {
    const response = await page.request.put(`/api/boards/${boardId}/lists/${listId}`, {
      headers: { Authorization: `Bearer ${user.token}` },
      data: { wipLimit },
    });
    expect(response.status()).toBe(200);
  }
  try {
    await setLimit(limit);
    const row = db.findOne('changeHistory', { ...history, 'newContent.value.value': 3 });
    expect(row?.newContent.value).toMatchObject(limit);
    await setLimit({ value: 8, enabled: false, soft: true });

    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/history?list=${listId}`);
    const entry = page.locator(`.js-history-row[data-id="${row._id}"]`);
    await expect(entry.locator('.history-content')).toHaveText(
      `3 · ${words['enable-wip-limit']}: ${words.yes} · ${words['soft-wip-limit']}: ${words.no}`,
    );
    await entry.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('lists', { _id: listId }).wipLimit).toMatchObject(limit);
    await expect.poll(() => db.findOne('changeHistory', { ...history, restoredFromId: row._id }))
      .toMatchObject({ changeType: 'restored', newContent: { value: limit } });
  } finally {
    db.deleteMany('changeHistory', history);
  }
});
