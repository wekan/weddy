'use strict';
const { test, expect } = require('../fixtures');
const BoardPage = require('../pages/BoardPage');
const CardPage = require('../pages/CardPage');

test('Latin checklist menu distinguishes moving from copying', async ({ boardPage: page, board }) => {
  await page.evaluate(() => Meteor.callAsync('setLanguage', 'la'));
  await new BoardPage(page).clickCard(board.listIds[0], 'Alpha Card');
  const card = new CardPage(page);
  await card.waitForOpen();
  await card.addChecklist('Probatio');
  const checklist = card.root.locator('.js-checklist').filter({ hasText: 'Probatio' }).first();
  const menu = checklist.locator('.js-open-checklist-details-menu');
  await expect(menu).toHaveAttribute('title', 'Actiones indicis probationis');
  await menu.click();
  const pop = page.locator('.js-pop-over');
  await expect(pop.locator('.js-move-checklist')).toContainText('Transfer indicem probationis');
  await expect(pop.locator('.js-copy-checklist')).toContainText('Exscribe indicem probationis');
  await expect(pop.locator('.js-move-checklist')).not.toContainText('Exscribe');
});

test('checklist menu copies and moves completed items between cards', async ({ boardPage: page, board }) => {
  const db = require('../helpers/db');
  const boardId = board.boardId;
  const source = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const target = db.findOne('cards', { boardId, title: 'Beta Card' });
  const checklistId = db.uid('checklist');
  const itemId = db.uid('item');
  db.insertOne('checklists', { _id: checklistId, boardId, cardId: source._id, title: 'Transfer steps', sort: 0 });
  db.insertOne('checklistItems', {
    _id: itemId, boardId, cardId: source._id, checklistId, title: 'Checked step', sort: 0, isFinished: true,
  });
  await page.goto(`/b/${boardId}/${board.slug}/${source._id}`);
  for (const action of ['copy', 'move']) {
    const checklist = page.locator(`.js-checklist[data-checklist="${checklistId}"]`);
    await checklist.locator('.js-open-checklist-details-menu').click();
    await page.locator(`.js-pop-over .js-${action}-checklist`).click();
    const form = page.locator('.js-pop-over .js-checklist-target');
    await form.locator('.js-select-lists').selectOption(target.listId);
    await form.locator('.js-select-cards').selectOption(target._id);
    await form.locator('button[type="submit"]').click();
    if (action === 'copy') {
      const scope = { boardId, cardId: target._id, title: 'Transfer steps' };
      await expect.poll(() => db.countDocuments('checklists', scope)).toBe(1);
      const copy = db.findOne('checklists', scope);
      expect(copy._id).not.toBe(checklistId);
      await expect.poll(() => db.findOne('checklistItems', { checklistId: copy._id }))
        .toMatchObject({ cardId: target._id, title: 'Checked step', isFinished: true });
      expect(db.findOne('checklists', { _id: checklistId }).cardId).toBe(source._id);
    } else {
      await expect.poll(() => db.findOne('checklists', { _id: checklistId }).cardId).toBe(target._id);
      expect(db.findOne('checklistItems', { _id: itemId })).toMatchObject({
        cardId: target._id, checklistId, isFinished: true,
      });
    }
  }
});
