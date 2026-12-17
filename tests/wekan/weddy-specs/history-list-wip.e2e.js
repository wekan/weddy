'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithToken } = require('../tests/playwright/helpers/auth');
const db = require('../tests/playwright/helpers/db');
const words = require('../imports/i18n/data/en.i18n.json');

for (const source of ['REST', 'board methods']) {
  test(`List History shows and restores a WIP limit from ${source}`, async ({ page, board, user }) => {
    const boardId = board.boardId;
    const [listId] = board.listIds;
    const history = { boardId, entityId: listId, entityType: 'list', 'newContent.field': 'wipLimit' };
    const limit = { value: 3, enabled: true, soft: false };
    async function setLimit(wipLimit) {
      const path = `/api/boards/${boardId}/lists/${listId}`;
      const headers = { Authorization: `Bearer ${user.token}` };
      const current = await page.request.get(path, { headers });
      expect(current.status()).toBe(200);
      const etag = current.headers().etag;
      expect(etag).toBeTruthy();
      const response = await page.request.put(path, {
        headers: { ...headers, 'If-Match': etag },
        data: { wipLimit },
      });
      expect(response.status()).toBe(200);
    }
    async function replayLimit(before, after) {
      for (const [method, key, expected] of [['undoLast', 'undone', before], ['redoLast', 'redone', after]]) {
        const response = await page.request.post(`/_methods/changeHistory.${method}`, { data: [boardId] });
        expect(response.status()).toBe(200);
        expect(await response.json()).toMatchObject({ result: { [key]: true } });
        await expect.poll(() => db.findOne('lists', { _id: listId }).wipLimit).toMatchObject(expected);
      }
    }
    try {
      await loginWithToken(page, user.id, user.token);
      if (source === 'REST') {
        await setLimit(limit);
      } else {
        await page.goto(`/b/${boardId}/${board.slug}`);
        await page.evaluate(async ([id, value]) => {
          await Meteor.callAsync('applyWipLimit', id, value);
          await Meteor.callAsync('enableWipLimit', id);
        }, [listId, limit.value]);
        await replayLimit({ ...limit, enabled: false }, limit);
      }
      const row = db.findOne('changeHistory', { ...history, 'newContent.value.value': limit.value, 'newContent.value.enabled': true });
      expect(row?.newContent.value).toMatchObject(limit);
      await setLimit({ value: 8, enabled: false, soft: true });
      await replayLimit(limit, { value: 8, enabled: false, soft: true });

      await page.goto(`/b/${boardId}/history?list=${listId}`);
      const entry = page.locator(`.js-history-row[data-id="${row._id}"]`);
      await expect(entry.locator('.history-content')).toContainText(
        `3 · ${words['enable-wip-limit']}: ${words.yes} · ${words['soft-wip-limit']}: ${words.no}`,
      );
      const changed = db.findOne('changeHistory', { ...history, 'newContent.value.value': 8 });
      const summary = page.locator(`.js-history-row[data-id="${changed._id}"] .history-content`);
      await expect(summary).toHaveText(
        `3 · ${words['enable-wip-limit']}: ${words.yes} · ${words['soft-wip-limit']}: ${words.no} → ` +
        `8 · ${words['enable-wip-limit']}: ${words.no} · ${words['soft-wip-limit']}: ${words.yes}`,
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
}

test('History distinguishes WIP and bulk checklist clears from incomplete edits', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const [listId] = board.listIds;
  const { _id: cardId } = db.findOne('cards', { boardId, listId });
  const checklistId = db.uid('checklist');
  const ids = [];
  try {
    db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Release' });
    for (const [scope, field, value, text, query] of [
      [{ entityType: 'list', entityId: listId, group: 'title' }, 'wipLimit', { value: 4 }, '4', 'list=' + listId],
      [{ entityType: 'checklist', entityId: checklistId, group: 'checklists', cardId }, 'checklistItemsAsText',
        [{ title: 'Review', value: { isFinished: true } }], '[x] Review', 'card=' + cardId],
    ]) {
      const known = { field, value };
      const cleared = { field, value: null };
      const expected = new Map();
      for (const [changeType, previousContent, newContent, summary] of [
        ['added', null, known, '— → ' + text],
        ['removed', known, null, text + ' → —'],
        ['edited', known, cleared, text + ' → —'],
        ['edited', cleared, known, '— → ' + text],
        ['edited', known, null, text],
        ['edited', null, known, text],
        ['edited', known, { field }, text],
        ['edited', { field: 'title', value }, known, text],
      ]) {
        const id = db.uid('history');
        ids.push(id);
        db.insertOne('changeHistory', { _id: id, boardId, ...scope, userId: user.id, createdAt: new Date(),
          changeType, previousContent, newContent });
        expected.set(id, summary);
      }
      await page.goto(`/b/${boardId}/history?${query}`);
      for (const [id, summary] of expected) {
        await expect(page.locator(`.js-history-row[data-id="${id}"] .history-content`)).toHaveText(summary);
      }
    }
  } finally {
    db.deleteMany('changeHistory', { _id: { $in: ids } });
    db.deleteOne('checklists', { _id: checklistId });
  }
});
