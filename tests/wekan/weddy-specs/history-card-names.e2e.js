'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken } = require('../tests/playwright/helpers/auth');

test('Card History shows board label and active member names', async ({ page, user, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId });
  const labelId = db.uid('label');
  const labelRow = db.uid('label-history');
  const memberRow = db.uid('member-history');

  db.updateOne('boards', { _id: board.boardId }, {
    $set: { labels: [{ _id: labelId, name: 'Ready <now>', color: 'green' }] },
  });
  for (const row of [
    { _id: labelRow, group: 'labels', newContent: { field: 'labelIds', value: [labelId] } },
    { _id: memberRow, group: 'members', newContent: { field: 'members', value: [user.id] } },
  ]) {
    db.insertOne('changeHistory', {
      ...row, boardId: board.boardId, cardId: card._id, entityId: card._id, entityType: 'card',
      userId: user.id, changeType: 'edited', createdAt: new Date(),
    });
  }
  try {
    await loginWithToken(page, user.id, user.token);
    const url = '/b/' + board.boardId + '/history?card=' + card._id;
    await page.goto(url);
    await expect(page.locator('.js-history-row[data-id="' + labelRow + '"]')).toContainText('Ready <now>');
    await expect(page.locator('.js-history-row[data-id="' + memberRow + '"]')).toContainText(user.username);
  } finally {
    db.deleteMany('changeHistory', { _id: { $in: [labelRow, memberRow] } });
  }
});
