'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('checklist paragraphs follow the routed card width', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const checklistId = db.uid('checklist');
  db.insertOne('checklists', {
    _id: checklistId, boardId: board.boardId, cardId: card._id, title: 'Checklist', sort: 0,
  });
  const title = 'Review the acceptance criteria.\n\n' + 'AcceptanceCriteria'.repeat(12);
  db.insertOne('checklistItems', {
    _id: db.uid('item'), boardId: board.boardId, cardId: card._id, checklistId, title, sort: 0,
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`/b/${board.boardId}/${board.slug}/${card._id}`);
  const item = page.locator('.js-card-details .js-checklist-item .item-title');
  const paragraph = item.locator('p').last();
  await expect(paragraph).toHaveText('AcceptanceCriteria'.repeat(12));

  const measure = () => paragraph.evaluate(p => ({
    width: p.clientWidth,
    height: p.clientHeight,
    contentWidth: p.scrollWidth,
    titleWidth: p.closest('.item-title').clientWidth,
  }));
  const wide = await measure();
  expect(wide.width).toBeGreaterThan(300);
  expect(wide.width).toBe(wide.titleWidth);
  expect(wide.contentWidth).toBe(wide.width);

  await page.setViewportSize({ width: 320, height: 800 });
  await expect.poll(async () => (await measure()).width).toBeLessThan(wide.width);
  const narrow = await measure();
  expect(narrow.width).toBe(narrow.titleWidth);
  expect(narrow.contentWidth).toBe(narrow.width);
  expect(narrow.height).toBeGreaterThan(wide.height);
});
