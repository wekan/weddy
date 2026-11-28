'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithToken } = require('../tests/playwright/helpers/auth');
const db = require('../tests/playwright/helpers/db');
const words = require('../imports/i18n/data/en.i18n.json');

test('Card History shows checklist completion and visibility values', async ({ page, board, user }) => {
  const boardId = board.boardId;
  const cardId = db.findOne('cards', { boardId })._id;
  const checklistId = db.uid('checklist');
  const itemId = db.uid('checklist-item');
  const cases = [
    { entityType: 'checklistItem', entityId: itemId, field: 'isFinished', value: true, label: 'completed' },
    { entityType: 'checklist', entityId: checklistId, field: 'hideCheckedChecklistItems', value: false, label: 'hideCheckedChecklistItems' },
    { entityType: 'checklist', entityId: checklistId, field: 'hideAllChecklistItems', value: true, label: 'hideAllChecklistItems' },
  ].map(entry => ({ ...entry, id: db.uid('checklist-history') }));
  try {
    for (const { id, entityType, entityId, field, value } of cases) {
      db.insertOne('changeHistory', {
        _id: id, boardId, cardId, entityId, entityType, userId: user.id,
        group: 'checklists', changeType: 'edited', createdAt: new Date(),
        previousContent: { field, value: !value },
        newContent: { field, value },
      });
    }
    await loginWithToken(page, user.id, user.token);
    await page.goto('/b/' + boardId + '/history?card=' + cardId);
    for (const { id, value, label } of cases) {
      const row = page.locator('.js-history-row[data-id="' + id + '"]');
      await expect(row.locator('.history-group')).toHaveText(words[label]);
      await expect(row.locator('.history-content')).toHaveText(words[value ? 'yes' : 'no']);
    }
  } finally {
    db.deleteMany('changeHistory', { boardId, _id: { $in: cases.map(entry => entry.id) } });
  }
});
