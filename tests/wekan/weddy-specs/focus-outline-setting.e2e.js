'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken, openBoard } = require('../tests/playwright/helpers/auth');

test('the focus-outline preference applies only to the member who changes it', async ({ boardPage: page, browser, board, user, user2 }) => {
  const change = async () => {
    await page.locator('.js-open-header-member-menu').first().click();
    await page.locator('.js-change-settings').click();
    const setting = page.locator('.js-toggle-hide-focus-outline');
    await setting.click();
  };
  await expect(page.locator('body')).not.toHaveClass(/has-hide-focus-outline/);
  await change();
  await expect.poll(() => db.findOne('users', { _id: user.id }).profile.hideFocusOutline).toBe(true);
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/has-hide-focus-outline/);

  db.addBoardMember({ boardId: board.boardId, userId: user2.id, isAdmin: false });
  const other = await browser.newPage();
  try {
    await loginWithToken(other, user2.id, user2.token);
    await openBoard(other, board.boardId, board.slug);
    await expect(other.locator('body')).not.toHaveClass(/has-hide-focus-outline/);
  } finally {
    await other.close();
  }
  await change();
  await expect.poll(() => db.findOne('users', { _id: user.id }).profile.hideFocusOutline).toBe(false);
  await page.reload();
  await expect(page.locator('body')).not.toHaveClass(/has-hide-focus-outline/);
});
