'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

for (const enabled of [true, false]) {
  test(`hovered minicard due-date shortcut (enabled: ${enabled})`, async ({ boardPage: page, board, user }) => {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.keyboardShortcuts': enabled } });
    const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
    await page.reload();
    const url = page.url();
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    const picker = page.locator('.js-pop-over form.edit-date');
    await mini.focus();
    await mini.hover();
    await page.keyboard.press('d');
    if (enabled) {
      await expect(picker.locator('.js-calendar-day').first()).toBeVisible();
      await expect.poll(() => picker.evaluate(form => form.action)).toBe(new URL(`/b/${board.boardId}/cards/${card._id}/dates/due?returnBoard=1`, page.url()).href);
      await expect(page.locator('.js-card-details')).toHaveCount(0);
      expect(page.url()).toBe(url);
      await picker.locator('button[type="submit"]').click();
      await expect(picker).toHaveCount(0);
      await expect.poll(() => !!db.findOne('cards', { _id: card._id }).dueAt).toBe(true);
      await mini.hover();
      await page.keyboard.press('d');
      await expect(picker.locator('.js-delete-date')).toBeVisible();
      await page.keyboard.press('Escape');
    }
    await expect(picker).toHaveCount(0);
    await expect(page.locator('.js-card-details')).toHaveCount(0);
    expect(page.url()).toBe(url);
  });
}
