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
  await page.locator(process.env.WELITE_TEST_RESULTS ? '.js-create-board-form input[type=submit]' : '.js-add-board-form button[type=submit]').click();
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

test('template creation from the grid and concurrent replacement of an archived container', async ({ boardPage: page, user }) => {
  const db = require('../tests/playwright/helpers/db');
  const containers = () => db.find('boards', { type: 'template-container', 'members.userId': user.id });
  const profile = () => db.findOne('users', { _id: user.id }).profile;
  try {
    await page.goto('/allboards/templates');
    const add = page.locator('.js-add-board .is-template-container');
    page.once('dialog', d => d.dismiss());
    await add.click();
    expect(containers()).toHaveLength(0);
    page.once('dialog', d => d.accept('Team templates'));
    await add.click();
    await expect(page.locator('li.js-board .board-list-item-name')).toHaveText('Team templates');
    const original = profile().templatesBoardId;
    expect(containers()).toMatchObject([{ _id: original, permission: 'private' }]);
    await page.evaluate(id => Meteor.callAsync('archiveBoard', id), original);
    const ids = await page.evaluate(() => Promise.all([Meteor.callAsync('ensureTemplatesBoard'), Meteor.callAsync('ensureTemplatesBoard')]));
    expect(ids[0]).not.toBe(original);
    expect(ids[1]).toBe(ids[0]);
    expect(containers()).toHaveLength(2);
    const current = profile();
    expect(current.templatesBoardId).toBe(ids[0]);
    const lanes = db.find('swimlanes', { boardId: ids[0] }).sort((a, b) => a.sort - b.sort);
    expect(lanes.map(lane => lane._id)).toEqual(['card', 'list', 'board'].map(role => current[role + 'TemplatesSwimlaneId']));
    expect(lanes.every(lane => lane.type === 'template-container')).toBe(true);
  } finally {
    db.cleanup({ boardIds: containers().map(b => b._id) });
  }
});

test('template removal checks the selector and admin rights and clears only matching profiles', async ({ boardPage: page, user, user2, board }) => {
  const db = require('../tests/playwright/helpers/db');
  const profile = id => db.findOne('users', { _id: id }).profile;
  const remove = selector => page.request.post('/_methods/%2Fboards%2Fremove', { data: [selector] });
  const old = await page.evaluate(() => Meteor.callAsync('ensureTemplatesBoard'));
  const current = await page.evaluate(() => Meteor.callAsync('createBoardWithInitialSwimlanes', {
    title: 'Current templates', type: 'template-container', permission: 'private',
    swimlanes: ['card', 'list', 'board'].map((role, sort) => ({ title: role, type: 'template-container', role, sort })),
  }));
  const foreign = db.seedBoard({ ownerId: user2.id });
  const shared = db.uid('shared'), exclusive = db.uid('exclusive');
  try {
    db.insertOne('customFields', { _id: shared, name: 'Shared', type: 'text', boardIds: [old, board.boardId] });
    db.insertOne('customFields', { _id: exclusive, name: 'Exclusive', type: 'text', boardIds: [old] });
    db.addBoardMember({ boardId: foreign.boardId, userId: user.id });
    db.updateOne('boards', { _id: foreign.boardId }, { $set: { type: 'template-container' } });
    db.updateOne('users', { _id: user2.id }, { $set: { 'profile.templatesBoardId': old, 'profile.cardTemplatesSwimlaneId': 'obsolete' } });
    const before = profile(user.id);
    expect(before.templatesBoardId).toBe(current);
    for (const selector of [{ _id: old, title: 'extra' }, { _id: foreign.boardId }]) {
      const result = await (await remove(selector)).json();
      expect(String(result.error)).toBe('403');
      expect(db.getBoard(selector._id)).toBeTruthy();
    }
    expect(await page.evaluate(id => Meteor.callAsync('/boards/remove', { _id: id }), old)).toBe(1);
    expect(db.findOne('customFields', { _id: shared }).boardIds).toEqual([board.boardId]);
    expect(db.findOne('customFields', { _id: exclusive })).toBeNull();
    expect(profile(user2.id).templatesBoardId).toBeFalsy();
    expect(profile(user2.id).cardTemplatesSwimlaneId).toBeFalsy();
    expect(profile(user.id)).toEqual(before);
    expect(db.find('swimlanes', { boardId: old })).toHaveLength(0);
    const response = await page.request.delete('/api/boards/' + current, { headers: { Authorization: 'Bearer ' + user.token } });
    expect(response.status(), await response.text()).toBe(200);
    expect(profile(user.id).templatesBoardId).toBeFalsy();
    expect(db.getBoard(board.boardId)).toBeTruthy();
  } finally {
    db.deleteMany('customFields', { _id: { $in: [shared, exclusive] } });
    db.cleanup({ boardIds: [old, current, foreign.boardId] });
  }
});

test('table creation supports Escape and saves a board', async ({ loggedInPage: page, user, board }) => {
  await page.evaluate(() => localStorage.setItem('wekan-all-boards-view', 'table'));
  await page.goto('/allboards/remaining');
  const add = page.locator('.table-page-controls .js-add-board');
  const title = page.locator('.table-page-controls input[name=title]');
  await add.click();
  await expect(title).toBeFocused();
  await title.press('Escape');
  await expect(title).toBeHidden();
  await add.click();
  await title.fill('Table board');
  await title.press('Enter');
  await expect(page.locator('.header-board-name')).toHaveText('Table board');
  await page.goto('/allboards/remaining');
  await expect(page.locator('.boards-table .board-list-item-name', { hasText: 'Table board' })).toBeVisible();
  const db = require('../tests/playwright/helpers/db');
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.defaultBoardId': board.boardId } });
  await page.goto('/allboards/home');
  await expect(page.locator('.boards-table li.js-board')).toHaveCount(1);
  await expect(page.locator('.boards-table li.js-board')).toHaveAttribute('data-id', board.boardId);
  await expect(page.locator('.js-add-board')).toHaveCount(0);
});

test('template search excludes inaccessible boards and opens the selected copy', async ({ loggedInPage: page, user, user2 }) => {
  const db = require('../tests/playwright/helpers/db');
  const seeded = db.seedTemplatesBoard({ ownerId: user.id, templateTitles: ['First', 'Second', 'Hidden'] });
  const ids = seeded.templateBoards.map(t => t.linkedBoardId);
  try {
    db.updateOne('boards', { _id: ids[2] }, { $set: { members: [{ userId: user2.id, isActive: true, isAdmin: true }] } });
    await page.locator('.js-create-board').click();
    await page.locator('.js-pop-over .js-board-template').click();
    const picker = page.locator('.js-pop-over');
    await expect(picker.locator('.js-minicard')).toHaveCount(2);
    await expect(picker).not.toContainText('Hidden');
    await picker.locator('.js-element-title').fill('Selected copy');
    const search = picker.locator('[name=searchTerm]');
    await search.fill('missing');
    await expect(picker.locator('.js-minicard:visible')).toHaveCount(0);
    await search.fill('SEC');
    await picker.locator('.js-minicard:visible').click();
    await expect(page.locator('.header-board-name')).toHaveText('Selected copy');
    ids.push(page.url().split('/b/')[1].split('/')[0]);
  } finally {
    db.cleanup({ boardIds: [seeded.containerId, ...ids] });
  }
});
