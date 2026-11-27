'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const BoardPage = require('../tests/playwright/pages/BoardPage');

test('drag a checklist item into an empty checklist', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const source = db.uid('source');
  const target = db.uid('target');
  const item = db.uid('item');
  for (const [sort, id] of [source, target].entries()) {
    db.insertOne('checklists', {
      _id: id, boardId: board.boardId, cardId: card._id, title: `Checklist ${sort}`, sort,
    });
  }
  db.insertOne('checklistItems', {
    _id: item, boardId: board.boardId, cardId: card._id, checklistId: source, title: 'Drag me', sort: 0,
  });

  await new BoardPage(page).clickCard(card.listId, card.title);
  const from = page.locator(`.js-checklist-item[data-item="${item}"]`);
  const destination = page.locator(`.js-checklist[data-checklist="${target}"]`);
  const title = destination.locator('.checklist-title');
  await expect(from).toBeVisible();
  await title.scrollIntoViewIfNeeded();
  const start = await from.boundingBox();
  const end = await title.boundingBox();
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 15 });
  await page.mouse.up();

  await expect.poll(() => db.findOne('checklistItems', { _id: item }).checklistId).toBe(target);
  await expect(destination.getByText('Drag me')).toBeVisible();
});
