'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { dragCardOnto } = require('../tests/playwright/helpers/dragSort');

for (const crossList of [true, false]) {
  const operation = crossList ? 'cross-list move' : 'same-list reorder';
  test(`a pending ${operation} shows the card exactly once at its destination`, async ({ boardPage, board }) => {
    const source = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
    const target = db.findOne('cards', { boardId: board.boardId, title: 'Beta Card' });
    const listId = crossList ? target.listId : source.listId;
    if (!crossList) {
      db.updateOne('cards', { _id: target._id }, { $set: { listId, sort: source.sort + 10 } });
      await boardPage.reload();
    }
    const acknowledged = Promise.withResolvers();
    const release = Promise.withResolvers();
    const moveRoute = /\/(?:b\/[^/]+\/move|_methods\/moveBoardObjects)$/;
    await boardPage.route(moveRoute, async route => {
      acknowledged.resolve();
      await release.promise;
      await route.continue();
    });

    try {
      const moving = boardPage.locator(`.js-minicard[data-card="${source._id}"]`);
      const anchor = boardPage.locator(`.js-minicard[data-card="${target._id}"]`);
      const destination = boardPage.locator(`.js-minicards[data-list="${listId}"] .minicard-title-text`);
      await expect(anchor).toBeVisible();
      await dragCardOnto(boardPage, moving, anchor, { place: 'after' });
      await acknowledged.promise;

      await expect(moving).toHaveCount(1);
      await expect(destination).toHaveText(['Beta Card', 'Alpha Card']);
      expect(db.findOne('cards', { _id: source._id }).listId).toBe(source.listId);

      release.resolve();
      await expect.poll(() => db.findOne('cards', { _id: source._id }).listId).toBe(listId);
      await expect.poll(() => {
        const moved = db.findOne('cards', { _id: source._id });
        const neighbour = db.findOne('cards', { _id: target._id });
        return moved.sort > neighbour.sort;
      }).toBe(true);
      await expect(destination).toHaveText(['Beta Card', 'Alpha Card']);
      await expect(moving).toHaveCount(1);
    } finally {
      release.resolve();
    }
  });
}
