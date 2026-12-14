'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const BoardPage = require('../tests/playwright/pages/BoardPage');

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

test('the card composer creates a same-board mirror and ignores empty source choices', async ({ boardPage: page, board }) => {
  const { boardId, listIds } = board;
  const source = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const bp = new BoardPage(page);
  await bp.openAddCardTop(listIds[1]);
  const link = bp.list(listIds[1]).locator('.js-link');
  const popup = page.locator('.js-pop-over');
  await link.click();
  await expect(popup.locator('.js-select-boards')).toHaveValue(boardId);
  await popup.locator('.js-done').click();
  await expect(popup).toBeHidden();
  expect(db.countDocuments('cards', { boardId, linkedId: boardId })).toBe(0);

  await link.click();
  await popup.locator('.js-select-cards').selectOption(source._id);
  await popup.locator('.js-done').click();
  await expect(popup).toBeHidden();
  const mirror = db.findOne('cards', { boardId, linkedId: source._id });
  expect(mirror).toMatchObject({ listId: listIds[1], type: 'cardType-linkedCard' });
  await expect(page.locator(`.js-minicard[data-card-id="${mirror._id}"]`)).toContainText('Alpha Card');
});
