'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const BoardPage = require('../tests/playwright/pages/BoardPage');

for (const enabled of [true, false, undefined]) {
  test(`open-card due-date shortcut honors keyboard preference (${enabled})`, async ({ boardPage: page, user, board }) => {
    const profile = 'profile.keyboardShortcuts';
    db.updateOne('users', { _id: user.id }, enabled === undefined
      ? { $unset: { [profile]: '' } }
      : { $set: { [profile]: enabled } });
    await page.reload();
    await new BoardPage(page).clickCard(board.listIds[0], 'Alpha Card');
    const card = page.locator('.board-wrapper > .js-card-details');
    const popup = page.locator('.js-pop-over form.edit-date');
    await expect(card).toBeVisible();
    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.press('d');
    if (enabled === false) {
      await expect(popup).toHaveCount(0);
      return;
    }
    await expect(popup.locator('.js-calendar-day').first()).toBeVisible();
    await popup.locator('button[type="submit"]').click();
    await expect(popup).toHaveCount(0);
    await expect.poll(() => !!db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' }).dueAt).toBe(true);
    await expect(card.locator('.due-date .js-edit-date, a.due-date.js-edit-date').first()).toBeVisible();
    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.press('Shift+D');
    await expect(popup).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(popup).toHaveCount(0);

    const editor = card.locator('textarea').filter({ visible: true }).first();
    await editor.focus();
    await page.keyboard.type('d');
    await expect(editor).toHaveValue(/d/);
    await expect(popup).toHaveCount(0);
  });
}
