'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

function addChecklist(card) {
  const id = db.uid('check');
  db.insertOne('checklists', {
    _id: id, cardId: card._id, boardId: card.boardId, title: 'Source tasks',
    sort: 0, showChecklistAtMinicard: true, createdAt: new Date()
  });
  db.insertOne('checklistItems', {
    _id: db.uid('item'), checklistId: id, cardId: card._id, boardId: card.boardId,
    title: 'Source task', sort: 0, isFinished: false
  });
  return id;
}

test('linked minicards fold source checklists independently and retain the fold on reload', async ({ boardPage: page, board, user }) => {
  const original = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const linkedId = db.uid('link');
  db.insertOne('cards', {
    ...original, _id: linkedId, listId: board.listIds[1], linkedId: original._id, type: 'cardType-linkedCard'
  });
  const checklistId = addChecklist(original);
  db.updateOne('boards', { _id: board.boardId }, { $set: { sharedListHeaders: true } });
  db.updateOne('users', { _id: user.id }, { $set: {
    'profile.language': 'fa', 'profile.boardView': 'board-view-swimlanes',
    'profile.collapsedCardSections': { [original._id]: { labels: true } }
  } });

  await page.reload();
  const group = id => page.locator(`.js-minicard[data-card-id="${id}"] .minicard-checklist[data-checklist="${checklistId}"]`);
  const source = group(original._id);
  const linked = group(linkedId);
  const caret = linked.locator('.js-collapse-checklist');
  await expect(source.locator('.js-checklist-item')).toHaveCount(1);
  await expect(linked.locator('.js-checklist-item')).toHaveCount(1);
  await caret.click();
  await expect(caret).toHaveAttribute('aria-expanded', 'false');
  await expect(linked.locator('.js-checklist-item')).toHaveCount(0);
  await expect(source.locator('.js-checklist-item')).toHaveCount(1);
  await expect(page.locator('.card-details')).toHaveCount(0);
  const saved = () => db.findOne('users', { _id: user.id }).profile.collapsedCardSections;
  expect(saved()).toMatchObject({
    [original._id]: { labels: true }, [linkedId]: { [`checklist-${checklistId}`]: true }
  });

  await page.reload();
  await expect(caret).toHaveAttribute('aria-expanded', 'false');
  await expect(source.locator('.js-checklist-item')).toHaveCount(1);
  await expect(linked.locator('.js-checklist-item')).toHaveCount(0);
  await caret.click();
  await expect(caret).toHaveAttribute('aria-expanded', 'true');
  await expect(linked.locator('.js-checklist-item')).toHaveCount(1);
  expect(saved()[linkedId][`checklist-${checklistId}`]).toBe(false);
});

test('a linked minicard hides checklists from an unreadable source board', async ({ boardPage: page, board, user2 }) => {
  const privateBoard = db.seedBoard({ ownerId: user2.id, listCount: 1, cardTitlesPerList: [['Private source']] });
  try {
    const source = db.findOne('cards', { boardId: privateBoard.boardId, title: 'Private source' });
    addChecklist(source);
    const original = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
    const linkedId = db.uid('link');
    db.insertOne('cards', { ...original, _id: linkedId, linkedId: source._id, type: 'cardType-linkedCard' });
    await page.reload();
    const card = page.locator(`.js-minicard[data-card-id="${linkedId}"]`);
    await expect(card).toBeVisible();
    await expect(card.locator('.minicard-checklist')).toHaveCount(0);
  } finally {
    db.cleanup({ boardIds: [privateBoard.boardId] });
  }
});

test('minicard checklist progress counts hidden items and stays visible when folded', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const checklistId = addChecklist(card);
  db.updateOne('checklists', { _id: checklistId }, { $set: { hideCheckedChecklistItems: true } });
  for (const sort of [1, 2]) {
    db.insertOne('checklistItems', {
      _id: db.uid('item'), checklistId, cardId: card._id, boardId: card.boardId,
      title: `Extra task ${sort}`, sort, isFinished: sort === 1
    });
  }
  await page.reload();
  const group = page.locator(`.minicard-checklist[data-checklist="${checklistId}"]`);
  const bar = group.getByRole('progressbar', { name: 'Source tasks' });
  await expect(bar).toHaveAttribute('aria-valuenow', '33');
  await expect(group.locator('.checklist-progress-text')).toHaveText('33%');
  await expect(group.locator('.js-checklist-item')).toHaveCount(2);
  await group.locator('.js-collapse-checklist').click();
  await expect(group.locator('.js-checklist-item')).toHaveCount(0);
  await expect(bar).toBeVisible();
  await expect(bar).toHaveAttribute('aria-valuenow', '33');
});

for (const handles of [false, true]) {
  test(`reorder minicard checklist items and keep their order on reload (handles ${handles})`, async ({ boardPage: page, board, user }) => {
    const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
    const checklistId = addChecklist(card);
    for (const sort of [1, 2]) {
      db.insertOne('checklistItems', {
        _id: db.uid('item'), checklistId, cardId: card._id, boardId: card.boardId,
        title: `Extra task ${sort}`, sort, isFinished: false
      });
    }
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.showDesktopDragHandles': handles } });
    await page.reload();
    const group = page.locator(`.minicard-checklist[data-checklist="${checklistId}"]`);
    await group.locator('.js-collapse-checklist').click();
    await expect(group.locator('.js-checklist-item')).toHaveCount(0);
    await group.locator('.js-collapse-checklist').click();
    const items = group.locator('.js-checklist-item');
    await expect(items).toHaveCount(3);
    const start = await (handles ? items.first().locator('.checklistitem-handle') : items.first().locator('.item-title')).boundingBox();
    const end = await items.last().boundingBox();
    const x = start.x + start.width / 2;
    await page.mouse.move(x, start.y + start.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, end.y + end.height - 2, { steps: 20 });
    await page.mouse.up();
    const order = ['Extra task 1', 'Extra task 2', 'Source task'];
    await expect(items.locator('.item-title')).toHaveText(order);
    await expect.poll(() => db.find('checklistItems', { checklistId }).sort((a, b) => a.sort - b.sort).map(item => item.title)).toEqual(order);
    await expect(page.locator('.card-details')).toHaveCount(0);
    await page.reload();
    await expect(items.locator('.item-title')).toHaveText(order);
  });
}

test('check and uncheck a minicard checklist item without opening its card', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const checklistId = addChecklist(card);
  const item = db.findOne('checklistItems', { checklistId });
  await page.reload();
  const group = page.locator(`.minicard-checklist[data-checklist="${checklistId}"]`);
  const checkbox = group.getByRole('checkbox', { name: 'Source task', exact: true }).filter({ visible: true });
  const progress = group.getByRole('progressbar', { name: 'Source tasks' });
  await expect(checkbox).toHaveAttribute('aria-checked', 'false');
  await checkbox.press('Space');
  await expect(checkbox).toHaveAttribute('aria-checked', 'true');
  await expect(progress).toHaveAttribute('aria-valuenow', '100');
  await expect(page.locator('.card-details')).toHaveCount(0);
  expect(db.findOne('checklistItems', { _id: item._id }).isFinished).toBe(true);
  await page.reload();
  await expect(checkbox).toHaveAttribute('aria-checked', 'true');
  await checkbox.click();
  await expect(checkbox).toHaveAttribute('aria-checked', 'false');
  await expect(progress).toHaveCount(0);
  await expect(page.locator('.card-details')).toHaveCount(0);
  expect(db.findOne('checklistItems', { _id: item._id }).isFinished).toBe(false);
});
