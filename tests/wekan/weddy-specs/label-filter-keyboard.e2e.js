'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('Space cycles a label through include, exclude and clear without refocusing', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  db.updateOne('boards', { _id: board.boardId }, { $set: { labels: [{ _id: 'urgent', name: 'Urgent', color: 'red' }] } });
  db.updateOne('cards', { _id: card._id }, { $set: { labelIds: ['urgent'] } });
  await page.reload();
  await page.locator('.js-open-filter-view').click();
  const input = page.locator('.js-toggle-label-filter[data-filter-id="urgent"] input');
  const cards = page.locator('.board-canvas .js-minicard');
  await input.focus();
  await page.keyboard.press('Space');
  await expect(cards).toHaveCount(1);
  await expect(input).toBeChecked();
  await expect(input).toBeFocused();
  await page.keyboard.press('Space');
  await expect(cards).toHaveCount(2);
  await expect(input).toHaveJSProperty('indeterminate', true);
  await expect(input).toBeFocused();
  await page.keyboard.press('Space');
  await expect(cards).toHaveCount(3);
  await expect(input).not.toBeChecked();
  await expect(input).toHaveJSProperty('indeterminate', false);
  await expect(input).toBeFocused();
});
