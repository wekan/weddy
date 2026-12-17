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
