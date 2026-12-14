'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('minicard issue types show the mapped icon and respect the display setting', async ({ boardPage: page, board }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  const mini = page.locator('.js-minicard[data-card-id="' + card._id + '"]');
  const badge = mini.locator('.minicard-issue-type');

  db.updateOne('cards', selector, { $set: { 'scrum.issueType': 'User Story' } });
  await page.reload();
  await expect(badge).toHaveText('User Story');
  await expect(badge).toHaveAttribute('title', 'User Story');
  await expect(badge).toHaveClass(/issue-type-green/);
  await expect(badge.locator('.fa-bookmark')).toBeVisible();

  db.updateOne('cards', selector, { $set: { 'scrum.issueType': 'Customer Request' } });
  await page.reload();
  await expect(badge).toHaveText('Customer Request');
  await expect(badge).toHaveClass(/issue-type-grey/);
  await expect(badge.locator('.fa-circle-o')).toBeVisible();

  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsIssueTypeOnMinicard: false } });
  await page.reload();
  await expect(mini).toBeVisible();
  await expect(badge).toHaveCount(0);
  expect(db.findOne('cards', selector).scrum.issueType).toBe('Customer Request');
});
