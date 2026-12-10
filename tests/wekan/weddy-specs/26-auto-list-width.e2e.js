'use strict';
// WeKan's automatic list width (#6409), from the list menu's Set width
// pop-over: the board's writer turns it on for everyone; the lists then share
// the row, with no width of their own and no resize handle. In personal mode
// each viewer has their own. WeKan has no spec of its own for it.
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken, openBoard } = require('../tests/playwright/helpers/auth');

async function toggleAutoWidth(page) {
  await page.locator('.js-open-list-menu').first().click();
  await page.locator('.js-pop-over .js-set-list-width').click();
  await page.locator('.js-pop-over .js-toggle-auto-width').click();
}

test('the Set width pop-over turns the board\'s automatic width on and off', async ({ boardPage: page, board }) => {
  await expect(page.locator('.js-list-resize-handle').first()).toBeAttached();
  await toggleAutoWidth(page);
  await expect.poll(() => db.findOne('boards', { _id: board.boardId }).autoWidth).toBe(true);
  await expect(page.locator('.js-list.list-auto-width')).toHaveCount(board.listIds.length, { timeout: 10_000 });
  await expect(page.locator('.js-list-resize-handle')).toHaveCount(0);
  const style = await page.locator('.js-list').first().getAttribute('style');
  expect(style || '').not.toContain('--list-width');
  // While it is on, the pop-over has no width to type in.
  await page.locator('.js-open-list-menu').first().click();
  await page.locator('.js-pop-over .js-set-list-width').click();
  await expect(page.locator('.js-pop-over .list-width-value')).toBeHidden();
  await page.locator('.js-pop-over .js-toggle-auto-width').click();
  await expect.poll(() => db.findOne('boards', { _id: board.boardId }).autoWidth).toBe(false);
  await expect(page.locator('.js-list.list-auto-width')).toHaveCount(0, { timeout: 10_000 });
  await expect(page.locator('.js-list-resize-handle').first()).toBeAttached();
});

test('negative: a read-only member may not switch the board\'s automatic width', async ({ page, board, user2 }) => {
  db.addBoardMember({ boardId: board.boardId, userId: user2.id });
  db.updateOne('boards', { _id: board.boardId, 'members.userId': user2.id }, { $set: { 'members.$.isReadOnly': true } });
  await loginWithToken(page, user2.id, user2.token);
  await openBoard(page, board.boardId, board.slug);
  const out = await page.evaluate(({ id }) => Meteor.callAsync('setBoardAutoWidth', id, true).then(
    () => 'allowed', e => e.error || e.reason || String(e)), { id: board.boardId });
  expect(out).toBe('error-notAuthorized');
  expect(!!db.findOne('boards', { _id: board.boardId }).autoWidth).toBe(false);
  // Nor is it offered: a read-only member's page has no Set width pop-over.
  await expect(page.locator('template[data-pop="list-width"]')).toHaveCount(0);
  await expect(page.locator('.js-list').first()).toBeVisible();
});

test('personal automatic width persists for only the member who toggles it', async ({ boardPage: page, board, user, user2 }) => {
  db.addBoardMember({ boardId: board.boardId, userId: user2.id });
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsPersonalListWidth: true, autoWidth: false } });
  await page.reload();
  await expect(page.locator('.board-wrapper')).toHaveAttribute('data-personal-width', 'true');
  await toggleAutoWidth(page);
  const preference = id => db.findOne('users', { _id: id }).profile?.autoWidthBoards?.[board.boardId];
  await expect.poll(() => preference(user.id)).toBe(true);
  await expect(page.locator('.js-list.list-auto-width')).toHaveCount(board.listIds.length);
  await page.reload();
  await expect(page.locator('.js-list.list-auto-width')).toHaveCount(board.listIds.length);
  expect(db.findOne('boards', { _id: board.boardId }).autoWidth).toBe(false);

  const other = await page.context().browser().newPage();
  try {
    await loginWithToken(other, user2.id, user2.token);
    await openBoard(other, board.boardId, board.slug);
    await expect(other.locator('.js-list').first()).toBeVisible();
    await expect(other.locator('.js-list.list-auto-width')).toHaveCount(0);
    expect(preference(user2.id)).toBeUndefined();
  } finally {
    await other.close();
  }

  await toggleAutoWidth(page);
  await expect.poll(() => preference(user.id)).toBe(false);
  await expect(page.locator('.js-list.list-auto-width')).toHaveCount(0);
  await expect(page.locator('.js-list-resize-handle').first()).toBeAttached();
});

test('Set width saves the entered width on the selected list', async ({ boardPage: page, board }) => {
  const [listId, otherListId] = board.listIds;
  const list = page.locator(`.js-list[data-list="${listId}"]`).first();
  const otherWidth = db.findOne('lists', { _id: otherListId }).width;
  await list.locator('.js-open-list-menu').click();
  await page.locator('.js-pop-over .js-set-list-width').click();
  await page.locator('.js-pop-over .list-width-value').fill('320');
  await page.locator('.js-pop-over .list-width-apply').click();
  await expect.poll(() => db.findOne('lists', { _id: listId }).width).toBe(320);
  await page.reload();
  await expect(list).toHaveAttribute('style', /--list-width:\s*320px/);
  expect(db.findOne('lists', { _id: otherListId }).width).toBe(otherWidth);
});
