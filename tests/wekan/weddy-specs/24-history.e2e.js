'use strict';
// WeKan's History on Weddy: Ctrl+Z undoes one's own last change on the board
// - a deleted list comes back - while typing in a field it does nothing to
// the board; and the board menu leads to the History table of the board.
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('Ctrl+Z on the board undoes a list deleted, and History lists it', async ({ boardPage: page, board }) => {
  const listId = board.listIds[0];
  const card = db.findOne('cards', { listId, boardId: board.boardId });
  const previouslyDeleted = db.uid('deleted-card');
  db.insertOne('cards', {
    ...card, _id: previouslyDeleted, title: 'Previously deleted', deletedAt: new Date(),
    deleteBatchId: 'earlier-batch',
  });
  const readCard = id => db.findOne('cards', { _id: id });
  const expectDeletionBatch = deleted => {
    const list = db.findOne('lists', { _id: listId });
    if (deleted) {
      expect(list.deleteBatchId).toBeTruthy();
      expect(readCard(card._id).deleteBatchId).toBe(list.deleteBatchId);
      expect(readCard(card._id).deletedAt).toBeTruthy();
    } else {
      expect(readCard(card._id).deletedAt).toBeFalsy();
      expect(readCard(card._id).deleteBatchId).toBeFalsy();
    }
    expect(readCard(previouslyDeleted).deleteBatchId).toBe('earlier-batch');
    expect(readCard(previouslyDeleted).deletedAt).toBeTruthy();
  };
  await page.goto(`/b/${board.boardId}/${board.slug}`);
  await expect(page.locator(`#js-list-${listId}`)).toBeVisible();
  await page.evaluate(id => Meteor.callAsync('lists.softRemove', id), listId);
  await page.reload();
  await expect(page.locator(`#js-list-${listId}`)).toHaveCount(0);
  expectDeletionBatch(true);
  // Negative: Ctrl+Z inside a field is the field's own undo.
  await page.locator('body').evaluate(() => {
    const i = document.createElement('input'); i.className = 'probe-input'; document.body.appendChild(i); i.focus();
  });
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(500);
  expect(db.findOne('lists', { _id: listId }).deletedAt).toBeTruthy();
  await page.locator('.probe-input').evaluate(i => { i.blur(); i.remove(); });
  await page.keyboard.press('Control+z');
  await expect(page.locator(`#js-list-${listId}`)).toBeVisible({ timeout: 15_000 });
  expect(db.findOne('lists', { _id: listId }).deletedAt).toBeFalsy();
  expectDeletionBatch(false);
  await page.keyboard.press('Control+Shift+z');
  await expect(page.locator(`#js-list-${listId}`)).toHaveCount(0);
  expect(db.findOne('lists', { _id: listId }).deletedAt).toBeTruthy();
  expectDeletionBatch(true);
  await page.keyboard.press('Control+z');
  await expect(page.locator(`#js-list-${listId}`)).toBeVisible();
  expect(db.findOne('lists', { _id: listId }).deletedAt).toBeFalsy();
  expectDeletionBatch(false);

  // The replay checkpoints appear in History but do not become undo targets.
  await page.goto(`/b/${board.boardId}/history`);
  await expect(page.locator('.js-history-row')).toHaveCount(4);
  await expect(page.locator('.history-table')).toContainText('Restored');
});

test('History compares compound rules in order and keeps creation and removal single-sided', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const entityId = db.uid('rule');
  const before = {
    rule: { _id: entityId, boardId, title: 'Review <input>' },
    trigger: { desc: 'Card added' }, extraTriggers: [{ activityType: 'cardMoved' }],
    action: { desc: 'Assign' }, extraActions: [{ actionType: 'notify' }, { desc: 'Label' }],
  };
  const after = {
    rule: { ...before.rule, title: 'Ship', enabled: false },
    trigger: { desc: 'Card moved' }, action: { desc: 'Archive' },
  };
  const oldText = 'Review <input> — Card added — cardMoved — Assign — notify — Label — Enabled';
  const newText = 'Ship — Card moved — Archive — Disabled';
  const cases = [
    ['added', { rule: null }, before, oldText],
    ['edited', before, after, oldText + ' → ' + newText],
    ['edited', after, before, newText + ' → ' + oldText],
    ['edited', before, { ...before, action: { desc: 'Assign', value: 'private-data' } }, oldText],
    ['removed', after, { rule: null }, 'Ship — Card moved — Archive — Removed'],
  ];
  const ids = cases.map(() => db.uid('rule-history'));
  try {
    cases.forEach(([changeType, previousContent, newContent], index) => {
      db.insertOne('changeHistory', {
        _id: ids[index], boardId, entityType: 'rule', entityId, group: 'rules',
        changeType, previousContent, newContent, userId: user.id, createdAt: new Date(),
      });
    });
    await page.goto('/b/' + boardId + '/history');
    for (const [index, id] of ids.entries()) {
      const content = page.locator(`.js-history-row[data-id="${id}"] .history-content`);
      await expect(content).toHaveText(cases[index][3]);
      await expect(content.locator('input')).toHaveCount(0);
    }
  } finally {
    db.deleteMany('changeHistory', { _id: { $in: ids } });
  }
});
