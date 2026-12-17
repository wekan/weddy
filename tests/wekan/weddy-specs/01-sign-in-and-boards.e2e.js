'use strict';
// Sign-in, All Boards and logging out, on a user and board seeded by WeKan's own
// helpers: Weddy's WeKan reads WeKan's documents as they are.
const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithCredentials, logout } = require('../tests/playwright/helpers/auth');
const { setPassword } = require('./helpers.cjs');

test('the sign-in form signs a WeKan user in, and All Boards lists their board', async ({ page, user, board }) => {
  await setPassword(user.id, 'Weddy-pw-1');
  await loginWithCredentials(page, user.username, 'Weddy-pw-1');
  if (process.env.WELITE_TEST_RESULTS) await page.getByRole('link', { name: /Remaining/ }).click();
  await expect(page.locator('.board-list-item-name', { hasText: `E2E Board ${board.boardId}` })).toBeVisible();
  await logout(page);
  await page.goto('/');
  await expect(page).toHaveURL(/\/sign-in$/);
});

test('an e-mail address signs in too', async ({ page, user }) => {
  await setPassword(user.id, 'Weddy-pw-2');
  await loginWithCredentials(page, user.email, 'Weddy-pw-2');
  await expect(page.locator('.board-list-title')).toBeVisible();
});

test('negative: a wrong password shows the error and stays on sign-in', async ({ page, user }) => {
  await setPassword(user.id, 'Weddy-pw-3');
  await page.goto('/sign-in');
  await page.locator('#at-field-username_and_email').fill(user.username);
  await page.locator('#at-field-password').fill('not-it');
  await page.locator('#at-btn').click();
  await expect(page.locator('.js-login-error')).toBeVisible();
  await expect(page).toHaveURL(/\/sign-in$/);
});

test('a board is created from All Boards', async ({ loggedInPage: page }) => {
  if (process.env.WELITE_TEST_RESULTS) await page.locator('#header-new-board-icon').click();
  await page.locator('.js-new-board-title').fill('Weddy board');
  await page.locator('.js-add-board-form button[type=submit], .js-create-board-form input[type=submit]').click();
  await expect(page.locator('.header-board-name')).toHaveText('Weddy board');
  await expect(page.locator('.js-swimlane')).toHaveCount(1);
});

test('negative: another user does not see the board, in the list or by its address', async ({ page, user2, board }) => {
  const { loginWithToken, } = require('../tests/playwright/helpers/auth');
  await loginWithToken(page, user2.id, user2.token);
  if (process.env.WELITE_TEST_RESULTS) await page.getByRole('link', { name: /Remaining/ }).click();
  await expect(page.locator('.board-list-item-name', { hasText: board.boardId })).toHaveCount(0);
  const res = await page.goto(`/b/${board.boardId}/${board.slug}`);
  expect(res.status()).toBe(404);
  await expect(page.locator('.js-board-not-found')).toBeVisible();
});

test('Templates navigation leaves an empty collection alone and keeps stars in their sections', async ({ boardPage: page, user, board }) => {
  const db = require('../tests/playwright/helpers/db');
  const containers = () => db.find('boards', { type: 'template-container', 'members.userId': user.id });
  const pointer = () => db.findOne('users', { _id: user.id }).profile?.templatesBoardId;
  expect(containers()).toHaveLength(0);
  expect(pointer()).toBeFalsy();
  await page.goto('/templates');
  await expect(page).toHaveURL(/\/allboards\/templates$/);
  await expect(page.locator('.js-boards')).toHaveCount(1);
  await expect(page.locator('li.js-board')).toHaveCount(0);
  expect(containers()).toHaveLength(0);
  expect(pointer()).toBeFalsy();

  const container = db.seedBoard({ ownerId: user.id });
  const template = db.seedBoard({ ownerId: user.id });
  try {
    db.updateOne('boards', { _id: container.boardId }, { $set: { type: 'template-container' } });
    db.updateOne('boards', { _id: template.boardId }, { $set: { type: 'template-board' } });
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.starredBoards': [board.boardId, container.boardId] } });
    await page.goto('/remaining');
    await expect(page).toHaveURL(/\/allboards\/remaining$/);
    const tiles = () => page.locator('li.js-board').evaluateAll(nodes => nodes.map(n => n.dataset.id).sort());
    expect(await tiles()).toEqual([board.boardId]);
    await page.locator('.js-board-sections [data-type="templates"]').click();
    await expect(page).toHaveURL(/\/allboards\/templates$/);
    expect(await tiles()).toEqual([container.boardId]);
    await page.goto('/allboards/starred');
    expect(await tiles()).toEqual([board.boardId, container.boardId].sort());
  } finally {
    db.cleanup({ boardIds: [container.boardId, template.boardId] });
  }
});
