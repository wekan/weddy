'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('due-date radios distinguish overdue dates from undated cards', async ({ boardPage: page, board }) => {
  const cards = db.find('cards', { boardId: board.boardId });
  const [past, future, undated] = cards;
  db.updateOne('cards', { _id: past._id }, { $set: { dueAt: new Date('2000-01-01') } });
  db.updateOne('cards', { _id: future._id }, { $set: { dueAt: new Date('2099-01-01') } });
  db.updateOne('cards', { _id: undated._id }, { $set: { dueAt: null } });
  db.insertOne('cards', { ...undated, _id: db.uid('card'), title: 'Missing due date' });
  const missing = db.findOne('cards', { boardId: board.boardId, title: 'Missing due date' });
  db.updateOne('cards', { _id: missing._id }, { $unset: { dueAt: '' } });
  await page.reload();
  await page.locator('.js-open-filter-view').click();
  const radios = page.locator('input[name="filter-due"]');
  const visible = () => page.locator('.board-canvas .js-minicard').evaluateAll(rows => rows.map(row => row.dataset.cardId).sort());
  await radios.and(page.locator('[value=""]')).focus();
  await page.keyboard.press('ArrowDown');
  await expect(radios.and(page.locator(':checked'))).toHaveValue('noDate');
  await expect.poll(visible).toEqual([undated._id, missing._id].sort());
  await radios.and(page.locator(':checked')).focus();
  await page.keyboard.press('ArrowDown');
  await expect(radios.and(page.locator(':checked'))).toHaveValue('past');
  await expect.poll(visible).toEqual([past._id]);
  await page.locator('.js-clear-all').click();
  await expect(radios.and(page.locator(':checked'))).toHaveValue('');
  await expect.poll(visible).toEqual([...cards.map(card => card._id), missing._id].sort());
});
