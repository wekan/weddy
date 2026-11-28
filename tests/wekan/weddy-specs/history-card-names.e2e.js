'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken } = require('../tests/playwright/helpers/auth');

test('Card History shows board label and active member names', async ({ page, user, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId });
  const labelId = db.uid('label');
  const unnamedLabelId = db.uid('unnamed-label');
  const unknownUserId = db.uid('unknown-user');
  const labelRow = db.uid('label-history');
  const memberRow = db.uid('member-history');

  db.updateOne('boards', { _id: board.boardId }, {
    $set: { labels: [
      { _id: labelId, name: 'Ready <now>', color: 'green' },
      { _id: unnamedLabelId, name: '', color: 'purple' },
    ] },
  });
  for (const row of [
    { _id: labelRow, group: 'labels', newContent: { field: 'labelIds', value: [labelId, unnamedLabelId] } },
    { _id: memberRow, group: 'members', newContent: { field: 'members', value: [user.id, unknownUserId] } },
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
    const labels = page.locator('.js-history-row[data-id="' + labelRow + '"]');
    const members = page.locator('.js-history-row[data-id="' + memberRow + '"]');
    await expect(labels).toContainText('Ready <now>');
    await expect(labels).toContainText('purple');
    await expect(members).toContainText(user.username);
    await expect(members).toContainText(unknownUserId);
  } finally {
    db.deleteMany('changeHistory', { _id: { $in: [labelRow, memberRow] } });
  }
});

test('Card History records and restores card labels', async ({ page, user, board }) => {
  const boardId = board.boardId;
  const cardId = db.findOne('cards', { boardId })._id;
  const labelId = db.uid('label');
  const rows = { boardId, cardId, group: 'labels', 'newContent.field': 'labelIds' };
  db.updateOne('boards', { _id: boardId }, {
    $set: { labels: [{ _id: labelId, name: 'Ready for review', color: 'green' }] },
  });
  try {
    await loginWithToken(page, user.id, user.token);
    const toggleUrl = `/b/${boardId}/cards/${cardId}/labels/${labelId}`;
    const added = await page.request.post(toggleUrl);
    expect(added.ok()).toBe(true);
    const row = db.findOne('changeHistory', { ...rows, 'newContent.value': [labelId] });
    expect(row?.newContent.value).toEqual([labelId]);

    const removed = await page.request.post(toggleUrl);
    expect(removed.ok()).toBe(true);
    expect(db.findOne('changeHistory', { ...rows, 'newContent.value': [] })?.previousContent.value)
      .toEqual([labelId]);

    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const entry = page.locator(`.js-history-row[data-id="${row._id}"]`);
    await expect(entry.locator('.history-content')).toContainText('Ready for review');
    await entry.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('cards', { _id: cardId }).labelIds).toEqual([labelId]);
    await expect.poll(() => db.findOne('changeHistory', { ...rows, restoredFromId: row._id }))
      .toMatchObject({ changeType: 'restored', newContent: { field: 'labelIds', value: [labelId] } });
  } finally {
    db.deleteMany('changeHistory', rows);
  }
});
