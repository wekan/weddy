'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('board copy rejects malformed or unknown selections before creating a board', async ({ boardPage: page, board, user }) => {
  const boards = () => db.find('boards', { 'members.userId': user.id }).map(b => b._id).sort();
  const before = boards();
  for (const copyOptions of [null, [], { cards: 'false' }, { lists: 1 }, { unknown: true }, { comments: null }]) {
    const response = await page.request.post('/_methods/copyBoard', { data: [board.boardId, { copyOptions }] });
    expect((await response.json()).error).toBe('invalid-copy-options');
    expect(boards()).toEqual(before);
  }
});

test('board copy respects container dependencies and independent rule and webhook selections', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const triggerId = db.uid('trigger'), actionId = db.uid('action');
  const ids = [boardId];
  try {
    db.insertOne('triggers', { _id: triggerId, boardId, activityType: 'never' });
    db.insertOne('actions', { _id: actionId, boardId, actionType: 'setColor' });
    db.insertOne('rules', { _id: db.uid('rule'), boardId, title: 'Copy rule', triggerId, actionId, enabled: false });
    db.insertOne('integrations', { _id: db.uid('hook'), boardId, userId: user.id, title: 'Copy webhook',
      type: 'outgoing-webhooks', enabled: false, url: 'https://example.com/hook', activities: ['all'] });
    for (const copyOptions of [
      { swimlanes: false, lists: true, cards: true, rules: false },
      { lists: false, cards: true, integrations: false },
      { cards: false, rules: false, integrations: false },
      { cards: true },
    ]) {
      const response = await page.request.post('/_methods/copyBoard', { data: [boardId, { copyOptions }] });
      expect(response.status(), await response.text()).toBe(200);
      const { result } = await response.json();
      expect(result).toBeTruthy();
      ids.push(result);
      const lanes = copyOptions.swimlanes !== false;
      const lists = lanes && copyOptions.lists !== false;
      const cards = lists && copyOptions.cards !== false;
      for (const [collection, included] of Object.entries({
        lists, cards, rules: copyOptions.rules !== false, triggers: copyOptions.rules !== false,
        actions: copyOptions.rules !== false, integrations: copyOptions.integrations !== false,
      })) {
        const count = db.find(collection, { boardId }).length;
        expect(count).toBeGreaterThan(0);
        expect(db.find(collection, { boardId: result }), collection).toHaveLength(included ? count : 0);
      }
      if (lanes) expect(db.find('swimlanes', { boardId: result }).length).toBeGreaterThan(0);
    }
  } finally {
    for (const name of ['triggers', 'actions', 'rules', 'integrations']) db.deleteMany(name, { boardId: { $in: ids } });
    db.cleanup({ boardIds: ids.slice(1) });
  }
});

test('board copy selects checklists and threaded comments independently', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const cardId = db.findCardIdByTitle({ boardId, title: 'Alpha Card' });
  const checklistId = db.uid('checklist'), parentId = db.uid('comment');
  const source = { boardId, cardId, createdAt: new Date(), modifiedAt: new Date() };
  const ids = [];
  try {
    db.insertOne('checklists', { ...source, _id: checklistId, title: 'Release', sort: 0 });
    db.insertOne('checklistItems', { ...source, _id: db.uid('item'), checklistId, title: 'Review', sort: 1, isFinished: true });
    db.insertOne('card_comments', { ...source, _id: db.uid('reply'), userId: user.id, text: 'Reply', parentId });
    db.insertOne('card_comments', { ...source, _id: parentId, userId: user.id, text: 'Parent' });
    for (const copyOptions of [{ comments: false }, { checklists: false }, {}, { cards: false }]) {
      const response = await page.request.post('/_methods/copyBoard', { data: [boardId, { copyOptions }] });
      expect(response.status(), await response.text()).toBe(200);
      const { result } = await response.json();
      expect(result).toBeTruthy();
      ids.push(result);
      const cards = copyOptions.cards !== false;
      const target = cards && db.findCardIdByTitle({ boardId: result, title: 'Alpha Card' });
      const lists = db.find('checklists', { boardId: result });
      const items = db.find('checklistItems', { boardId: result });
      const comments = db.find('card_comments', { boardId: result });
      expect(lists).toHaveLength(cards && copyOptions.checklists !== false ? 1 : 0);
      expect(items).toHaveLength(lists.length);
      if (lists.length) {
        expect(lists[0]._id).not.toBe(checklistId);
        expect(lists[0]).toMatchObject({ title: 'Release', cardId: target });
        expect(items[0]).toMatchObject({ title: 'Review', cardId: target, checklistId: lists[0]._id, isFinished: true });
      }
      expect(comments).toHaveLength(cards && copyOptions.comments !== false ? 2 : 0);
      if (comments.length) {
        const parent = comments.find(c => c.text === 'Parent');
        expect(parent._id).not.toBe(parentId);
        expect(parent.cardId).toBe(target);
        expect(comments.find(c => c.text === 'Reply')).toMatchObject({ cardId: target, parentId: parent._id, userId: user.id });
      }
    }
    expect(db.findOne('card_comments', { cardId, text: 'Reply' }).parentId).toBe(parentId);
  } finally {
    db.cleanup({ boardIds: ids });
  }
});

test('cards-only copies remap parents and dependencies within the new board', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const parent = db.findCardIdByTitle({ boardId, title: 'Alpha Card' });
  const child = db.findCardIdByTitle({ boardId, title: 'Beta Card' });
  const other = db.seedBoard({ ownerId: user.id });
  const ids = [other.boardId];
  try {
    const external = db.findCardIdByTitle({ boardId: other.boardId, title: 'Alpha Card' });
    const link = { cardId: parent, type: 'blocks', color: '#123456', icon: 'flag' };
    db.updateOne('cards', { _id: child }, { $set: { parentId: parent, cardDependencies: [link, external] } });
    db.updateOne('cards', { _id: parent }, { $set: { parentId: external, cardDependencies: [child] } });
    const copyOptions = { cards: true, comments: false, checklists: false, attachments: false,
      rules: false, integrations: false, labels: false, customFields: false, scrum: false };
    const response = await page.request.post('/_methods/copyBoard', { data: [boardId, { copyOptions }] });
    expect(response.status(), await response.text()).toBe(200);
    const { result } = await response.json();
    expect(result).toBeTruthy();
    ids.push(result);
    const a = db.findOne('cards', { boardId: result, title: 'Alpha Card' });
    const b = db.findOne('cards', { boardId: result, title: 'Beta Card' });
    expect(a._id).not.toBe(parent);
    expect(b._id).not.toBe(child);
    expect(a.parentId).toBeFalsy();
    expect(b.parentId).toBe(a._id);
    expect(b.cardDependencies).toEqual([{ ...link, cardId: a._id }]);
    expect(a.cardDependencies).toEqual([expect.objectContaining({ cardId: b._id, type: 'related-to' })]);
    expect(db.findOne('cards', { _id: child })).toMatchObject({ parentId: parent, cardDependencies: [link, external] });
  } finally {
    db.cleanup({ boardIds: ids });
  }
});

test('board copies select labels and independent dropdown definitions with their card values', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const cardId = db.findCardIdByTitle({ boardId, title: 'Alpha Card' });
  const label = { _id: db.uid('label'), name: 'Release', color: 'green' };
  const option = { _id: db.uid('choice'), name: 'Approved' };
  const field = { _id: db.uid('field'), name: 'Review', type: 'dropdown', boardIds: [boardId],
    settings: { dropdownItems: [option] }, showOnCard: true };
  const ids = [];
  try {
    db.updateOne('boards', { _id: boardId }, { $set: { labels: [label] } });
    db.insertOne('customFields', field);
    const values = { labelIds: [label._id], customFields: [{ _id: field._id, value: option._id }] };
    db.updateOne('cards', { _id: cardId }, { $set: values });
    for (const copyOptions of [{}, { labels: false }, { customFields: false }, { labels: false, customFields: false }]) {
      const response = await page.request.post('/_methods/copyBoard', { data: [boardId, { copyOptions }] });
      expect(response.status(), await response.text()).toBe(200);
      const { result } = await response.json();
      expect(result).toBeTruthy();
      ids.push(result);
      const card = db.findOne('cards', { boardId: result, title: 'Alpha Card' });
      const labels = copyOptions.labels !== false;
      expect(db.getBoard(result).labels).toEqual(labels ? [expect.objectContaining(label)] : []);
      expect(card.labelIds).toEqual(labels ? [label._id] : []);
      const definitions = db.find('customFields', { boardIds: result });
      expect(definitions).toHaveLength(copyOptions.customFields === false ? 0 : 1);
      if (definitions.length) {
        expect(definitions[0]._id).not.toBe(field._id);
        expect(definitions[0]).toMatchObject({ name: field.name, type: field.type, boardIds: [result], settings: field.settings });
        expect(card.customFields).toEqual([{ _id: definitions[0]._id, value: option._id }]);
      } else expect(card.customFields).toEqual([]);
    }
    expect(db.findOne('cards', { _id: cardId })).toMatchObject(values);
    expect(db.findOne('customFields', { _id: field._id })).toMatchObject(field);
  } finally {
    db.deleteMany('customFields', { boardIds: { $in: [boardId, ...ids] } });
    db.cleanup({ boardIds: ids });
  }
});

test('All Boards archive can be cancelled and restored without losing cards', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const cards = () => db.find('cards', { boardId }).map(c => c._id).sort();
  const before = cards();
  await page.goto('/allboards/remaining');
  await page.locator('.js-all-boards-sidebar-multiselection').click();
  const tile = page.locator('li.js-board.' + boardId);
  await tile.locator('.js-toggle-board-multi-selection').check();
  const archive = page.locator('.js-archive-selected-boards');
  page.once('dialog', dialog => dialog.dismiss());
  await archive.click();
  expect(db.getBoard(boardId).archived).toBe(false);
  page.once('dialog', dialog => dialog.accept());
  await archive.click();
  await expect(tile).toHaveCount(0);
  expect(db.getBoard(boardId).archived).toBe(true);
  await page.goto('/allboards/archive');
  await tile.locator('.js-restore-board').click();
  await expect.poll(() => db.getBoard(boardId).archived).toBe(false);
  await page.goto('/allboards/remaining');
  await expect(tile).toBeVisible();
  expect(cards()).toEqual(before);
});
