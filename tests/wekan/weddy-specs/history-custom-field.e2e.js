'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('Card History replays and restores a REST custom field edit', async ({ boardPage: page, board, user }) => {
  const boardId = board.boardId;
  const { _id: cardId, listId } = db.findOne('cards', { boardId });
  const scope = { boardId, entityId: cardId, group: 'customFields' };
  const headers = { Authorization: `Bearer ${user.token}` };
  const base = `/api/boards/${boardId}`;
  const field = await page.request.post(`${base}/custom-fields`, {
    headers, data: { name: 'Review field', type: 'text' },
  });
  expect(field.status()).toBe(200);
  const { _id: fieldId } = await field.json();
  const other = await page.request.post(`${base}/custom-fields`, {
    headers, data: { name: 'Other field', type: 'text' },
  });
  expect(other.status()).toBe(200);
  const { _id: otherId } = await other.json();
  db.updateOne('cards', { _id: cardId }, { $set: { customFields: [
    { _id: fieldId, value: null }, { _id: otherId, value: 'Unchanged' },
  ] } });
  const value = () => db.findOne('cards', { _id: cardId }).customFields.find(f => f._id === fieldId).value;
  const edit = async value => {
    const cardPath = `${base}/lists/${listId}/cards/${cardId}`;
    const current = await page.request.get(cardPath, { headers });
    expect(current.status()).toBe(200);
    const etag = current.headers().etag;
    expect(etag).toBeTruthy();
    const response = await page.request.post(`${cardPath}/customFields/${fieldId}`, {
      headers: { ...headers, 'If-Match': etag }, data: { value },
    });
    expect(response.status()).toBe(200);
  };
  const replay = async (method, result) => {
    const response = await page.request.post(`/_methods/changeHistory.${method}`, { data: [boardId] });
    expect(response.status()).toBe(200);
    expect((await response.json()).result).toMatchObject(result);
  };
  const rejectStale = async (method, key, changedId) => {
    const saved = db.findOne('cards', { _id: cardId }).customFields;
    const newer = saved.map(entry => entry._id === changedId ? { ...entry, value: 'Newer edit' } : entry);
    db.updateOne('cards', { _id: cardId }, { $set: { customFields: newer } });
    const response = await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] });
    const outcome = await response.json();
    if (outcome.error) expect(outcome.error).toBe('history-conflict');
    else expect(outcome.result[key]).toBe(false);
    expect(db.findOne('cards', { _id: cardId }).customFields).toEqual(newer);
    db.updateOne('cards', { _id: cardId }, { $set: { customFields: saved } });
  };
  try {
    const first = 'Review notes\n日本語';
    await edit(first);
    const change = db.findOne('changeHistory', { ...scope, changeType: 'edited' });
    expect(change?.newContent.value).toContainEqual({ _id: fieldId, value: first });
    await rejectStale('undoLast', 'undone', otherId);
    await replay('undoLast', { undone: true });
    expect(value()).toBeNull();
    await rejectStale('redoLast', 'redone', fieldId);
    await replay('redoLast', { redone: true });
    expect(value()).toBe(first);
    await edit('Replacement');

    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const row = page.locator(`.js-history-row[data-id="${change._id}"]`);
    await expect(row.locator('.history-content')).toContainText('Review field: — → Review notes 日本語');
    await expect(row.locator('.history-content')).not.toContainText('Unchanged');
    await expect(row.locator('.history-content')).not.toContainText(fieldId);
    await expect(page.locator('.history-content').filter({ hasText: 'Review field: Review notes 日本語 → Replacement' })).toHaveCount(1);
    await row.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(value).toBe(first);
  } finally {
    db.deleteMany('changeHistory', scope);
    db.deleteMany('customFields', { _id: fieldId });
    db.deleteMany('customFields', { _id: otherId });
  }
});
