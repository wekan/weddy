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

test('cross-board History resolves locations only on readable boards', async ({ boardPage: page, board, user, user2 }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const source = db.seedBoard({ ownerId: user.id, title: 'Private planning' });
  const card = db.findOne('cards', { boardId: board.boardId });
  const rowId = db.uid('cross-board-history');
  try {
    db.addBoardMember({ boardId: board.boardId, userId: user2.id });
    db.updateOne('boards', { _id: source.boardId }, { $set: { permission: 'private' } });
    db.updateOne('lists', { _id: source.listIds[0] }, { $set: { title: 'Private review' } });
    db.updateOne('swimlanes', { _id: source.swimlaneId }, { $set: { title: 'Private lane' } });
    db.insertOne('changeHistory', {
      _id: rowId, boardId: board.boardId, userId: user.id, cardId: card._id,
      entityType: 'card', entityId: card._id, group: 'position', changeType: 'moved', createdAt: new Date(),
      previousContent: { boardId: source.boardId, listId: source.listIds[0], swimlaneId: source.swimlaneId },
      newContent: { boardId: board.boardId, listId: card.listId, swimlaneId: card.swimlaneId },
    });
    const path = '/b/' + board.boardId + '/history';
    const row = page.locator('.js-history-row[data-id="' + rowId + '"] .history-content');
    await page.goto(path);
    await expect(row).toContainText('Private planning / Private lane / Private review →');
    await loginWithToken(page, user2.id, user2.token);
    await page.goto(path);
    await expect(row).toBeVisible();
    await expect(row).not.toContainText('Private');
    await expect(row).toContainText(source.listIds[0]);
  } finally {
    db.deleteOne('changeHistory', { _id: rowId });
    db.cleanup({ boardIds: [source.boardId] });
  }
});

for (const mode of ['REST', 'HTML5']) {
  test(mode + ' records the original and new positions of a cross-board move', async ({ boardPage: page, board, user }) => {
    const target = db.seedBoard({ ownerId: user.id, title: 'Destination board' });
    const card = db.findOne('cards', { boardId: board.boardId });
    const scope = { cardId: card._id, group: 'position' };
    const [listId] = target.listIds;
    try {
      let response;
      if (mode === 'REST') {
        const path = '/api/boards/' + board.boardId + '/lists/' + card.listId + '/cards/' + card._id;
        const headers = { Authorization: 'Bearer ' + user.token };
        const current = await page.request.get(path, { headers });
        expect(current.status()).toBe(200);
        expect(current.headers().etag).toBeTruthy();
        response = await page.request.put(path, {
          headers: { ...headers, 'If-Match': current.headers().etag },
          data: { newBoardId: target.boardId, newListId: listId, newSwimlaneId: target.swimlaneId, moveReason: 'Handoff' },
        });
      } else {
        response = await page.request.post('/_methods/moveBoardObjects', {
          data: [board.boardId, [{ id: card._id, kind: 'card' }],
            { boardId: target.boardId, listId, swimlaneId: target.swimlaneId }],
        });
      }
      expect(response.status(), await response.text()).toBe(200);
      const rows = db.find('changeHistory', scope);
      expect(rows).toHaveLength(1);
      const [row] = rows;
      expect(row).toMatchObject({
        boardId: target.boardId, changeType: 'moved',
        previousContent: { boardId: board.boardId, listId: card.listId, swimlaneId: card.swimlaneId },
        newContent: { boardId: target.boardId, listId, swimlaneId: target.swimlaneId },
      });
      if (mode === 'REST') expect(row.newContent.lastMoveReason).toBe('Handoff');
      await page.goto('/b/' + target.boardId + '/history');
      const summary = page.locator('.js-history-row[data-id="' + row._id + '"] .history-content');
      await expect(summary).toContainText('→ Destination board /');
      if (mode === 'REST') await expect(summary).toContainText('Handoff');
      const replay = async direction => {
        const response = await page.request.post('/_methods/changeHistory.' + direction + 'Last', {
          data: [target.boardId],
        });
        expect(response.status(), await response.text()).toBe(200);
        return (await response.json()).result;
      };
      db.updateOne('cards', { _id: card._id }, { $set: { sort: row.newContent.sort + 100 } });
      try {
        const stale = await page.request.post('/_methods/changeHistory.undoLast', {
          data: [target.boardId],
        });
        expect(stale.ok()).toBe(false);
        expect((await stale.json()).error).toBe('history-conflict');
        expect(db.findOne('cards', { _id: card._id })).toMatchObject({
          boardId: target.boardId, sort: row.newContent.sort + 100,
        });
        expect(db.findOne('changeHistory', { _id: row._id }).undone).toBeFalsy();
      } finally {
        db.updateOne('cards', { _id: card._id }, { $set: { sort: row.newContent.sort } });
      }
      const sourceBoard = db.findOne('boards', { _id: board.boardId });
      db.updateOne('boards', { _id: board.boardId }, { $set: { members: [] } });
      try {
        const denied = await page.request.post('/_methods/changeHistory.undoLast', {
          data: [target.boardId],
        });
        expect(denied.ok()).toBe(false);
        expect((await denied.json()).error).toBe('not-authorized');
        expect(db.findOne('cards', { _id: card._id }).boardId).toBe(target.boardId);
        expect(db.findOne('changeHistory', { _id: row._id }).undone).toBeFalsy();
      } finally {
        db.updateOne('boards', { _id: board.boardId }, { $set: { members: sourceBoard.members } });
      }
      expect(await replay('undo')).toMatchObject({ undone: true });
      expect(db.findOne('cards', { _id: card._id })).toMatchObject({ boardId: board.boardId, listId: card.listId, swimlaneId: card.swimlaneId, sort: row.previousContent.sort });
      expect(await replay('redo')).toMatchObject({ redone: true });
      expect(db.findOne('cards', { _id: card._id })).toMatchObject({ boardId: target.boardId, listId, swimlaneId: target.swimlaneId, sort: row.newContent.sort });


      expect(await replay('undo')).toMatchObject({ undone: true });
      await page.goto('/b/' + target.boardId + '/history');
      await page.locator('.js-history-row[data-id="' + row._id + '"] .js-history-select').check();
      await page.locator('.js-history-restore').click();
      await expect.poll(() => db.findOne('cards', { _id: card._id })).toMatchObject({
        boardId: target.boardId, listId, swimlaneId: target.swimlaneId, sort: row.newContent.sort,
      });
      await expect.poll(() => db.findOne('changeHistory', { ...scope, restoredFromId: row._id })?.changeType)
        .toBe('restored');
    } finally {
      db.deleteMany('changeHistory', scope);
      db.cleanup({ boardIds: [target.boardId] });
    }
  });
}

test('History shows sort changes within one list and swimlane', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId, listId, swimlaneId } = db.findOne('cards', { boardId });
  const { title } = db.findOne('lists', { _id: listId });
  const location = { boardId, listId, swimlaneId };
  const rows = [];
  try {
    for (const [before, after, summary] of [
      [0, 1.5, title + ' · 0 → 1.5 — Review'],
      [2, 0, title + ' · 2 → 0 — Review'],
      [0, 0, title + ' — Review'],
      [null, 2, title + ' — Review'],
      [2, '3', title + ' — Review'],
    ]) {
      const _id = db.uid('reorder');
      db.insertOne('changeHistory', {
        _id, boardId, cardId, entityType: 'card', entityId: cardId, userId: user.id,
        group: 'position', changeType: 'moved', createdAt: new Date(),
        previousContent: { ...location, sort: before },
        newContent: { ...location, sort: after, lastMoveReason: 'Review' },
      });
      rows.push({ _id, summary });
    }
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    for (const { _id, summary } of rows) {
      await expect(page.locator(`.js-history-row[data-id="${_id}"] .history-content`)).toHaveText(summary);
    }
  } finally {
    db.deleteMany('changeHistory', { boardId, _id: { $in: rows.map(row => row._id) } });
  }
});
