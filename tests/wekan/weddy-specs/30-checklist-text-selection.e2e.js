'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('a canvas click preserves a checklist selection but otherwise closes the routed card', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const checklistId = db.uid('checklist');
  db.insertOne('checklists', {
    _id: checklistId, boardId: board.boardId, cardId: card._id, title: 'Checklist', sort: 0,
  });
  db.insertOne('checklistItems', {
    _id: db.uid('item'), boardId: board.boardId, cardId: card._id, checklistId, title: 'Select this item', sort: 0,
  });

  await page.goto(`/b/${board.boardId}/${board.slug}/${card._id}`);
  const details = page.locator('.board-wrapper > .js-card-details');
  const item = details.locator('.js-checklist-item .item-title');
  await expect(item).toBeVisible();
  const selected = await item.evaluate(el => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    return selection.toString();
  });
  expect(selected).toContain('Select this item');

  const canvas = page.locator('.board-canvas');
  await canvas.dispatchEvent('click', { button: 0 });
  await expect(details).toBeVisible();
  await page.evaluate(() => window.getSelection().removeAllRanges());
  await canvas.dispatchEvent('click', { button: 0 });
  await expect(details).toHaveCount(0);
});
