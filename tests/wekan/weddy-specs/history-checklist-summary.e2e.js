'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithToken } = require('../tests/playwright/helpers/auth');
const db = require('../tests/playwright/helpers/db');
const words = require('../imports/i18n/data/en.i18n.json');

test('Card History shows checklist history and restores visibility values', async ({ page, board, user }) => {
  const boardId = board.boardId;
  const cardId = db.findOne('cards', { boardId })._id;
  const checklistId = db.uid('checklist');
  const itemId = db.uid('checklist-item');
  const openItemId = db.uid('checklist-item');
  const cases = [
    { entityType: 'checklistItem', entityId: itemId, field: 'isFinished', value: true, label: 'completed' },
    { entityType: 'checklist', entityId: checklistId, field: 'hideCheckedChecklistItems', value: false, label: 'hideCheckedChecklistItems' },
    { entityType: 'checklist', entityId: checklistId, field: 'hideAllChecklistItems', value: true, label: 'hideAllChecklistItems' },
  ].map(entry => ({ ...entry, id: db.uid('checklist-history') }));
  try {
    db.insertOne('checklists', {
      _id: checklistId, boardId, cardId, title: 'Tasks',
      hideCheckedChecklistItems: true, hideAllChecklistItems: false, showChecklistAtMinicard: true,
    });
    db.insertOne('checklistItems', {
      _id: itemId, boardId, cardId, checklistId, title: 'Reviewed', sort: 0, isFinished: true,
    });
    db.insertOne('checklistItems', {
      _id: openItemId, boardId, cardId, checklistId, title: 'Pending', sort: 1, isFinished: false,
    });
    for (const { id, entityType, entityId, field, value } of cases) {
      db.insertOne('changeHistory', {
        _id: id, boardId, cardId, entityId, entityType, userId: user.id,
        group: 'checklists', changeType: 'edited', createdAt: new Date(),
        previousContent: { field, value: !value },
        newContent: { field, value },
      });
    }
    await loginWithToken(page, user.id, user.token);
    const cardUrl = `/b/${boardId}/${board.slug}/${cardId}`;
    const checklist = page.locator(`.js-checklist[data-checklist="${checklistId}"]`);
    const boardUrl = `/b/${boardId}/${board.slug}`;
    const minicard = page.locator(`.minicard-checklist[data-checklist="${checklistId}"]`);
    await page.goto(boardUrl);
    await expect(minicard.locator('.js-checklist-item')).toHaveCount(1);
    await expect(minicard.locator('.js-checklist-item')).toContainText('Pending');
    await page.goto(cardUrl);
    await expect(checklist.locator(`.js-checklist-item[data-item="${itemId}"]`)).toBeHidden();
    await expect(checklist.locator(`.js-checklist-item[data-item="${openItemId}"]`)).toBeVisible();
    await expect(checklist.locator('.checklist-progress-text')).toHaveText('50%');
    await page.goto('/b/' + boardId + '/history?card=' + cardId);
    for (const { id, value, label } of cases) {
      const row = page.locator('.js-history-row[data-id="' + id + '"]');
      await expect(row.locator('.history-group')).toHaveText(words[label]);
      await expect(row.locator('.history-content')).toHaveText(`${words[value ? 'no' : 'yes']} → ${words[value ? 'yes' : 'no']}`);
    }
    const visibilityRows = cases.filter(entry => entry.entityType === 'checklist');
    for (const { id } of visibilityRows) {
      await page.locator(`.js-history-select[value="${id}"]`).check();
    }
    await page.locator('.js-history-restore').click();
    for (const { id, field, value } of visibilityRows) {
      await expect.poll(() => db.findOne('checklists', { _id: checklistId })[field]).toBe(value);
      await expect.poll(() => db.findOne('changeHistory', { boardId, restoredFromId: id }))
        .toMatchObject({ cardId, entityId: checklistId, changeType: 'restored', newContent: { field, value } });
    }
    await page.goto(cardUrl);
    await expect(checklist.locator('.js-checklist-item')).toHaveCount(0);
    await expect(checklist.locator('.checklist-progress-text')).toHaveText('50%');
    await page.goto(boardUrl);
    await expect(minicard).toBeVisible();
    await expect(minicard.locator('.js-checklist-item')).toHaveCount(0);
  } finally {
    const ids = cases.map(entry => entry.id);
    db.deleteMany('changeHistory', { boardId, $or: [{ _id: { $in: ids } }, { restoredFromId: { $in: ids } }] });
    db.deleteMany('checklistItems', { _id: { $in: [itemId, openItemId] } });
    db.deleteMany('checklists', { _id: checklistId });
  }
});

async function checkChecklistConflict(page, boardId, method, key, collection, id, field, expected) {
  const selector = { _id: id };
  const newer = field === 'title' ? 'Newer edit' : !expected;
  db.updateOne(collection, selector, { $set: { [field]: newer } });
  const response = await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] });
  const outcome = await response.json();
  if (outcome.error) expect(outcome.error).toBe('history-conflict');
  else expect(outcome.result[key]).toBe(false);
  expect(db.findOne(collection, selector)[field]).toBe(newer);
  db.updateOne(collection, selector, { $set: { [field]: expected } });
}

async function replayHistoryEdit(page, boardId, checkValue, before, after, target) {
  for (const [method, key, value] of [
    ['undoLast', 'undone', before], ['redoLast', 'redone', after],
  ]) {
    if (target) {
      await checkChecklistConflict(page, boardId, method, key, ...target, method === 'undoLast' ? after : before);
    }
    const response = await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] });
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ result: { [key]: true } });
    await expect.poll(checkValue).toBe(value);
  }
}

for (const source of ['the card', 'REST']) {
  test(`Card History restores checklist item completion from ${source}`, async ({ page, board, user }) => {
    const boardId = board.boardId;
    const cardId = db.findOne('cards', { boardId })._id;
    const checklistId = db.uid('checklist');
    const itemId = db.uid('checklist-item');
    const history = { boardId, cardId, entityId: itemId, entityType: 'checklistItem' };
    try {
      db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Tasks', sort: 0 });
      db.insertOne('checklistItems', {
        _id: itemId, boardId, cardId, checklistId, title: 'Review', sort: 0, isFinished: false,
      });
      await loginWithToken(page, user.id, user.token);
      await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
      const toggle = page.locator(`.js-checklist-item[data-item="${itemId}"] .js-toggle-checklist-item button`);
      async function setCompletion(isFinished) {
        if (source === 'the card') {
          await toggle.click();
          return;
        }
        const url = `/api/boards/${boardId}/cards/${cardId}/checklists/${checklistId}/items/${itemId}`;
        const response = await page.request.put(url, {
          headers: { Authorization: `Bearer ${user.token}` },
          data: { isFinished },
        });
        expect(response.status()).toBe(200);
      }
      await setCompletion(true);
      const completed = { ...history, 'newContent.field': 'isFinished', 'newContent.value': true };
      await expect.poll(() => db.findOne('changeHistory', completed)).toMatchObject({
        previousContent: { field: 'isFinished', value: false },
      });
      const rowId = db.findOne('changeHistory', completed)._id;
      await replayHistoryEdit(page, boardId,
        () => db.findOne('checklistItems', { _id: itemId }).isFinished, false, true, ['checklistItems', itemId, 'isFinished']);
      await page.reload();
      await setCompletion(false);
      await expect.poll(() => db.findOne('checklistItems', { _id: itemId }).isFinished).toBe(false);
      await page.goto('/b/' + boardId + '/history?card=' + cardId);
      const reopened = db.findOne('changeHistory', { ...history, 'newContent.field': 'isFinished', 'newContent.value': false });
      await expect(page.locator(`.js-history-row[data-id="${rowId}"] .history-content`)).toHaveText('No → Yes');
      await expect(page.locator(`.js-history-row[data-id="${reopened._id}"] .history-content`)).toHaveText('Yes → No');
      await page.locator('.js-history-select[value="' + rowId + '"]').check();
      await page.locator('.js-history-restore').click();
      await expect.poll(() => db.findOne('checklistItems', { _id: itemId }).isFinished).toBe(true);
      await expect.poll(() => db.findOne('changeHistory', { boardId, restoredFromId: rowId }))
        .toMatchObject({ cardId, entityId: itemId, changeType: 'restored', newContent: { field: 'isFinished', value: true } });
    } finally {
      db.deleteMany('changeHistory', history);
      db.deleteMany('checklistItems', { _id: itemId });
      db.deleteMany('checklists', { _id: checklistId });
    }
  });
}

for (const source of ['the card', 'REST']) {
  test(`Card History restores checklist and item titles from ${source}`, async ({ page, board, user }) => {
    const boardId = board.boardId;
    const cardId = db.findOne('cards', { boardId })._id;
    const checklistId = db.uid('checklist');
    const itemId = db.uid('checklist-item');
    const entities = [
      { id: checklistId, collection: 'checklists', title: 'Review tasks' },
      { id: itemId, collection: 'checklistItems', title: 'Review draft' },
    ];
    try {
      db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Tasks', sort: 0 });
      db.insertOne('checklistItems', {
        _id: itemId, boardId, cardId, checklistId, title: 'Draft', sort: 0, isFinished: false,
      });
      await loginWithToken(page, user.id, user.token);
      await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
      const checklist = page.locator(`.js-checklist[data-checklist="${checklistId}"]`);
      const checklistTitle = checklist.locator('h4.title');
      const itemTitle = checklist.locator('.js-checklist-item .item-title');
      async function rename(title, item) {
        if (source === 'REST') {
          const base = `/api/boards/${boardId}/cards/${cardId}/checklists/${checklistId}`;
          const response = await page.request.put(item ? `${base}/items/${itemId}` : base, {
            headers: { Authorization: `Bearer ${user.token}` },
            data: { title },
          });
          expect(response.status()).toBe(200);
          return;
        }
        if (item) {
          await itemTitle.click();
          const form = checklist.locator('form.js-edit-checklist-item');
          await form.locator('textarea').fill(title);
          await form.locator('button.js-submit-edit-checklist-item-form').click();
          await expect(itemTitle).toHaveText(title);
        } else {
          await checklistTitle.click();
          const editor = checklist.locator('form.js-edit-checklist-title textarea');
          await editor.fill(title);
          await editor.press('Control+Enter');
          await expect(checklistTitle).toHaveText(title);
        }
      }
      await rename(entities[0].title, false);
      await replayHistoryEdit(page, boardId,
        () => db.findOne('checklists', { _id: checklistId }).title, 'Tasks', entities[0].title, ['checklists', checklistId, 'title']);
      await page.reload();
      await rename(entities[1].title, true);
      await replayHistoryEdit(page, boardId,
        () => db.findOne('checklistItems', { _id: itemId }).title, 'Draft', entities[1].title, ['checklistItems', itemId, 'title']);
      await page.reload();
      await rename('Later tasks', false);
      await rename('Later draft', true);
      await page.goto('/b/' + boardId + '/history?card=' + cardId);
      for (const entity of entities) {
        const row = db.findOne('changeHistory', {
          boardId, cardId, entityId: entity.id, 'newContent.field': 'title', 'newContent.value': entity.title,
        });
        expect(row).not.toBeNull();
        const previous = entity.collection === 'checklists' ? 'Tasks' : 'Draft';
        await expect(page.locator(`.js-history-row[data-id="${row._id}"] .history-content`))
          .toContainText(`${previous} → ${entity.title}`);
        await page.locator(`.js-history-select[value="${row._id}"]`).check();
      }
      await page.locator('.js-history-restore').click();
      for (const entity of entities) {
        await expect.poll(() => db.findOne(entity.collection, { _id: entity.id }).title).toBe(entity.title);
        await expect.poll(() => db.findOne('changeHistory', {
          boardId, cardId, entityId: entity.id, changeType: 'restored',
        })).toMatchObject({ newContent: { field: 'title', value: entity.title } });
      }
    } finally {
      db.deleteMany('changeHistory', { boardId, entityId: { $in: [checklistId, itemId] } });
      db.deleteMany('checklistItems', { _id: itemId });
      db.deleteMany('checklists', { _id: checklistId });
    }
  });
}

test('Card History records visibility edits from checklist controls', async ({ page, board, user }) => {
  const boardId = board.boardId;
  const cardId = db.findOne('cards', { boardId })._id;
  const checklistId = db.uid('checklist');
  const fields = ['hideCheckedChecklistItems', 'hideAllChecklistItems'];
  const recorded = { boardId, cardId, entityId: checklistId, entityType: 'checklist', changeType: 'edited' };
  try {
    db.insertOne('checklists', {
      _id: checklistId, boardId, cardId, title: 'Tasks', sort: 0,
    });
    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
    const form = page.locator(`.js-checklist[data-checklist="${checklistId}"] .js-checklist-visibility`);
    for (const field of fields) {
      const button = form.locator(`button[name="${field}"]`);
      await expect(button).toHaveAttribute('aria-pressed', 'false');
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect.poll(() => db.findOne('changeHistory', { ...recorded, 'newContent.field': field }))
        .toMatchObject({ previousContent: { field, value: false }, newContent: { field, value: true } });
      await replayHistoryEdit(page, boardId,
        () => db.findOne('checklists', { _id: checklistId })[field], false, true, ['checklists', checklistId, field]);
      await page.reload();
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'false');
      await expect.poll(() => db.findOne('changeHistory', {
        ...recorded, 'newContent.field': field, 'newContent.value': false,
      })).toMatchObject({ previousContent: { field, value: true }, newContent: { field, value: false } });
    }
  } finally {
    db.deleteMany('changeHistory', { boardId, entityId: checklistId });
    db.deleteMany('checklists', { _id: checklistId });
  }
});

test('Card History shows bulk checklist text changes before and after', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const checklistId = db.uid('checklist');
  const rowId = db.uid('checklist-history');
  const snapshot = isFinished => ({ field: 'checklistItemsAsText',
    value: [{ title: 'Keep me', value: { isFinished } }] });
  try {
    db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Checklist' });
    db.insertOne('changeHistory', {
      _id: rowId, boardId, cardId, entityId: checklistId, entityType: 'checklist',
      group: 'checklists', userId: user.id, changeType: 'edited', createdAt: new Date(),
      previousContent: snapshot(false), newContent: snapshot(true),
    });
    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    await expect(page.locator(`.js-history-row[data-id="${rowId}"] .history-content`))
      .toHaveText('[ ] Keep me → [x] Keep me');
  } finally {
    db.deleteOne('changeHistory', { _id: rowId });
    db.deleteOne('checklists', { _id: checklistId });
  }
});

test('Checklist minicard visibility can be changed and restored from History', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const checklistId = db.uid('checklist');
  const itemId = db.uid('checklist-item');
  const boardUrl = `/b/${boardId}/${board.slug}`;
  const minicard = page.locator(`.minicard-checklist[data-checklist="${checklistId}"]`);
  const scope = { boardId, cardId, entityId: checklistId, entityType: 'checklist' };
  try {
    db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Minicard tasks', sort: 0 });
    db.insertOne('checklistItems', { _id: itemId, boardId, cardId, checklistId, title: 'Review draft', sort: 0 });
    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
    const toggle = page.locator(`.js-checklist[data-checklist="${checklistId}"] button[name="showChecklistAtMinicard"]`);
    await toggle.click();
    await expect.poll(() => db.findOne('checklists', { _id: checklistId }).showChecklistAtMinicard).toBe(true);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await page.goto(boardUrl);
    await expect(minicard).toContainText('Review draft');
    await page.goto(`${boardUrl}/${cardId}`);
    await toggle.click();
    await expect.poll(() => db.findOne('checklists', { _id: checklistId }).showChecklistAtMinicard).toBe(false);
    await page.goto(boardUrl);
    await expect(minicard).toHaveCount(0);
    for (const [action, result, visible] of [
      ['undoLast', 'undone', true], ['redoLast', 'redone', false],
    ]) {
      await checkChecklistConflict(page, boardId, action, result, 'checklists', checklistId, 'showChecklistAtMinicard', !visible);
      const response = await page.request.post('/_methods/changeHistory.' + action, { data: [boardId] });
      expect(response.status()).toBe(200);
      expect((await response.json()).result[result]).toBe(true);
      await page.reload();
      if (visible) await expect(minicard).toContainText('Review draft');
      else await expect(minicard).toHaveCount(0);
    }
    const row = db.findOne('changeHistory', { ...scope, 'newContent.value': true });
    expect(row.previousContent).toEqual({ field: 'showChecklistAtMinicard', value: false });
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const entry = page.locator(`.js-history-row[data-id="${row._id}"]`);
    await expect(entry.locator('.history-group')).toHaveText(words.showChecklistAtMinicard);
    await expect(entry.locator('.history-content')).toHaveText('No → Yes');
    await entry.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('checklists', { _id: checklistId }).showChecklistAtMinicard).toBe(true);
    await page.goto(boardUrl);
    await expect(minicard).toContainText('Review draft');
  } finally {
    db.deleteMany('changeHistory', scope);
    db.deleteOne('checklistItems', { _id: itemId });
    db.deleteOne('checklists', { _id: checklistId });
  }
});

for (const [entityType, field] of [
  ['checklist', 'dueAt'], ['checklistItem', 'dueAt'],
  ['checklist', 'resetInterval'], ['checklist', 'hideCheckedChecklistItems'],
  ['checklist', 'hideAllChecklistItems'], ['checklist', 'showChecklistAtMinicard'],
  ['checklistItem', 'isFinished'], ['checklistItem', 'assigneeId'],
]) {
  for (const changeType of ['added', 'removed']) {
    test(`History replays a ${entityType} ${field} ${changeType} with one snapshot`, async ({ boardPage: page, board, user }) => {
      const { boardId } = board;
      const { _id: cardId } = db.findOne('cards', { boardId });
      const checklistId = db.uid('checklist');
      const itemId = db.uid('item');
      const entityId = entityType === 'checklist' ? checklistId : itemId;
      const collection = entityType + 's';
      const at = new Date('2027-02-01T10:20:00.123Z');
      const [value, fallback, conflict] = {
        dueAt: [at, null, new Date('2028-04-04T10:00:00Z')],
        assigneeId: [user.id, null, db.uid('other-user')],
        resetInterval: ['weekly', 'none', 'daily'],
      }[field] || [true, false, null];
      const snapshot = field === 'dueAt' ? { field, isDate: true, value: at.getTime() } : { field, value };
      const read = () => {
        const current = db.findOne(collection, { _id: entityId })[field];
        return field === 'dueAt' && current != null ? new Date(current) : current ?? fallback;
      };
      const added = changeType === 'added';
      const _id = db.uid('checklist-field');
      try {
        db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Review', sort: 0 });
        db.insertOne('checklistItems', { _id: itemId, checklistId, boardId, cardId, title: 'Read', sort: 0 });
        db.insertOne('changeHistory', {
          _id, boardId, cardId, entityId, entityType, userId: user.id, group: 'checklists',
          changeType, createdAt: new Date(), undone: false,
          previousContent: added ? null : snapshot, newContent: added ? snapshot : null,
        });
        for (const [method, key, set] of [['undoLast', 'undone', added], ['redoLast', 'redone', !added]]) {
          const selector = { _id: entityId };
          const newer = conflict ?? !set;
          db.updateOne(collection, selector, { $set: { [field]: newer } });
          const replay = async () => (await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] })).json();
          const blocked = await replay();
          if (blocked.error) expect(blocked.error).toBe('history-conflict');
          else expect(blocked.result[key]).toBe(false);
          expect(read()).toEqual(newer);
          db.updateOne(collection, selector, set ? { $set: { [field]: value } } : { $unset: { [field]: '' } });
          expect(await replay()).toMatchObject({ result: { [key]: true } });
          expect(read()).toEqual(set ? fallback : value);
          expect(db.findOne('checklistItems', { _id: itemId }).title).toBe('Read');
        }
      } finally {
        db.deleteMany('changeHistory', { boardId, _id });
        db.deleteOne('checklistItems', { _id: itemId });
        db.deleteOne('checklists', { _id: checklistId });
      }
    });
  }
}

for (const source of ['card details', 'REST']) {
  test(`History records checklist and item deadline edits from ${source}`, async ({ page, board, user }) => {
    const { boardId } = board;
    const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
    const checklistId = db.uid('checklist');
    const itemId = db.uid('checklist-item');
    const at = '2026-10-01T10:20:00.123Z';
    const scope = { boardId, cardId, group: 'checklists', 'newContent.field': 'dueAt' };
    try {
      db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Deadline checklist', sort: 0 });
      db.insertOne('checklistItems', { _id: itemId, boardId, cardId, checklistId, title: 'Deadline item', sort: 0 });
      await loginWithToken(page, user.id, user.token);
      await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
      const url = `/b/${boardId}/cards/${cardId}/checklists/${checklistId}`;
      for (const [id, path] of [[checklistId, url], [itemId, `${url}/items/${itemId}`]]) {
        for (const [dueAt, expectedRows] of [[at, 1], [at, 1], [null, 2], [null, 2]]) {
          const response = source === 'REST'
            ? await page.request.put(path.replace('/b/', '/api/boards/'), {
              headers: { Authorization: `Bearer ${user.token}` }, data: { dueAt },
            })
            : await page.request.post(path + '/due', { form: dueAt ? { at: dueAt } : { delete: '1' } });
          expect(response.status()).toBe(200);
          expect(db.countDocuments('changeHistory', { ...scope, entityId: id })).toBe(expectedRows);
        }
        const rows = db.find('changeHistory', { ...scope, entityId: id });
        expect(rows).toHaveLength(2);
        expect(rows.find(row => row.newContent.isDate)?.newContent.value).toBe(Date.parse(at));
        expect(rows.find(row => row.previousContent.isDate)?.previousContent.value).toBe(Date.parse(at));
        const collection = id === checklistId ? 'checklists' : 'checklistItems';
        const deadline = () => {
          const value = db.findOne(collection, { _id: id }).dueAt;
          return value == null ? null : new Date(value).toISOString();
        };
        await replayHistoryEdit(page, boardId, deadline, at, null);
        const newer = new Date('2026-10-02T10:20:00.000Z');
        const clearedRow = rows.find(row => !row.newContent.isDate);
        const checkConflict = async (method, result, undone) => {
          db.updateOne(collection, { _id: id }, { $set: { dueAt: newer } });
          const response = await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] });
          const outcome = await response.json();
          if (outcome.error) expect(outcome.error).toBe('history-conflict');
          else expect(outcome.result[result]).toBe(false);
          expect(deadline()).toBe(newer.toISOString());
          expect(Boolean(db.findOne('changeHistory', { _id: clearedRow._id }).undone)).toBe(undone);
        };
        try {
          await checkConflict('undoLast', 'undone', false);
          db.updateOne(collection, { _id: id }, { $unset: { dueAt: '' } });
          const undo = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
          expect(await undo.json()).toMatchObject({ result: { undone: true } });
          expect(deadline()).toBe(at);
          await checkConflict('redoLast', 'redone', true);
          db.updateOne(collection, { _id: id }, { $set: { dueAt: new Date(at) } });
          const redo = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
          expect(await redo.json()).toMatchObject({ result: { redone: true } });
          expect(deadline()).toBeNull();
        } finally {
          db.updateOne(collection, { _id: id }, { $unset: { dueAt: '' } });
        }
      }
      await page.goto(`/b/${boardId}/history?card=${cardId}`);
      const datedRows = [];
      const clearedRows = [];
      for (const row of db.find('changeHistory', scope).filter(row => row.changeType !== 'restored')) {
        const entry = page.locator(`.js-history-row[data-id="${row._id}"]`);
        await expect(entry.locator('.history-group')).toHaveText(words['card-due']);
        await expect(entry.locator('.history-content')).toHaveText(row.newContent.isDate ? /^— → .+$/ : /^.+ → —$/);
        (row.newContent.isDate ? datedRows : clearedRows).push(row._id);
      }
      for (const [ids, expected] of [[datedRows, at], [clearedRows, null]]) {
        expect(ids).toHaveLength(2);
        const response = await page.request.post('/_methods/changeHistory.restore', { data: [ids] });
        expect(response.status()).toBe(200);
        expect(await response.json()).toMatchObject({ result: { restored: 2 } });
        for (const [collection, id] of [['checklists', checklistId], ['checklistItems', itemId]]) {
          await expect.poll(() => db.findOne(collection, { _id: id }).dueAt ?? null).toBe(expected);
        }
        for (const restoredFromId of ids) {
          await expect.poll(() => db.findOne('changeHistory', { ...scope, restoredFromId }))
            .toMatchObject({
              changeType: 'restored',
              previousContent: { field: 'dueAt', value: expected ? null : Date.parse(at) },
              newContent: { field: 'dueAt', value: expected ? Date.parse(at) : null },
            });
        }
      }
    } finally {
      db.deleteMany('changeHistory', scope);
      db.deleteOne('checklistItems', { _id: itemId });
      db.deleteOne('checklists', { _id: checklistId });
    }
  });
}

test('History names the assignee when a checklist item is assigned and cleared', async ({ page, board, user, user2 }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const checklistId = db.uid('checklist');
  const itemId = db.uid('checklist-item');
  const scope = { boardId, cardId, entityId: itemId, 'newContent.field': 'assigneeId' };
  try {
    db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Checklist', sort: 0 });
    db.insertOne('checklistItems', { _id: itemId, boardId, cardId, checklistId, title: 'Review', sort: 0 });
    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
    const url = `/b/${boardId}/cards/${cardId}/checklists/${checklistId}/items/${itemId}/assignee`;
    db.addBoardMember({ boardId, userId: user2.id });
    for (const userId of [user2.id, '']) {
      const response = await page.request.post(url, { form: { userId } });
      expect(response.status()).toBe(200);
    }
    const assignment = () => db.findOne('checklistItems', { _id: itemId }).assigneeId || null;
    const rows = db.find('changeHistory', scope);
    await replayHistoryEdit(page, boardId, assignment, user2.id, null);
    const clearedRow = rows.find(row => !row.newContent.value);
    try {
      db.updateOne('checklistItems', { _id: itemId }, { $set: { assigneeId: user.id } });
      const undo = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
      const outcome = await undo.json();
      if (outcome.error) expect(outcome.error).toBe('history-conflict');
      else expect(outcome.result).toMatchObject({ undone: false });
      expect(assignment()).toBe(user.id);
      expect(db.findOne('changeHistory', { _id: clearedRow._id }).undone).not.toBe(true);
    } finally {
      db.updateOne('checklistItems', { _id: itemId }, { $unset: { assigneeId: '' } });
    }
    expect(rows).toHaveLength(2);
    const { username } = db.findOne('users', { _id: user2.id });
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    for (const row of rows) {
      const entry = page.locator(`.js-history-row[data-id="${row._id}"]`);
      await expect(entry.locator('.history-group')).toHaveText('Assignee');
      await expect(entry.locator('.history-content')).toHaveText(
        row.newContent.value ? `Nobody → ${username}` : `${username} → Nobody`);
    }
    for (const assigned of [true, false]) {
      const row = rows.find(candidate => Boolean(candidate.newContent.value) === assigned);
      await page.locator(`.js-history-row[data-id="${row._id}"] .js-history-select`).check();
      await page.locator('.js-history-restore').click();
      await expect.poll(assignment).toBe(assigned ? user2.id : null);
    }
    const members = db.getBoard(boardId).members;
    db.updateOne('boards', { _id: boardId }, { $set: { members: members.filter(member => member.userId !== user2.id) } });
    const assignedRow = rows.find(candidate => candidate.newContent.value);
    const response = await page.request.post('/_methods/changeHistory.restore', { data: [[assignedRow._id]] });
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ result: { restored: 0 } });
    expect(assignment()).toBeNull();
  } finally {
    db.deleteMany('changeHistory', scope);
    db.deleteOne('checklistItems', { _id: itemId });
    db.deleteOne('checklists', { _id: checklistId });
  }
});

test('History retains the details of a removed checklist item', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const checklistId = db.uid('checklist');
  const itemId = db.uid('checklist-item');
  const scope = { boardId, cardId, entityId: itemId, entityType: 'checklistItem', changeType: 'removed' };
  const dueAt = new Date('2026-10-01T10:20:00.000Z');
  try {
    db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Checklist', sort: 0 });
    db.insertOne('checklistItems', {
      _id: itemId, boardId, cardId, checklistId, title: 'Signed review', sort: 3,
      isFinished: true, dueAt, assigneeId: user.id, modifiedAt: new Date(),
    });
    const response = await page.request.delete(`/api/boards/${boardId}/cards/${cardId}/checklists/${checklistId}/items/${itemId}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status()).toBe(200);
    expect(db.findOne('checklistItems', { _id: itemId })).toBeNull();
    const row = db.findOne('changeHistory', scope);
    expect(row.previousContent.document).toMatchObject({
      _id: itemId, checklistId, cardId, boardId, title: 'Signed review', sort: 3,
      isFinished: true, dueAt: dueAt.toISOString(), assigneeId: user.id,
    });
    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const entry = page.locator(`.js-history-row[data-id="${row._id}"]`);
    await expect(entry.locator('.history-content')).toHaveText('Signed review');
    await entry.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('checklistItems', { _id: itemId })).toMatchObject({
      _id: itemId, checklistId, cardId, boardId, title: 'Signed review', sort: 3,
      isFinished: true, dueAt: dueAt.toISOString(), assigneeId: user.id,
    });
    const retry = await page.request.post('/_methods/changeHistory.restore', { data: [[row._id]] });
    expect(await retry.json()).toMatchObject({ result: { restored: 0 } });
    const removedAgain = await page.request.delete(`/api/boards/${boardId}/cards/${cardId}/checklists/${checklistId}/items/${itemId}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(removedAgain.status()).toBe(200);
    const undo = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect(await undo.json()).toMatchObject({ result: { undone: true } });
    expect(db.findOne('checklistItems', { _id: itemId })).toMatchObject({
      checklistId, cardId, title: 'Signed review', sort: 3, isFinished: true,
      dueAt: dueAt.toISOString(), assigneeId: user.id,
    });
    db.updateOne('checklistItems', { _id: itemId }, { $set: { title: 'Edited review' } });
    const conflict = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
    expect((await conflict.json()).result?.redone).not.toBe(true);
    expect(db.findOne('checklistItems', { _id: itemId }).title).toBe('Edited review');
    db.updateOne('checklistItems', { _id: itemId }, { $set: { title: 'Signed review' } });
    const redo = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
    expect(await redo.json()).toMatchObject({ result: { redone: true } });
    expect(db.findOne('checklistItems', { _id: itemId })).toBeNull();
  } finally {
    db.deleteMany('changeHistory', { boardId, cardId, entityId: itemId });
    db.deleteOne('checklistItems', { _id: itemId });
    db.deleteOne('checklists', { _id: checklistId });
  }
});

for (const entryPoint of ['REST', 'collection method', 'rule button']) {
  test(`History retains a removed checklist and its items through ${entryPoint}`, async ({ page, board, user }) => {
    const { boardId } = board;
    const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
    const checklistId = db.uid('checklist');
    const itemId = db.uid('checklist-item');
    const scope = { boardId, cardId, entityId: checklistId, entityType: 'checklist', changeType: 'removed' };
    const ruleId = db.uid('rule');
    const triggerId = db.uid('trigger');
    const actionId = db.uid('action');
    const dueAt = new Date('2026-10-01T10:20:00.000Z');
    const reset = { resetInterval: 'monthly', lastResetAt: '2026-09-10T12:00:00.123Z' };
    try {
      db.insertOne('checklists', {
        _id: checklistId, boardId, cardId, title: 'Release checklist', sort: 2, dueAt,
        showChecklistAtMinicard: true, ...reset, lastResetAt: new Date(reset.lastResetAt),
      });
      db.insertOne('checklistItems', {
        _id: itemId, boardId, cardId, checklistId, title: 'Signed review', sort: 3,
        isFinished: true, dueAt, assigneeId: user.id, modifiedAt: new Date(),
      });
      await loginWithToken(page, user.id, user.token);
      if (entryPoint === 'REST') {
        const response = await page.request.delete(`/api/boards/${boardId}/cards/${cardId}/checklists/${checklistId}`, {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        expect(response.status()).toBe(200);
      } else if (entryPoint === 'collection method') {
        const response = await page.request.post('/_methods/%2Fchecklists%2Fremove', { data: [{ _id: checklistId }] });
        expect(await response.json()).toMatchObject({ result: 1 });
      } else {
        db.insertOne('triggers', { _id: triggerId, boardId, activityType: 'button', buttonType: 'card' });
        db.insertOne('actions', {
          _id: actionId, boardId, actionType: 'removeChecklist', checklistName: 'Release checklist',
        });
        db.insertOne('rules', { _id: ruleId, boardId, triggerId, actionId, title: 'Remove checklist', enabled: true });
        const response = await page.request.post('/_methods/rules.runButton', { data: [ruleId, cardId] });
        expect(response.status()).toBe(200);
      }
      expect(db.findOne('checklists', { _id: checklistId })).toBeNull();
      expect(db.findOne('checklistItems', { _id: itemId })).toBeNull();
      const row = db.findOne('changeHistory', scope);
      expect(row?.previousContent.document).toMatchObject({
        _id: checklistId, boardId, cardId, title: 'Release checklist', sort: 2,
        dueAt: dueAt.toISOString(), showChecklistAtMinicard: true, ...reset,
        items: [{
          _id: itemId, boardId, cardId, checklistId, title: 'Signed review', sort: 3,
          isFinished: true, dueAt: dueAt.toISOString(), assigneeId: user.id,
        }],
      });
      await page.goto(`/b/${boardId}/history?card=${cardId}`);
      const entry = page.locator(`.js-history-row[data-id="${row._id}"]`);
      await expect(entry.locator('.history-content')).toContainText('Release checklist');
      await entry.locator('.js-history-select').check();
      await page.locator('.js-history-restore').click();
      await expect.poll(() => db.findOne('checklists', { _id: checklistId })).toMatchObject({
        boardId, cardId, title: 'Release checklist', sort: 2, dueAt: dueAt.toISOString(),
        showChecklistAtMinicard: true, ...reset,
      });
      expect(db.findOne('checklistItems', { _id: itemId })).toMatchObject({
        boardId, cardId, checklistId, title: 'Signed review', sort: 3,
        isFinished: true, dueAt: dueAt.toISOString(), assigneeId: user.id,
      });
      const retry = await page.request.post('/_methods/changeHistory.restore', { data: [[row._id]] });
      expect(await retry.json()).toMatchObject({ result: { restored: 0 } });
    } finally {
      db.deleteOne('rules', { _id: ruleId });
      db.deleteOne('triggers', { _id: triggerId });
      db.deleteOne('actions', { _id: actionId });
      db.deleteMany('changeHistory', scope);
      db.deleteOne('checklistItems', { _id: itemId });
      db.deleteOne('checklists', { _id: checklistId });
    }
  });
}

test('History undoes and redoes whole checklist removal without overwriting newer changes', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const checklistId = db.uid('checklist');
  const otherChecklistId = db.uid('checklist');
  const firstItemId = db.uid('checklist-item');
  const secondItemId = db.uid('checklist-item');
  const originalReset = { resetInterval: 'weekly', lastResetAt: new Date('2026-09-10T12:00:00.123Z') };
  try {
    db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Original checklist', sort: 0, ...originalReset });
    db.insertOne('checklists', { _id: otherChecklistId, boardId, cardId, title: 'Other checklist', sort: 1 });
    for (const [sort, _id, title] of [[0, firstItemId, 'First item'], [1, secondItemId, 'Second item']]) {
      db.insertOne('checklistItems', { _id, boardId, cardId, checklistId, title, sort, modifiedAt: new Date() });
    }
    const removal = await page.request.delete(`/api/boards/${boardId}/cards/${cardId}/checklists/${checklistId}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(removal.status()).toBe(200);
    await loginWithToken(page, user.id, user.token);
    db.insertOne('checklistItems', {
      _id: secondItemId, boardId, cardId, checklistId: otherChecklistId, title: 'Conflicting item', sort: 0,
      modifiedAt: new Date(),
    });
    const conflict = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect(await conflict.json()).toMatchObject({ result: { undone: false } });
    expect(db.findOne('checklists', { _id: checklistId })).toBeNull();
    expect(db.findOne('checklistItems', { _id: firstItemId })).toBeNull();
    expect(db.findOne('checklistItems', { _id: secondItemId })).toMatchObject({
      checklistId: otherChecklistId, title: 'Conflicting item',
    });
    db.deleteOne('checklistItems', { _id: secondItemId });
    const undo = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect(await undo.json()).toMatchObject({ result: { undone: true } });
    expect(db.findOne('checklists', { _id: checklistId })).toMatchObject({ cardId, title: 'Original checklist' });
    expect(db.findOne('checklistItems', { _id: firstItemId })).toMatchObject({ checklistId, title: 'First item', sort: 0 });
    expect(db.findOne('checklistItems', { _id: secondItemId })).toMatchObject({ checklistId, title: 'Second item', sort: 1 });
    db.updateOne('checklistItems', { _id: secondItemId }, { $set: { title: 'Edited item' } });
    const redoConflict = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
    expect(await redoConflict.json()).toMatchObject({ result: { redone: false } });
    expect(db.findOne('checklists', { _id: checklistId })).toMatchObject({ title: 'Original checklist' });
    expect(db.findOne('checklistItems', { _id: firstItemId })).toMatchObject({ title: 'First item' });
    expect(db.findOne('checklistItems', { _id: secondItemId })).toMatchObject({ title: 'Edited item' });
    db.updateOne('checklistItems', { _id: secondItemId }, { $set: { title: 'Second item' } });
    for (const change of [
      { resetInterval: 'monthly' },
      { lastResetAt: new Date('2026-09-11T12:00:00.456Z') },
    ]) {
      db.updateOne('checklists', { _id: checklistId }, { $set: change });
      const staleRedo = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
      expect(await staleRedo.json()).toMatchObject({ result: { redone: false } });
      const expected = Object.fromEntries(Object.entries({ ...originalReset, ...change }).map(([field, value]) =>
        [field, value instanceof Date ? value.toISOString() : value]));
      expect(db.findOne('checklists', { _id: checklistId })).toMatchObject(expected);
      expect(db.findOne('checklistItems', { _id: firstItemId })).toMatchObject({ checklistId });
      expect(db.findOne('checklistItems', { _id: secondItemId })).toMatchObject({ checklistId });
      db.updateOne('checklists', { _id: checklistId }, { $set: originalReset });
    }
    const redo = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
    expect(await redo.json()).toMatchObject({ result: { redone: true } });
    expect(db.findOne('checklists', { _id: checklistId })).toBeNull();
    expect(db.findOne('checklistItems', { _id: firstItemId })).toBeNull();
    expect(db.findOne('checklistItems', { _id: secondItemId })).toBeNull();
  } finally {
    db.deleteMany('changeHistory', { boardId, cardId, entityId: checklistId });
    db.deleteOne('checklistItems', { _id: firstItemId });
    db.deleteOne('checklistItems', { _id: secondItemId });
    db.deleteOne('checklists', { _id: checklistId });
    db.deleteOne('checklists', { _id: otherChecklistId });
  }
});

test('History records rule-driven checklist completion and reopening', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const checklistId = db.uid('checklist');
  const itemId = db.uid('checklist-item');
  const ruleId = db.uid('rule');
  const triggerId = db.uid('trigger');
  const actionId = db.uid('action');
  const scope = { boardId, cardId, entityId: itemId, entityType: 'checklistItem', changeType: 'edited' };
  try {
    db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Rule checklist', sort: 0 });
    db.insertOne('checklistItems', {
      _id: itemId, boardId, cardId, checklistId, title: 'Review', sort: 0,
      isFinished: false, modifiedAt: new Date(),
    });
    db.insertOne('triggers', { _id: triggerId, boardId, activityType: 'button', buttonType: 'card' });
    db.insertOne('actions', { _id: actionId, boardId, actionType: 'checkAll', checklistName: 'Rule checklist' });
    db.insertOne('rules', { _id: ruleId, boardId, triggerId, actionId, title: 'Change checklist', enabled: true });
    await loginWithToken(page, user.id, user.token);
    for (const [actionType, finished, count] of [['checkAll', true, 1], ['checkAll', true, 1], ['uncheckItem', false, 2]]) {
      db.updateOne('actions', { _id: actionId }, { $set: { actionType, checkItemName: 'Review' } });
      const response = await page.request.post('/_methods/rules.runButton', { data: [ruleId, cardId] });
      expect(response.status()).toBe(200);
      expect(db.findOne('checklistItems', { _id: itemId }).isFinished).toBe(finished);
      const rows = db.find('changeHistory', scope);
      expect(rows).toHaveLength(count);
      expect(rows).toEqual(expect.arrayContaining([expect.objectContaining({
        previousContent: { field: 'isFinished', value: !finished },
        newContent: { field: 'isFinished', value: finished },
      })]));
    }
    const reopen = db.find('changeHistory', scope).find(row => row.newContent.value === false);
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const undo = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect(await undo.json()).toMatchObject({ result: { undone: true } });
    expect(db.findOne('checklistItems', { _id: itemId }).isFinished).toBe(true);
    const restore = await page.request.post('/_methods/changeHistory.restore', { data: [[reopen._id]] });
    expect(await restore.json()).toMatchObject({ result: { restored: 1 } });
    expect(db.findOne('checklistItems', { _id: itemId }).isFinished).toBe(false);
  } finally {
    db.deleteMany('changeHistory', { boardId, cardId, entityId: itemId });
    db.deleteOne('rules', { _id: ruleId });
    db.deleteOne('triggers', { _id: triggerId });
    db.deleteOne('actions', { _id: actionId });
    db.deleteOne('checklistItems', { _id: itemId });
    db.deleteOne('checklists', { _id: checklistId });
  }
});

test('Card History records checklists and items created through REST and rules', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const ruleId = db.uid('rule');
  const triggerId = db.uid('trigger');
  const actionId = db.uid('action');
  const api = `/api/boards/${boardId}/cards/${cardId}/checklists`;
  const headers = { Authorization: `Bearer ${user.token}` };
  try {
    await loginWithToken(page, user.id, user.token);
    const rest = await page.request.post(api, { headers, data: { title: 'REST checklist', items: ['Initial task'] } });
    expect(rest.status()).toBe(200);
    const { _id: checklistId } = await rest.json();
    const item = await page.request.post(`${api}/${checklistId}/items`, { headers, data: { title: 'Later task' } });
    expect(item.status()).toBe(200);
    db.insertOne('triggers', { _id: triggerId, boardId, activityType: 'button', buttonType: 'card' });
    db.insertOne('actions', {
      _id: actionId, boardId, actionType: 'addChecklistWithItems',
      checklistName: 'Rule checklist', checklistItems: 'Rule task',
    });
    db.insertOne('rules', { _id: ruleId, boardId, triggerId, actionId, title: 'Add checklist', enabled: true });
    const button = await page.request.post('/_methods/rules.runButton', { data: [ruleId, cardId] });
    expect(button.status()).toBe(200);
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    for (const [title, itemTitles] of [['REST checklist', ['Initial task', 'Later task']], ['Rule checklist', ['Rule task']]]) {
      const checklist = db.findOne('checklists', { cardId, title });
      const entries = [['checklist', checklist]];
      for (const itemTitle of itemTitles) {
        const savedItem = db.findOne('checklistItems', { checklistId: checklist._id, title: itemTitle });
        expect(savedItem).toBeTruthy();
        entries.push(['checklistItem', savedItem]);
      }
      for (const [entityType, document] of entries) {
        const row = db.findOne('changeHistory', { boardId, cardId, entityType, entityId: document._id, changeType: 'added' });
        expect(row?.newContent.document).toMatchObject({ _id: document._id, cardId, title: document.title });
        await expect(page.locator(`.js-history-row[data-id="${row._id}"] .history-content`)).toContainText(document.title);
      }
    }
  } finally {
    db.deleteMany('changeHistory', { boardId, cardId, group: 'checklists', changeType: 'added' });
    db.deleteMany('checklistItems', { cardId });
    db.deleteMany('checklists', { cardId });
    db.deleteOne('rules', { _id: ruleId });
    db.deleteOne('triggers', { _id: triggerId });
    db.deleteOne('actions', { _id: actionId });
  }
});

test('History undoes and redoes checklist item creation', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const checklistId = db.uid('checklist');
  let itemId;
  try {
    db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Checklist', sort: 0 });
    const creation = await page.request.post(`/api/boards/${boardId}/cards/${cardId}/checklists/${checklistId}/items`, {
      headers: { Authorization: `Bearer ${user.token}` },
      data: { title: 'Original item' },
    });
    expect(creation.status()).toBe(200);
    ({ _id: itemId } = await creation.json());
    const itemScope = { _id: itemId };
    await loginWithToken(page, user.id, user.token);
    db.updateOne('checklistItems', itemScope, { $set: { title: 'Edited item' } });
    const conflict = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect((await conflict.json()).result?.undone).not.toBe(true);
    expect(db.findOne('checklistItems', itemScope)).toMatchObject({ title: 'Edited item' });
    db.updateOne('checklistItems', itemScope, { $set: { title: 'Original item' } });
    const undo = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect(await undo.json()).toMatchObject({ result: { undone: true } });
    expect(db.findOne('checklistItems', itemScope)).toBeNull();
    const redo = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
    expect(await redo.json()).toMatchObject({ result: { redone: true } });
    expect(db.findOne('checklistItems', itemScope)).toMatchObject({
      _id: itemId, cardId, checklistId, title: 'Original item', isFinished: false,
    });
  } finally {
    if (itemId) {
      db.deleteMany('changeHistory', { boardId, cardId, entityId: itemId });
      db.deleteOne('checklistItems', { _id: itemId });
    }
    db.deleteOne('checklists', { _id: checklistId });
  }
});

test('History undoes and redoes checklist creation after its initial item', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const api = `/api/boards/${boardId}/cards/${cardId}/checklists`;
  let checklistId;
  let itemId;
  const extraId = db.uid('checklist-item');
  try {
    const response = await page.request.post(api, {
      headers: { Authorization: `Bearer ${user.token}` },
      data: { title: 'New checklist', items: ['Initial task'] },
    });
    expect(response.status()).toBe(200);
    ({ _id: checklistId } = await response.json());
    const initial = db.findOne('checklistItems', { checklistId, title: 'Initial task' });
    itemId = initial._id;
    await loginWithToken(page, user.id, user.token);
    const replay = async direction => (await page.request.post(`/_methods/changeHistory.${direction}Last`, {
      data: [boardId],
    })).json();
    expect(await replay('undo')).toMatchObject({ result: { undone: true, entityId: itemId } });
    expect(db.findOne('checklistItems', { _id: itemId })).toBeNull();
    db.insertOne('checklistItems', {
      _id: extraId, boardId, cardId, checklistId, title: 'Newer task', sort: 0, modifiedAt: new Date(),
    });
    expect((await replay('undo')).result?.undone).not.toBe(true);
    expect(db.findOne('checklistItems', { _id: extraId })).toMatchObject({ title: 'Newer task' });
    expect(db.findOne('checklists', { _id: checklistId })).toMatchObject({ title: 'New checklist' });
    db.deleteOne('checklistItems', { _id: extraId });
    db.updateOne('checklists', { _id: checklistId }, { $set: { title: 'Changed checklist' } });
    expect((await replay('undo')).result?.undone).not.toBe(true);
    expect(db.findOne('checklists', { _id: checklistId })).toMatchObject({ title: 'Changed checklist' });
    db.updateOne('checklists', { _id: checklistId }, { $set: { title: 'New checklist' } });
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    expect(db.findOne('checklists', { _id: checklistId })).toBeNull();
    expect(await replay('redo')).toMatchObject({ result: { redone: true } });
    expect(db.findOne('checklists', { _id: checklistId })).toMatchObject({ cardId, title: 'New checklist' });
    expect(await replay('redo')).toMatchObject({ result: { redone: true } });
    expect(db.findOne('checklistItems', { _id: itemId })).toMatchObject({ checklistId, title: 'Initial task' });
  } finally {
    db.deleteOne('checklistItems', { _id: extraId });
    if (itemId) {
      db.deleteMany('changeHistory', { boardId, cardId, entityId: itemId });
      db.deleteOne('checklistItems', { _id: itemId });
    }
    if (checklistId) {
      db.deleteMany('changeHistory', { boardId, cardId, entityId: checklistId });
      db.deleteOne('checklists', { _id: checklistId });
    }
  }
});

test('Card History records and restores checklist item positions', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const checklistId = db.uid('checklist');
  const first = db.uid('checklist-item');
  const second = db.uid('checklist-item');
  const scope = { boardId, cardId, entityType: 'checklistItem', group: 'checklists', changeType: 'edited' };
  try {
    db.updateOne('boards', { _id: boardId }, { $set: { allowsChecklistItemDragging: true } });
    db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Checklist', sort: 0 });
    for (const [id, sort] of [[first, 0], [second, 1]]) {
      db.insertOne('checklistItems', { _id: id, boardId, cardId, checklistId, title: id, sort, modifiedAt: new Date() });
    }
    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const url = `/b/${boardId}/cards/${cardId}/checklists/${checklistId}/items/sort`;
    const reorder = await page.request.post(url, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      data: new URLSearchParams([['item', second], ['item', first]]).toString(),
    });
    expect(reorder.ok()).toBe(true);
    const rows = db.find('changeHistory', scope);
    expect(rows).toHaveLength(2);
    await page.reload();
    for (const [id, before, after] of [[first, 0, 1], [second, 1, 0]]) {
      const row = rows.find(row => row.entityId === id);
      expect(row).toMatchObject({
        previousContent: { field: 'sort', value: before },
        newContent: { field: 'sort', value: after },
      });
      await expect(page.locator(`.js-history-row[data-id="${row._id}"] .history-content`)).toHaveText(`${before} → ${after}`);
    }
    for (let i = 0; i < 2; i++) {
      const undo = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
      expect(await undo.json()).toMatchObject({ result: { undone: true } });
    }
    expect(db.findOne('checklistItems', { _id: first }).sort).toBe(0);
    expect(db.findOne('checklistItems', { _id: second }).sort).toBe(1);
    for (let i = 0; i < 2; i++) {
      const redo = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
      expect(await redo.json()).toMatchObject({ result: { redone: true } });
    }
    expect(db.findOne('checklistItems', { _id: first }).sort).toBe(1);
    expect(db.findOne('checklistItems', { _id: second }).sort).toBe(0);
    for (let i = 0; i < 2; i++) {
      const undo = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
      expect(await undo.json()).toMatchObject({ result: { undone: true } });
    }
    const restore = await page.request.post('/_methods/changeHistory.restore', { data: [rows.map(row => row._id)] });
    expect(await restore.json()).toMatchObject({ result: { restored: 2 } });
    expect(db.findOne('checklistItems', { _id: first }).sort).toBe(1);
    expect(db.findOne('checklistItems', { _id: second }).sort).toBe(0);
  } finally {
    db.deleteMany('changeHistory', { boardId, cardId, entityType: 'checklistItem' });
    db.deleteMany('checklistItems', { checklistId });
    db.deleteOne('checklists', { _id: checklistId });
  }
});

test('Card History records both locations of a moved checklist item', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const from = db.uid('checklist');
  const to = db.uid('checklist');
  const moved = db.uid('checklist-item');
  const existing = db.uid('checklist-item');
  const scope = { boardId, cardId, entityType: 'checklistItem', group: 'checklists' };
  try {
    db.updateOne('boards', { _id: boardId }, { $set: { allowsChecklistItemDragging: true } });
    db.insertOne('checklists', { _id: from, boardId, cardId, title: 'Source', sort: 0 });
    db.insertOne('checklists', { _id: to, boardId, cardId, title: 'Destination', sort: 1 });
    db.insertOne('checklistItems', {
      _id: moved, boardId, cardId, checklistId: from, title: 'Moved task', sort: 3, modifiedAt: new Date(),
    });
    db.insertOne('checklistItems', {
      _id: existing, boardId, cardId, checklistId: to, title: 'Existing task', sort: 0, modifiedAt: new Date(),
    });
    await loginWithToken(page, user.id, user.token);
    const response = await page.request.post(`/b/${boardId}/cards/${cardId}/checklists/${to}/items/sort`, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      data: new URLSearchParams([['from', from], ['moved', moved], ['item', moved], ['item', existing]]).toString(),
    });
    expect(response.ok()).toBe(true);
    expect(db.findOne('checklistItems', { _id: moved })).toMatchObject({ checklistId: to, sort: 0 });
    expect(db.find('changeHistory', { ...scope, entityId: moved })).toMatchObject([{
      changeType: 'moved',
      previousContent: { field: 'checklistPosition', value: { cardId, checklistId: from, sort: 3 } },
      newContent: { field: 'checklistPosition', value: { cardId, checklistId: to, sort: 0 } },
    }]);
    expect(db.findOne('changeHistory', { ...scope, entityId: existing })).toMatchObject({
      previousContent: { field: 'sort', value: 0 }, newContent: { field: 'sort', value: 1 },
    });
  } finally {
    db.deleteMany('changeHistory', scope);
    db.deleteOne('checklistItems', { _id: moved });
    db.deleteOne('checklistItems', { _id: existing });
    db.deleteOne('checklists', { _id: from });
    db.deleteOne('checklists', { _id: to });
  }
});

test('History undoes and redoes a checklist item move', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const from = db.uid('checklist');
  const to = db.uid('checklist');
  const moved = db.uid('checklist-item');
  const existing = db.uid('checklist-item');
  const scope = { boardId, cardId, entityType: 'checklistItem', group: 'checklists' };
  try {
    db.updateOne('boards', { _id: boardId }, { $set: { allowsChecklistItemDragging: true } });
    db.insertOne('checklists', { _id: from, boardId, cardId, title: 'Source', sort: 0 });
    db.insertOne('checklists', { _id: to, boardId, cardId, title: 'Destination', sort: 1 });
    db.insertOne('checklistItems', {
      _id: moved, boardId, cardId, checklistId: from, title: 'Moved task', sort: 3, modifiedAt: new Date(),
    });
    db.insertOne('checklistItems', {
      _id: existing, boardId, cardId, checklistId: to, title: 'Existing task', sort: 0, modifiedAt: new Date(),
    });
    await loginWithToken(page, user.id, user.token);
    const response = await page.request.post(`/b/${boardId}/cards/${cardId}/checklists/${to}/items/sort`, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      data: new URLSearchParams([['from', from], ['moved', moved], ['item', existing], ['item', moved]]).toString(),
    });
    expect(response.ok()).toBe(true);
    expect(db.findOne('checklistItems', { _id: moved })).toMatchObject({ checklistId: to, sort: 1 });
    const replay = async direction => (await page.request.post(`/_methods/changeHistory.${direction}Last`, {
      data: [boardId],
    })).json();
    db.updateOne('checklistItems', { _id: moved }, { $set: { sort: 4 } });
    expect((await replay('undo')).result?.undone).not.toBe(true);
    expect(db.findOne('checklistItems', { _id: moved })).toMatchObject({ checklistId: to, sort: 4 });
    db.updateOne('checklistItems', { _id: moved }, { $set: { sort: 1 } });
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    expect(db.findOne('checklistItems', { _id: moved })).toMatchObject({ checklistId: from, sort: 3 });
    db.updateOne('checklistItems', { _id: moved }, { $set: { sort: 4 } });
    expect((await replay('redo')).result?.redone).not.toBe(true);
    expect(db.findOne('checklistItems', { _id: moved })).toMatchObject({ checklistId: from, sort: 4 });
    db.updateOne('checklistItems', { _id: moved }, { $set: { sort: 3 } });
    expect(await replay('redo')).toMatchObject({ result: { redone: true } });
    expect(db.findOne('checklistItems', { _id: moved })).toMatchObject({ checklistId: to, sort: 1 });
    const move = db.findOne('changeHistory', { ...scope, entityId: moved, changeType: 'moved' });
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    db.updateOne('checklistItems', { _id: moved }, { $set: { sort: 4 } });
    const restore = async () => (await page.request.post('/_methods/changeHistory.restore', {
      data: [[move._id]],
    })).json();
    expect((await restore()).result?.restored ?? 0).toBe(0);
    expect(db.findOne('checklistItems', { _id: moved })).toMatchObject({ checklistId: from, sort: 4 });
    db.updateOne('checklistItems', { _id: moved }, { $set: { sort: 3 } });
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const entry = page.locator(`.js-history-row[data-id="${move._id}"]`);
    await expect(entry.locator('.history-content')).toHaveText('Source → Destination');
    await entry.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('checklistItems', { _id: moved })).toMatchObject({ checklistId: to, sort: 1 });
    expect(db.findOne('changeHistory', { ...scope, entityId: moved, restoredFromId: move._id })).toMatchObject({
      previousContent: { field: 'checklistPosition', value: { checklistId: from, sort: 3 } },
      newContent: { field: 'checklistPosition', value: { checklistId: to, sort: 1 } },
    });
  } finally {
    db.deleteMany('changeHistory', scope);
    db.deleteOne('checklistItems', { _id: moved });
    db.deleteOne('checklistItems', { _id: existing });
    db.deleteOne('checklists', { _id: from });
    db.deleteOne('checklists', { _id: to });
  }
});

test('Card History records a whole checklist moved to another card', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: source } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const [
    { _id: destination, title: destinationTitle },
    { _id: latestDestination },
  ] = db.find('cards', { boardId }).filter(card => card._id !== source);
  const checklistId = db.uid('checklist');
  const itemId = db.uid('checklist-item');
  const scope = { boardId, entityType: 'checklist', entityId: checklistId };
  try {
    db.insertOne('checklists', { _id: checklistId, boardId, cardId: source, title: 'Move checklist', sort: 0 });
    db.insertOne('checklistItems', {
      _id: itemId, boardId, cardId: source, checklistId, title: 'Move item', sort: 0, modifiedAt: new Date(),
    });
    await loginWithToken(page, user.id, user.token);
    const response = await page.request.post(`/b/${boardId}/cards/${source}/checklists/${checklistId}/move-to`, {
      form: { boardId, cardId: destination },
      maxRedirects: 0,
    });
    expect([200, 303]).toContain(response.status());
    expect(db.findOne('checklists', { _id: checklistId })).toMatchObject({ cardId: destination });
    expect(db.findOne('checklistItems', { _id: itemId })).toMatchObject({ cardId: destination, checklistId });
    expect(db.find('changeHistory', scope)).toMatchObject([{
      cardId: destination, group: 'checklists', changeType: 'moved',
      previousContent: { field: 'checklistCard', value: source },
      newContent: { field: 'checklistCard', value: destination },
    }]);
    const undo = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect(await undo.json()).toMatchObject({ result: { undone: true } });
    expect(db.findOne('checklists', { _id: checklistId })).toMatchObject({ cardId: source });
    expect(db.findOne('checklistItems', { _id: itemId })).toMatchObject({ cardId: source, checklistId });
    const redo = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
    expect(await redo.json()).toMatchObject({ result: { redone: true } });
    expect(db.findOne('checklists', { _id: checklistId })).toMatchObject({ cardId: destination });
    expect(db.findOne('checklistItems', { _id: itemId })).toMatchObject({ cardId: destination, checklistId });
    const move = db.findOne('changeHistory', { ...scope, changeType: 'moved' });
    const restore = async () => (await page.request.post('/_methods/changeHistory.restore', {
      data: [[move._id]],
    })).json();
    expect((await restore()).result?.restored ?? 0).toBe(0);
    expect(db.findOne('checklists', { _id: checklistId })).toMatchObject({ cardId: destination });
    const undoAgain = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect(await undoAgain.json()).toMatchObject({ result: { undone: true } });
    await page.goto(`/b/${boardId}/history?card=${destination}`);
    const entry = page.locator(`.js-history-row[data-id="${move._id}"]`);
    await expect(entry.locator('.history-content')).toHaveText(`Alpha Card → ${destinationTitle}`);
    await entry.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('checklists', { _id: checklistId })).toMatchObject({ cardId: destination });
    expect(db.findOne('checklistItems', { _id: itemId })).toMatchObject({ cardId: destination, checklistId });
    expect(db.findOne('changeHistory', { ...scope, restoredFromId: move._id })).toMatchObject({
      previousContent: { field: 'checklistCard', value: source },
      newContent: { field: 'checklistCard', value: destination },
    });
    const laterMove = await page.request.post(`/b/${boardId}/cards/${destination}/checklists/${checklistId}/move-to`, {
      form: { boardId, cardId: latestDestination },
      maxRedirects: 0,
    });
    expect([200, 303]).toContain(laterMove.status());
    const restoredRows = { ...scope, restoredFromId: move._id };
    const previousCount = db.countDocuments('changeHistory', restoredRows);
    expect((await restore()).result?.restored ?? 0).toBe(0);
    expect(db.findOne('checklists', { _id: checklistId })).toMatchObject({ cardId: latestDestination });
    expect(db.findOne('checklistItems', { _id: itemId })).toMatchObject({ cardId: latestDestination, checklistId });
    expect(db.countDocuments('changeHistory', restoredRows)).toBe(previousCount);
  } finally {
    db.deleteMany('changeHistory', scope);
    db.deleteOne('checklistItems', { _id: itemId });
    db.deleteOne('checklists', { _id: checklistId });
  }
});

test('Cross-board checklist moves record board-local History entries', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: source } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const targetBoard = db.seedBoard({ ownerId: user.id, cardTitlesPerList: [['Destination card']] });
  const { _id: destination } = db.findOne('cards', { boardId: targetBoard.boardId, title: 'Destination card' });
  const checklistId = db.uid('checklist');
  const itemId = db.uid('checklist-item');
  const scope = { entityType: 'checklist', entityId: checklistId };
  try {
    db.insertOne('checklists', { _id: checklistId, boardId, cardId: source, title: 'Moving checklist', sort: 0 });
    db.insertOne('checklistItems', {
      _id: itemId, boardId, cardId: source, checklistId, title: 'Moving item', sort: 0, modifiedAt: new Date(),
    });
    await loginWithToken(page, user.id, user.token);
    const response = await page.request.post(`/b/${boardId}/cards/${source}/checklists/${checklistId}/move-to`, {
      form: { boardId: targetBoard.boardId, cardId: destination },
      maxRedirects: 0,
    });
    expect([200, 303]).toContain(response.status());
    expect(db.findOne('checklists', { _id: checklistId })).toMatchObject({ boardId: targetBoard.boardId, cardId: destination });
    expect(db.findOne('checklistItems', { _id: itemId })).toMatchObject({
      boardId: targetBoard.boardId, cardId: destination, checklistId,
    });
    const departure = db.findOne('changeHistory', { ...scope, boardId });
    const arrival = db.findOne('changeHistory', { ...scope, boardId: targetBoard.boardId });
    expect(departure).toMatchObject({
      cardId: source, changeType: 'moved', previousContent: { document: { title: 'Moving checklist' } },
    });
    expect(arrival).toMatchObject({
      cardId: destination, changeType: 'moved', newContent: { document: { title: 'Moving checklist' } },
    });
    expect(JSON.stringify(departure)).not.toContain(destination);
    expect(JSON.stringify(departure)).not.toContain(targetBoard.boardId);
    expect(JSON.stringify(arrival)).not.toContain(source);
    expect(JSON.stringify(arrival)).not.toContain(boardId);
    for (const [entry, label] of [[departure, words['r-moved-from']], [arrival, words['r-moved-to']]]) {
      await page.goto(`/b/${entry.boardId}/history?card=${entry.cardId}`);
      const row = page.locator(`.js-history-row[data-id="${entry._id}"]`);
      await expect(row.locator('.history-change-type')).toContainText(label);
      await expect(row.locator('.history-content')).toContainText('Moving checklist');
      await expect(row.locator('.js-history-select')).toHaveCount(0);
    }
  } finally {
    db.deleteMany('changeHistory', scope);
    db.deleteOne('checklistItems', { _id: itemId });
    db.deleteOne('checklists', { _id: checklistId });
    db.cleanup({ boardIds: [targetBoard.boardId] });
  }
});

test('Card History records copied checklists and items on the destination card', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: source } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const { _id: destination } = db.findOne('cards', { boardId, title: 'Beta Card' });
  const checklistId = db.uid('checklist');
  const itemId = db.uid('checklist-item');
  const title = 'Copied checklist';
  const reset = { resetInterval: 'weekly', lastResetAt: '2026-09-10T12:00:00.123Z' };
  const scope = { boardId, cardId: destination, group: 'checklists', changeType: 'added' };
  try {
    db.insertOne('checklists', {
      _id: checklistId, boardId, cardId: source, title, sort: 0, showChecklistAtMinicard: true,
      ...reset, lastResetAt: new Date(reset.lastResetAt),
    });
    db.insertOne('checklistItems', {
      _id: itemId, boardId, cardId: source, checklistId, title: 'Copied task', sort: 0,
      isFinished: true, assigneeId: user.id, modifiedAt: new Date(),
    });
    await loginWithToken(page, user.id, user.token);
    const response = await page.request.post(`/b/${boardId}/cards/${source}/checklists/${checklistId}/copy-to`, {
      form: { boardId, cardId: destination },
      maxRedirects: 0,
    });
    expect([200, 303]).toContain(response.status());
    const copy = db.findOne('checklists', { boardId, cardId: destination, title });
    const copiedItem = db.findOne('checklistItems', { boardId, cardId: destination, checklistId: copy._id });
    expect(copy._id).not.toBe(checklistId);
    expect(copiedItem._id).not.toBe(itemId);
    expect(db.findOne('checklists', { _id: checklistId })).toMatchObject({ cardId: source });
    expect(db.findOne('checklistItems', { _id: itemId })).toMatchObject({ cardId: source });
    expect(db.findOne('changeHistory', { ...scope, entityType: 'checklist', entityId: copy._id })?.newContent.document)
      .toMatchObject({ _id: copy._id, cardId: destination, title, showChecklistAtMinicard: true, ...reset });
    expect(db.findOne('changeHistory', { ...scope, entityType: 'checklistItem', entityId: copiedItem._id })?.newContent.document)
      .toMatchObject({
        _id: copiedItem._id, cardId: destination, checklistId: copy._id, title: 'Copied task',
        isFinished: true, assigneeId: user.id,
      });
    const replay = async direction => (await page.request.post(`/_methods/changeHistory.${direction}Last`, {
      data: [boardId],
    })).json();
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    expect(db.findOne('checklistItems', { _id: copiedItem._id })).toBeNull();
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    expect(db.findOne('checklists', { _id: copy._id })).toBeNull();
    expect(db.findOne('checklists', { _id: checklistId })).toMatchObject({ cardId: source });
    expect(db.findOne('checklistItems', { _id: itemId })).toMatchObject({ cardId: source });
    expect(await replay('redo')).toMatchObject({ result: { redone: true } });
    expect(db.findOne('checklists', { _id: copy._id })).toMatchObject({
      cardId: destination, title, showChecklistAtMinicard: true, ...reset,
    });
    expect(await replay('redo')).toMatchObject({ result: { redone: true } });
    expect(db.findOne('checklistItems', { _id: copiedItem._id })).toMatchObject({
      cardId: destination, checklistId: copy._id, title: 'Copied task', isFinished: true, assigneeId: user.id,
    });
  } finally {
    db.deleteMany('changeHistory', scope);
    db.deleteMany('checklistItems', { boardId, cardId: destination });
    db.deleteMany('checklists', { boardId, cardId: destination, title });
    db.deleteOne('checklistItems', { _id: itemId });
    db.deleteOne('checklists', { _id: checklistId });
  }
});

test('card details saves and clears the checklist reset interval', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const checklistId = db.uid('checklist');
  const itemId = db.uid('checklist-item');
  const checklist = { _id: checklistId };
  try {
    db.insertOne('checklists', { ...checklist, boardId, cardId, title: 'Scheduled review', sort: 0 });
    db.insertOne('checklistItems', {
      _id: itemId, boardId, cardId, checklistId, title: 'Finished review', sort: 0, isFinished: true,
    });
    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
    const controls = page.locator('.js-checklist-reset-interval');
    await expect(controls.locator('[value="none"]')).toHaveAttribute('aria-pressed', 'true');
    for (const interval of ['daily', 'weekly', 'monthly', 'none']) {
      const button = controls.locator(`[value="${interval}"]`);
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      expect(db.findOne('checklists', checklist).resetInterval).toBe(interval);
      expect(db.findOne('checklistItems', { _id: itemId }).isFinished).toBe(true);
    }
    const history = { boardId, entityId: checklistId, group: 'checklists', 'newContent.field': 'resetInterval' };
    expect(db.countDocuments('changeHistory', history)).toBe(4);
    await replayHistoryEdit(page, boardId, () => db.findOne('checklists', checklist).resetInterval, 'monthly', 'none');
    const undo = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect(await undo.json()).toMatchObject({ result: { undone: true } });
    db.updateOne('checklists', checklist, { $set: { resetInterval: 'daily' } });
    const conflictedRedo = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
    const outcome = await conflictedRedo.json();
    if (outcome.error) expect(outcome.error).toBe('history-conflict');
    else expect(outcome.result.redone).toBe(false);
    expect(db.findOne('checklists', checklist).resetInterval).toBe('daily');
    db.updateOne('checklists', checklist, { $set: { resetInterval: 'monthly' } });
    const redo = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
    expect(await redo.json()).toMatchObject({ result: { redone: true } });
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const changed = db.findOne('changeHistory', { ...history, 'newContent.value': 'weekly' });
    const row = page.locator(`.js-history-row[data-id="${changed._id}"]`);
    await expect(row.locator('.history-group')).toHaveText(words['checklist-reset-interval']);
    await expect(row.locator('.history-content')).toHaveText(
      `${words['checklist-reset-interval-daily']} → ${words['checklist-reset-interval-weekly']}`);
    const invalid = await page.request.post(`/b/${boardId}/cards/${cardId}/checklists/${checklistId}/reset-interval`, {
      form: { resetInterval: 'yearly' },
    });
    expect(invalid.status()).toBe(400);
    expect(db.findOne('checklists', checklist).resetInterval).toBe('none');
    await row.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('checklists', checklist).resetInterval).toBe('weekly');
    await expect.poll(() => db.findOne('changeHistory', { ...history, restoredFromId: changed._id }))
      .toMatchObject({
        changeType: 'restored',
        previousContent: { field: 'resetInterval', value: 'none' },
        newContent: { field: 'resetInterval', value: 'weekly' },
      });
    expect(db.findOne('checklistItems', { _id: itemId }).isFinished).toBe(true);
  } finally {
    db.deleteMany('changeHistory', { boardId, entityId: checklistId });
    db.deleteOne('checklistItems', { _id: itemId });
    db.deleteOne('checklists', checklist);
  }
});

test('WeLite refreshes an open card when a checklist reset is stored', async ({ page, board, user }) => {
  test.skip(process.env.WEKAN_PLAYWRIGHT_TARGET !== 'welite-html5', 'WeLite detects shared writes by polling');
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const checklistId = db.uid('checklist');
  const legacyChecklistId = db.uid('checklist');
  const legacyItemId = db.uid('checklist-item');
  const itemId = db.uid('checklist-item');
  try {
    db.insertOne('checklists', {
      _id: checklistId, boardId, cardId, title: 'Live checklist reset', sort: 0,
    });
    db.insertOne('checklistItems', {
      _id: itemId, boardId, cardId, checklistId, title: 'Reset this item', sort: 0, isFinished: true,
    });
    db.insertOne('checklists', {
      _id: legacyChecklistId, cardId, title: 'Legacy checklist reset', sort: 1,
    });
    db.insertOne('checklistItems', {
      _id: legacyItemId, cardId, checklistId: legacyChecklistId, title: 'Reset this legacy item',
      sort: 0, isFinished: true,
    });
    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
    const item = page.locator(`.js-checklist-item[data-item="${itemId}"]`);
    await expect(item).toHaveAttribute('aria-checked', 'true');
    db.updateOne('checklistItems', { _id: itemId }, { $set: { isFinished: false } });
    db.updateOne('checklists', { _id: checklistId }, { $set: { lastResetAt: new Date() } });
    await expect(item).toHaveAttribute('aria-checked', 'false');
    const legacyItem = page.locator(`.js-checklist-item[data-item="${legacyItemId}"]`);
    await expect(legacyItem).toHaveAttribute('aria-checked', 'true');
    db.updateOne('checklistItems', { _id: legacyItemId }, { $set: { isFinished: false } });
    db.updateOne('checklists', { _id: legacyChecklistId }, { $set: { lastResetAt: new Date() } });
    await expect(legacyItem).toHaveAttribute('aria-checked', 'false');
    await expect(page).toHaveURL(new RegExp(cardId + '$'));
  } finally {
    db.deleteOne('checklistItems', { _id: legacyItemId });
    db.deleteOne('checklists', { _id: legacyChecklistId });
    db.deleteOne('checklistItems', { _id: itemId });
    db.deleteOne('checklists', { _id: checklistId });
  }
});

test('History distinguishes incomplete checklist and image references from removals', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const { username } = db.findOne('users', { _id: user.id });
  const checklistId = db.uid('checklist');
  const itemId = db.uid('item');
  const imageId = db.uid('image');
  const rows = [];
  try {
    db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Review', sort: 0 });
    db.insertOne('checklistItems', { _id: itemId, boardId, cardId, checklistId, title: 'Check', sort: 0 });
    db.insertOne('attachments', { _id: imageId, name: 'review.png', type: 'image/png', userId: user.id, meta: { boardId, cardId } });
    for (const [entityType, entityId, field, value, label, empty = '—'] of [
      ['checklistItem', itemId, 'assigneeId', user.id, username, 'Nobody'],
      ['checklist', checklistId, 'checklistCard', cardId, 'Alpha Card'],
      ['checklistItem', itemId, 'checklistPosition', { cardId, checklistId }, 'Review'],
      ['card', cardId, 'coverId', imageId, 'review.png'],
      ['board', boardId, 'backgroundImageURL', '/cdn/storage/attachments/' + imageId, 'review.png'],
    ]) {
      const known = { field, value };
      for (const [changeType, previousContent, newContent, summary] of [
        ['added', null, known, empty + ' → ' + label],
        ['removed', known, null, label + ' → ' + empty],
        ['edited', null, known, label],
        ['edited', known, null, label],
        ['edited', { field: 'other', value: user.id }, known, label],
        ['edited', { field }, known, label],
        ['edited', known, { field, value: null }, label + ' → ' + empty],
      ]) {
        const _id = db.uid('reference');
        db.insertOne('changeHistory', {
          _id, boardId, entityType, entityId, userId: user.id, changeType, previousContent, newContent,
          ...(entityType === 'board' ? {} : { cardId }), createdAt: new Date(),
          group: entityType.startsWith('checklist') ? 'checklists' : 'attachments',
        });
        rows.push({ _id, summary, field, changeType });
      }
      await page.goto(`/b/${boardId}/history`);
      for (const { _id, summary, changeType } of rows) {
        await expect(page.locator(`.js-history-row[data-id="${_id}"] .history-content`), field + ' ' + changeType).toHaveText(summary);
      }
      db.deleteMany('changeHistory', { boardId, _id: { $in: rows.map(row => row._id) } });
      rows.length = 0;
    }
  } finally {
    db.deleteMany('changeHistory', { boardId, _id: { $in: rows.map(row => row._id) } });
    db.deleteMany('attachments', { _id: imageId });
    db.deleteMany('checklistItems', { _id: itemId });
    db.deleteMany('checklists', { _id: checklistId });
  }
});
