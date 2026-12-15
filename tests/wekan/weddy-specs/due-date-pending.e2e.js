'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('d during card navigation opens its due-date editor after the response', async ({ boardPage: page, board, user }) => {
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.keyboardShortcuts': true } });
  await page.reload();
  for (const title of ['Alpha Card', 'Beta Card']) {
    const card = db.findOne('cards', { boardId: board.boardId, title });
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    const url = await mini.getAttribute('up-href');
    let release, started;
    const held = new Promise(resolve => { release = resolve; });
    const requested = new Promise(resolve => { started = resolve; });
    await page.route(url, async route => {
      started();
      await held;
      await route.continue();
    }, { times: 1 });
    const picker = page.locator('.js-pop-over form.edit-date');
    try {
      await mini.click();
      await requested;
      await page.keyboard.press('d');
      await expect(picker).toHaveCount(0);
    } finally {
      release();
    }
    const panel = page.locator(`.js-card-details[data-card="${card._id}"]`);
    await expect(panel).toBeVisible();
    await expect.poll(() => picker.evaluate(form => form.action)).toBe(new URL(`/b/${board.boardId}/cards/${card._id}/dates/due`, page.url()).href);
    await panel.locator('.js-close-card-details').evaluate(link => link.click());
    await expect(picker).toHaveCount(0);
    await expect(panel).toHaveCount(0);
  }
});
