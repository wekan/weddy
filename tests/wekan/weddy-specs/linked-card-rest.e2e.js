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

test('the card composer links across boards the user can edit', async ({ boardPage: page, board, user, user2 }) => {
  const { boardId, listIds } = board;
  const sourceBoard = db.seedBoard({ ownerId: user.id, title: 'Source board', listCount: 1, cardTitlesPerList: [['Source card']] });
  const readOnly = db.seedBoard({ ownerId: user2.id, title: 'Read-only source', listCount: 1, cardTitlesPerList: [['Read-only card']] });
  try {
    db.addBoardMember({ boardId: readOnly.boardId, userId: user.id, isAdmin: false });
    const memberships = db.findOne('boards', { _id: readOnly.boardId }).members;
    db.updateOne('boards', { _id: readOnly.boardId }, { $set: { members: memberships.map(member =>
      member.userId === user.id ? { ...member, isReadOnly: true } : member) } });
    const source = db.findOne('cards', { boardId: sourceBoard.boardId, title: 'Source card' });
    await page.reload();
    const bp = new BoardPage(page);
    await bp.openAddCardTop(listIds[1]);
    await bp.list(listIds[1]).locator('.js-link').click();
    const popup = page.locator('.js-pop-over');
    const boards = popup.locator('.js-select-boards');
    const cards = popup.locator('.js-select-cards');
    await expect(boards).toHaveValue(boardId);
    await expect(boards.locator(`option[value="${readOnly.boardId}"]`)).toHaveCount(0);
    await boards.selectOption(sourceBoard.boardId);
    await cards.selectOption(source._id);
    await boards.selectOption(boardId);
    await expect(cards).toHaveValue('');
    await expect(cards.locator(`option[value="${source._id}"]`)).toHaveCount(0);
    await boards.selectOption(sourceBoard.boardId);
    await cards.selectOption(source._id);
    await popup.locator('.js-done').click();
    await expect(popup).toBeHidden();
    const mirror = db.findOne('cards', { boardId, linkedId: source._id });
    expect(mirror).toMatchObject({ listId: listIds[1], type: 'cardType-linkedCard' });
    await expect(page.locator(`.js-minicard[data-card-id="${mirror._id}"]`)).toContainText('Source card');
    expect(db.findOne('cards', { _id: source._id }).boardId).toBe(sourceBoard.boardId);
  } finally {
    db.cleanup({ boardIds: [sourceBoard.boardId, readOnly.boardId] });
  }
});

test('cross-board mirrors use the source labels and respect source write access', async ({ boardPage: page, board, user, user2 }) => {
  const { boardId, listIds, swimlaneId } = board;
  const sourceBoard = db.seedBoard({ ownerId: user2.id, title: 'Label source', listCount: 1, cardTitlesPerList: [['Source card']] });
  const labelId = db.uid('label');
  const source = db.findOne('cards', { boardId: sourceBoard.boardId, title: 'Source card' });
  try {
    db.addBoardMember({ boardId: sourceBoard.boardId, userId: user.id, isAdmin: false });
    db.updateOne('boards', { _id: sourceBoard.boardId }, { $set: {
      labels: [{ _id: labelId, name: 'Source label', color: 'green' }],
    } });
    const destinationLabel = db.uid('label');
    db.updateOne('boards', { _id: boardId }, { $set: {
      labels: [{ _id: destinationLabel, name: 'Destination label', color: 'red' }],
    } });
    const created = await page.request.post(`/api/boards/${boardId}/lists/${listIds[1]}/cards`, {
      headers: { Authorization: `Bearer ${user.token}` },
      data: { linkedId: source._id, swimlaneId },
    });
    expect(created.status()).toBe(200);
    const { _id: mirrorId } = await created.json();
    await page.reload();
    await page.locator(`.js-minicard[data-card-id="${mirrorId}"]`).click();

    const details = page.locator('.js-card-details');
    const addLabels = details.locator('.js-add-labels');
    await addLabels.click();
    const popup = page.locator('.js-pop-over');
    await expect(popup).not.toContainText('Destination label');
    const labelButton = popup.locator('.js-select-label').filter({ hasText: 'Source label' });
    const action = await labelButton.locator('xpath=..').getAttribute('action');
    await labelButton.click();
    await expect.poll(() => db.findOne('cards', { _id: source._id }).labelIds).toEqual([labelId]);
    await expect(details.locator('.card-details-item-labels')).toContainText('Source label');

    const history = { boardId: sourceBoard.boardId, cardId: source._id, group: 'labels' };
    await expect.poll(() => db.findOne('changeHistory', history)).toMatchObject({
      previousContent: { field: 'labelIds', value: [] },
      newContent: { field: 'labelIds', value: [labelId] },
    });
    const undo = await page.request.post('/_methods/changeHistory.undoLast', { data: [sourceBoard.boardId] });
    expect(await undo.json()).toMatchObject({ result: { undone: true } });
    await expect.poll(() => db.findOne('cards', { _id: source._id }).labelIds).toEqual([]);
    const redo = await page.request.post('/_methods/changeHistory.redoLast', { data: [sourceBoard.boardId] });
    expect(await redo.json()).toMatchObject({ result: { redone: true } });
    await expect.poll(() => db.findOne('cards', { _id: source._id }).labelIds).toEqual([labelId]);

    const removed = await page.request.post(action, { maxRedirects: 0 });
    expect([200, 303]).toContain(removed.status());
    await expect.poll(() => db.findOne('cards', { _id: source._id }).labelIds).toEqual([]);
    const removalRow = db.find('changeHistory', history).find(row =>
      row.changeType !== 'restored' && row.previousContent?.value?.[0] === labelId &&
      row.newContent?.value?.length === 0);
    expect(removalRow).toBeTruthy();
    await page.goto(`/b/${sourceBoard.boardId}/history?card=${source._id}`);
    await expect(page.locator(`.js-history-row[data-id="${removalRow._id}"] .history-content`))
      .toHaveText('Source label → —');
    const restoreLabel = await page.request.post(action, { maxRedirects: 0 });
    expect([200, 303]).toContain(restoreLabel.status());

    const memberships = db.findOne('boards', { _id: sourceBoard.boardId }).members;
    db.updateOne('boards', { _id: sourceBoard.boardId }, { $set: { members: memberships.map(member =>
      member.userId === user.id ? { ...member, isReadOnly: true } : member) } });
    await page.goto(`/b/${boardId}/${board.slug}/${mirrorId}`);
    await expect(details.locator('.card-details-item-labels')).toContainText('Source label');
    await expect(addLabels).toHaveCount(0);
    const denied = await page.request.post(action, { maxRedirects: 0 });
    expect(denied.status()).toBe(403);
    expect(db.findOne('cards', { _id: source._id }).labelIds).toEqual([labelId]);
  } finally {
    db.deleteMany('changeHistory', { boardId: sourceBoard.boardId });
    db.cleanup({ boardIds: [sourceBoard.boardId] });
  }
});

test('the card composer links another board once', async ({ boardPage: page, board, user }) => {
  const target = db.seedBoard({ ownerId: user.id, title: 'Linked board target', listCount: 1 });
  try {
    await page.reload();
    const bp = new BoardPage(page);
    const listId = board.listIds[1];
    const popup = page.locator('.js-pop-over');
    for (const submit of ['.js-link-board', '.js-done']) {
      await bp.openAddCardTop(listId);
      await bp.list(listId).locator('.js-link').click();
      await popup.locator('.js-select-boards').selectOption(target.boardId);
      await popup.locator(submit).click();
      await expect(popup).toBeHidden();
      await expect(page.locator('.js-minicard', { hasText: 'Linked board target' })).toHaveCount(1);
    }
    const matches = { boardId: board.boardId, linkedId: target.boardId, type: 'cardType-linkedBoard' };
    expect(db.countDocuments('cards', matches)).toBe(1);
    const card = db.findOne('cards', matches);
    expect(card).toMatchObject({ listId, swimlaneId: board.swimlaneId });
    await expect(page.locator(`.js-minicard[data-card-id="${card._id}"]`)).toContainText('Linked board target');
  } finally {
    db.cleanup({ boardIds: [target.boardId] });
  }
});

test('the card composer filters link sources and sorts titles naturally', async ({ boardPage: page, board, user }) => {
  const source = db.seedBoard({ ownerId: user.id, title: 'Source filters', listCount: 2,
    cardTitlesPerList: [['Item 10', 'item 2'], ['Alpha']] });
  const secondLane = db.uid('swim');
  try {
    db.insertOne('swimlanes', { _id: secondLane, boardId: source.boardId,
      title: 'Second lane', archived: false, sort: 1 });
    db.updateOne('lists', { _id: source.listIds[1] }, { $set: { swimlaneId: secondLane } });
    db.updateOne('cards', { boardId: source.boardId, title: 'Alpha' }, { $set: { swimlaneId: secondLane } });
    await page.reload();
    const bp = new BoardPage(page);
    await bp.openAddCardTop(board.listIds[1]);
    await bp.list(board.listIds[1]).locator('.js-link').click();
    const popup = page.locator('.js-pop-over');
    const boards = popup.locator('.js-select-boards');
    const lanes = popup.locator('.js-select-swimlanes');
    const lists = popup.locator('.js-select-lists');
    const cards = popup.locator('.js-select-cards');
    const titles = cards.locator('option:not([value=""])');
    await boards.selectOption(source.boardId);
    await expect(titles).toHaveText(['Alpha', 'item 2', 'Item 10']);
    await lists.selectOption(source.listIds[0]);
    await expect(titles).toHaveText(['item 2', 'Item 10']);
    await lanes.selectOption(secondLane);
    await expect(lists).toHaveValue('');
    await expect(titles).toHaveText(['Alpha']);
    await boards.selectOption(board.boardId);
    await expect(lanes).toHaveValue('');
    await expect(lists).toHaveValue('');
    await expect(cards).toHaveValue('');
  } finally {
    db.cleanup({ boardIds: [source.boardId] });
  }
});

test('the card composer excludes existing mirrors and rejects simultaneous duplicates', async ({ boardPage: page, board }) => {
  const { boardId, listIds, swimlaneId } = board;
  const source = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const create = list => page.request.post(`/b/${boardId}/lists/${list}/linked-cards`, {
    data: { linkedId: source._id, swimlaneId },
  });
  const responses = await Promise.all(listIds.slice(0, 2).map(create));
  expect(responses.map(response => response.status()).sort()).toEqual([200, 409]);
  expect(db.countDocuments('cards', { boardId, linkedId: source._id, archived: false })).toBe(1);

  await page.reload();
  const bp = new BoardPage(page);
  await bp.openAddCardTop(listIds[1]);
  await bp.list(listIds[1]).locator('.js-link').click();
  const popup = page.locator('.js-pop-over');
  const cards = popup.locator('.js-select-cards');
  await expect(cards).toBeEnabled();
  await expect(cards.locator(`option[value="${source._id}"]`)).toHaveCount(0);
});
