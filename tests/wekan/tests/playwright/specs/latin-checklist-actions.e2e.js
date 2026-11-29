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

for (const crossBoard of [false, true]) {
  test(`checklist menu copies and moves completed items ${crossBoard ? 'across boards' : 'within a board'}`, async ({ boardPage: page, board, user }) => {
    const db = require('../helpers/db');
    const boardId = board.boardId;
    const source = db.findOne('cards', { boardId, title: 'Alpha Card' });
    const destination = crossBoard ? db.seedBoard({ ownerId: user.id, cardTitlesPerList: [['Beta Card']] }) : board;
    const target = db.findOne('cards', { boardId: destination.boardId, title: 'Beta Card' });
    try {
      const checklistId = db.uid('checklist');
      const itemId = db.uid('item');
      const activityId = db.uid('activity');
      db.insertOne('checklists', { _id: checklistId, boardId, cardId: source._id, title: 'Transfer steps', sort: 0 });
      db.insertOne('checklistItems', {
        _id: itemId, boardId, cardId: source._id, checklistId, title: 'Checked step', sort: 0, isFinished: true,
      });
      db.insertOne('activities', {
        _id: activityId, boardId, cardId: source._id, checklistId,
        listId: source.listId, swimlaneId: source.swimlaneId,
        userId: user.id, activityType: 'addChecklist', createdAt: new Date(),
      });
      await page.goto(`/b/${boardId}/${board.slug}/${source._id}`);
      for (const action of ['copy', 'move']) {
        const checklist = page.locator(`.js-checklist[data-checklist="${checklistId}"]`);
        await checklist.locator('.js-open-checklist-details-menu').click();
        await page.locator(`.js-pop-over .js-${action}-checklist`).click();
        const form = page.locator('.js-pop-over .js-checklist-target');
        if (crossBoard) await form.locator('.js-select-boards').selectOption(destination.boardId);
        await form.locator('.js-select-lists').selectOption(target.listId);
        await form.locator('.js-select-cards').selectOption(target._id);
        await form.locator('button[type="submit"]').click();
        if (action === 'copy') {
          const scope = { boardId: destination.boardId, cardId: target._id, title: 'Transfer steps' };
          await expect.poll(() => db.countDocuments('checklists', scope)).toBe(1);
          const copy = db.findOne('checklists', scope);
          expect(copy._id).not.toBe(checklistId);
          await expect.poll(() => db.findOne('checklistItems', { checklistId: copy._id }))
            .toMatchObject({ boardId: destination.boardId, cardId: target._id, title: 'Checked step', isFinished: true });
          expect(db.findOne('checklists', { _id: checklistId }).cardId).toBe(source._id);
        } else {
          await expect.poll(() => db.findOne('checklists', { _id: checklistId }).cardId).toBe(target._id);
          expect(db.findOne('checklistItems', { _id: itemId })).toMatchObject({
            boardId: destination.boardId, cardId: target._id, checklistId, isFinished: true,
          });
        }
      }
      const activity = () => db.findOne('activities', { _id: activityId });
      expect(activity()).toMatchObject({ boardId, cardId: target._id, listId: source.listId, swimlaneId: source.swimlaneId });
      if (crossBoard) {
        const response = await page.request.post(`/b/${destination.boardId}/cards/${target._id}/checklists/${checklistId}/move-to`, {
          form: { boardId, cardId: source._id },
        });
        expect(response.ok()).toBe(true);
        expect(db.findOne('checklistItems', { _id: itemId })).toMatchObject({ boardId, cardId: source._id });
        expect(activity()).toMatchObject({ boardId, cardId: source._id });
      }
    } finally {
      if (crossBoard) db.cleanup({ boardIds: [destination.boardId] });
    }
  });
}
