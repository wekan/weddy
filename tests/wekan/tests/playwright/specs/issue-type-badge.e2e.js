'use strict';
// A Jira issue type shows on the minicard with its icon, on a board that does
// not use Scrum; a card without one shows no badge.
const { test, expect } = require('../fixtures');
const db = require('../helpers/db');
const { openBoard } = require('../helpers/auth');

test('the minicard shows a card issue type with its icon', async ({ page, board, user }) => {
  const { loginWithToken } = require('../helpers/auth');
  const bug = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const custom = db.findOne('cards', { boardId: board.boardId, title: 'Beta Card' });
  db.updateOne('cards', { _id: bug._id }, { $set: { 'scrum.issueType': 'Bug' } });
  db.updateOne('cards', { _id: custom._id }, { $set: { 'scrum.issueType': 'Customer Escalation' } });
  expect(db.findOne('boards', { _id: board.boardId }).scrum?.enabled).toBeFalsy();
  await loginWithToken(page, user.id, user.token);
  await openBoard(page, board.boardId, board.slug);
  const minicard = title => page.locator('.minicard', { hasText: title }).first();
  await expect(minicard('Alpha Card').locator('.minicard-issue-type i.fa-bug')).toBeVisible();
  await expect(minicard('Alpha Card').locator('.minicard-issue-type')).toHaveAttribute('title', 'Bug');
  await expect(minicard('Beta Card').locator('.minicard-issue-type i.fa-circle-o')).toBeVisible();
  await expect(minicard('Beta Card').locator('.minicard-issue-type .badge-text')).toHaveText('Customer Escalation');
  await expect(minicard('Gamma Card').locator('.minicard-issue-type')).toHaveCount(0);
});

test('Board Settings hides and restores the issue-type badge on minicards', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  db.updateOne('cards', { _id: card._id }, { $set: { 'scrum.issueType': 'Bug' } });
  await openBoard(page, board.boardId, board.slug);
  const badge = page.locator(`.js-minicard[data-card-id="${card._id}"] .minicard-issue-type`);
  const toggle = async () => {
    if (!await page.locator('.board-sidebar.is-open').isVisible()) await page.locator('.js-toggle-page-sidebar').click();
    await page.locator('.board-sidebar .js-open-board-menu').click();
    await page.locator('.js-pop-over .js-open-board-card-settings').click();
    const popup = page.locator('.js-pop-over');
    await popup.locator('.js-card-field-order-row[data-key="scrumIssueType"][data-side="minicard"] button.card-field-order-toggle').click();
    await popup.locator('.js-close-pop-over').click();
  };
  await expect(badge).toBeVisible();
  await toggle();
  await expect.poll(() => db.findOne('boards', { _id: board.boardId }).allowsIssueTypeOnMinicard).toBe(false);
  await expect(badge).toHaveCount(0);
  await page.reload();
  await expect(page.locator(`.js-minicard[data-card-id="${card._id}"]`)).toBeVisible();
  await expect(badge).toHaveCount(0);
  await toggle();
  await expect(badge.locator('i.fa-bug')).toBeVisible();
});
