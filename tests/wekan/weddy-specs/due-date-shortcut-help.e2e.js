'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('board shortcut help lists the due-date key and can be opened from the header', async ({ boardPage: page, user }) => {
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.keyboardShortcuts': false } });
  await page.reload();
  const boardUrl = page.url();
  await page.keyboard.press('?');
  expect(page.url()).toBe(boardUrl);
  const help = page.getByRole('link', { name: 'Keyboard shortcuts' });
  await help.click();
  await expect(page).toHaveURL(/\/shortcuts$/);
  const due = page.locator('.shortcuts-list-item').filter({ has: page.locator('kbd', { hasText: /^d$/ }) });
  await expect(due).toContainText('Edit the due date');
  await page.goto(boardUrl);
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.keyboardShortcuts': true } });
  await page.reload();
  await page.keyboard.press('?');
  await expect(page).toHaveURL(/\/shortcuts$/);
  await expect(due).toBeVisible();
});
