'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

for (const changesList of [false, true]) {
  test(`History names both swimlanes when a card ${changesList ? 'changes lists' : 'stays in the same list'}`, async ({ boardPage: page, board, user }) => {
    const { boardId, swimlaneId } = board;
    const [listId] = board.listIds;
    const destinationList = changesList ? board.listIds[1] : listId;
    const card = db.findOne('cards', { boardId, listId });
    const secondLane = db.uid('lane');
    const scope = { boardId, cardId: card._id, group: 'position' };
    try {
      db.updateOne('swimlanes', { _id: swimlaneId }, { $set: { title: 'Planning' } });
      db.updateOne('lists', { _id: listId }, { $set: { title: 'Review', swimlaneId: '' } });
      if (changesList) {
        db.updateOne('lists', { _id: destinationList }, { $set: { title: 'Deploy', swimlaneId: secondLane } });
      }
      db.insertOne('swimlanes', { _id: secondLane, boardId, title: 'Delivery', sort: 1, archived: false });
      const path = `/api/boards/${boardId}/lists/${listId}/cards/${card._id}`;
      const headers = { Authorization: `Bearer ${user.token}` };
      const current = await page.request.get(path, { headers });
      expect(current.status()).toBe(200);
      expect(current.headers().etag).toBeTruthy();
      const moved = await page.request.put(path, {
        headers: { ...headers, 'If-Match': current.headers().etag },
        data: { listId: destinationList, swimlaneId: secondLane, moveReason: 'Ready to deploy' },
      });
      expect(moved.status(), await moved.text()).toBe(200);
      const row = db.findOne('changeHistory', scope);
      expect(row?.previousContent).toMatchObject({ listId, swimlaneId });
      expect(row?.newContent).toMatchObject({ listId: destinationList, swimlaneId: secondLane });

      await page.goto(`/b/${boardId}/history?card=${card._id}`);
      await expect(page.locator(`.js-history-row[data-id="${row._id}"] .history-content`))
        .toHaveText(changesList ? 'Planning / Review → Delivery / Deploy — Ready to deploy'
          : 'Planning → Delivery — Ready to deploy');
    } finally {
      db.deleteMany('changeHistory', scope);
    }
  });
}
