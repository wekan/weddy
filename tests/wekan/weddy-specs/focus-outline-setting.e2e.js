'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken, openBoard } = require('../tests/playwright/helpers/auth');

async function expectOutline(page, style) {
  const viewMenu = page.locator('.js-toggle-board-view').first();
  await page.keyboard.press('Tab');
  await viewMenu.focus();
  await expect(viewMenu).toBeFocused();
  await expect(viewMenu).toHaveCSS('outline-style', style === 'none' ? 'none' : /^(auto|solid)$/);
  if (style === 'none') await expect(viewMenu).toHaveCSS('box-shadow', 'none');
}

test('the focus-outline preference applies only to the member who changes it', async ({ boardPage: page, browser, board, user, user2 }) => {
  const change = async () => {
    await page.locator('.js-open-header-member-menu').first().click();
    await page.locator('.js-change-settings').click();
    const setting = page.locator('.js-toggle-hide-focus-outline');
    await setting.click();
  };
  await expect(page.locator('body')).not.toHaveClass(/has-hide-focus-outline/);
  await expectOutline(page, 'solid');
  await change();
  await expect.poll(() => db.findOne('users', { _id: user.id }).profile.hideFocusOutline).toBe(true);
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/has-hide-focus-outline/);
  await expectOutline(page, 'none');

  db.addBoardMember({ boardId: board.boardId, userId: user2.id, isAdmin: false });
  const other = await browser.newPage();
  try {
    await loginWithToken(other, user2.id, user2.token);
    await openBoard(other, board.boardId, board.slug);
    await expect(other.locator('body')).not.toHaveClass(/has-hide-focus-outline/);
    await expectOutline(other, 'solid');
  } finally {
    await other.close();
  }
  await change();
  await expect.poll(() => db.findOne('users', { _id: user.id }).profile.hideFocusOutline).toBe(false);
  await page.reload();
  await expect(page.locator('body')).not.toHaveClass(/has-hide-focus-outline/);
  await expectOutline(page, 'solid');
});
