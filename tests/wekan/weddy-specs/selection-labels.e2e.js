'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('add and remove a label on selected cards without changing other labels', async ({ boardPage: page, board }) => {
  const label = db.uid('selectedLabel');
  const other = db.uid('otherLabel');
  const cards = db.find('cards', { boardId: board.boardId });
  expect(cards.length).toBeGreaterThan(2);
  const [first, second, untouched] = cards;
  db.updateOne('boards', { _id: board.boardId }, { $push: { labels: { $each: [
    { _id: label, name: 'Batch label', color: 'green' },
    { _id: other, name: 'Other label', color: 'blue' },
  ] } } });
  db.updateOne('cards', { _id: first._id }, { $set: { labelIds: [label, other] } });
  db.updateOne('cards', { _id: untouched._id }, { $set: { labelIds: [label] } });
  await page.reload();
  const refused = await page.evaluate(async ({ boardId, labelId, cardId }) => {
    const result = await fetch('/b/' + encodeURIComponent(boardId) + '/selection/labels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cardIds: [cardId, 'missing-card'], addLabelIds: [labelId] }),
    });
    return result.status;
  }, { boardId: board.boardId, labelId: label, cardId: second._id });
  expect(refused).toBe(400);
  expect(db.findOne('cards', { _id: second._id }).labelIds || []).not.toContain(label);
  await page.locator('.js-multiselection-activate').click();
  for (const card of [first, second]) {
    await page.locator('.js-toggle-multi-selection[data-card="' + card._id + '"]').click();
  }
  const labels = id => db.findOne('cards', { _id: id }).labelIds || [];
  const row = page.locator('.js-toggle-label-multiselection[data-label="' + label + '"]');
  await expect(row).toHaveAttribute('aria-pressed', 'mixed');
  await row.click();
  await page.locator('.pop-over .js-add-selection-label').click();
  await expect.poll(() => labels(second._id)).toContain(label);
  await expect(row).toHaveAttribute('aria-pressed', 'true');
  await row.click();
  await expect.poll(() => labels(second._id)).not.toContain(label);
  expect(labels(first._id)).toEqual([other]);
  expect(labels(untouched._id)).toEqual([label]);
});

test('add and remove a member on selected cards without changing other members', async ({ boardPage: page, board, user, user2 }) => {
  const [first, second, untouched] = db.find('cards', { boardId: board.boardId });
  db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } } });
  db.updateOne('cards', { _id: first._id }, { $set: { members: [user.id, user2.id] } });
  db.updateOne('cards', { _id: untouched._id }, { $set: { members: [user.id] } });
  await page.reload();
  const members = id => db.findOne('cards', { _id: id }).members || [];
  const rejected = await page.evaluate(async ({ boardId, cardId }) => {
    const response = await fetch('/b/' + encodeURIComponent(boardId) + '/selection/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cardIds: [cardId], addMemberIds: ['missing-member'] }),
    });
    return response.status;
  }, { boardId: board.boardId, cardId: second._id });
  expect(rejected).toBe(400);
  expect(members(second._id)).not.toContain('missing-member');

  await page.locator('.js-multiselection-activate').click();
  for (const card of [first, second]) {
    await page.locator('.js-toggle-multi-selection[data-card="' + card._id + '"]').click();
  }
  const row = page.locator('.js-toggle-member-multiselection[data-user="' + user.id + '"]');
  await expect(row).toHaveAttribute('aria-pressed', 'mixed');
  await row.click();
  await page.locator('.pop-over .js-assign-member').click();
  await expect.poll(() => members(second._id)).toContain(user.id);
  await expect(row).toHaveAttribute('aria-pressed', 'true');
  await row.click();
  await expect.poll(() => members(second._id)).not.toContain(user.id);
  expect(members(first._id)).toEqual([user2.id]);
  expect(members(untouched._id)).toEqual([user.id]);
});
