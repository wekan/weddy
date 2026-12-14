'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('REST creates a same-board mirror and refuses mirrors as sources', async ({ boardPage: page, board, user }) => {
  const { boardId, listIds, swimlaneId } = board;
  const source = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const url = `/api/boards/${boardId}/lists/${listIds[1]}/cards`;
  const create = linkedId => page.request.post(url, {
    headers: { Authorization: `Bearer ${user.token}` },
    data: { linkedId, swimlaneId },
  });
  const created = await create(source._id);
  expect(created.status()).toBe(200);
  const { _id: mirrorId } = await created.json();
  expect(db.findOne('cards', { _id: mirrorId })).toMatchObject({
    boardId, listId: listIds[1], linkedId: source._id, type: 'cardType-linkedCard',
  });
  await page.reload();
  await expect(page.locator(`.js-minicard[data-card-id="${mirrorId}"]`)).toContainText('Alpha Card');

  const refused = await create(mirrorId);
  expect(refused.status()).toBe(400);
  expect(await refused.json()).toMatchObject({ error: 'invalid-linked-card' });
  expect(db.countDocuments('cards', { boardId, type: 'cardType-linkedCard' })).toBe(1);
});
