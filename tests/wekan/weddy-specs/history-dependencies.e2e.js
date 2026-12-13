'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken } = require('../tests/playwright/helpers/auth');

test('Card History shows and restores dependency edits and removal', async ({ page, user, board }) => {
  const boardId = board.boardId;
  const cardId = db.findCardIdByTitle({ boardId, title: 'Alpha Card' });
  const targetId = db.findCardIdByTitle({ boardId, title: 'Beta Card' });
  const url = `/api/boards/${boardId}/cards/${cardId}/dependencies`;
  const headers = { Authorization: `Bearer ${user.token}` };
  const added = await page.request.post(url, { headers, data: { cardId: targetId, type: 'blocks' } });
  expect(added.status()).toBe(200);
  const updated = await page.request.put(`${url}/${targetId}`, { headers, data: { type: 'is-blocked-by' } });
  expect(updated.status()).toBe(200);
  const removed = await page.request.delete(`${url}/${targetId}`, { headers });
  expect(removed.status()).toBe(200);
  await loginWithToken(page, user.id, user.token);
  await page.goto(`/b/${boardId}/history?card=${cardId}`);
  const rows = page.locator('.js-history-row');
  for (const summary of ['— → Blocks: Beta Card',
    'Blocks: Beta Card → Is blocked by: Beta Card', 'Is blocked by: Beta Card → —']) {
    await expect(rows.filter({ hasText: summary })).toHaveCount(1);
  }
  const readDependencies = () => db.findOne('cards', { _id: cardId }).cardDependencies ?? [];
  const scope = { boardId, entityId: cardId, 'newContent.field': 'cardDependencies' };
  for (const [summary, expected] of [
    ['Blocks: Beta Card → Is blocked by: Beta Card', [{ cardId: targetId, type: 'is-blocked-by' }]],
    ['Is blocked by: Beta Card → —', []],
  ]) {
    const row = rows.filter({ has: page.locator('.history-content').getByText(summary, { exact: true }) });
    const rowId = await row.getAttribute('data-id');
    await row.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(readDependencies).toMatchObject(expected);
    await expect.poll(() => db.findOne('changeHistory', { ...scope, restoredFromId: rowId }))
      .toMatchObject({ changeType: 'restored', newContent: { value: expected } });
  }
});
