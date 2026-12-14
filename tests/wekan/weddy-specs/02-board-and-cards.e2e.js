'use strict';
// The board with WeKan's own page objects: the same class names find the same parts.
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const BoardPage = require('../tests/playwright/pages/BoardPage');
const CardPage = require('../tests/playwright/pages/CardPage');

test('the seeded board shows its lists and cards', async ({ boardPage: page, board }) => {
  const bp = new BoardPage(page);
  expect(await bp.listTitles()).toEqual(['List A', 'List B', 'List C']);
  expect(await bp.getCardTitles(board.listIds[0])).toEqual(['Alpha Card']);
  expect(await bp.getCardTitles(board.listIds[1])).toEqual(['Beta Card']);
});

test('a card is added at the list, and is in WeKan\'s database', async ({ boardPage: page, board }) => {
  const bp = new BoardPage(page);
  await bp.openAddCardTop(board.listIds[0]);
  await bp.submitNewCard(board.listIds[0], 'Added in Weddy');
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Added in Weddy' });
  expect(card.listId).toBe(board.listIds[0]);
  expect(card.swimlaneId).toBe(board.swimlaneId);
  expect(card._id).toMatch(/^[23456789ABCDEFGHJKLMNPQRSTWXYZabcdefghijkmnopqrstuvwxyz]{17}$/);
});

test('browser card creation allocates numbers beyond existing cards', async ({ boardPage: page, board }) => {
  const { boardId, listIds } = board;
  db.updateOne('boards', { _id: boardId }, { $set: { cardNumber: 1 } });
  db.updateOne('cards', { boardId, title: 'Alpha Card' }, { $set: { cardNumber: 500 } });
  const bp = new BoardPage(page);
  for (const [title, number] of [['First numbered card', 501], ['Second numbered card', 502]]) {
    await bp.openAddCardTop(listIds[1]);
    await bp.submitNewCard(listIds[1], title);
    await expect.poll(() => db.findOne('cards', { boardId, title })?.cardNumber).toBe(number);
  }
  expect(db.findOne('cards', { boardId, title: 'Alpha Card' }).cardNumber).toBe(500);
});

test('a card opens its details', async ({ boardPage: page, board }) => {
  const bp = new BoardPage(page);
  await bp.clickCard(board.listIds[1], 'Beta Card');
  const cp = new CardPage(page);
  await cp.waitForOpen();
  expect(await cp.getTitle()).toBe('Beta Card');
});

test('a list is added', async ({ boardPage: page, board }) => {
  await page.locator('.js-list-form .list-name-input').fill('List D');
  await page.locator('.js-list-form button[type=submit]').click();
  await expect(page.locator('.js-list .list-header-name', { hasText: 'List D' })).toBeVisible();
  expect(db.findOne('lists', { boardId: board.boardId, title: 'List D' })).toBeTruthy();
});

test('negative: a card without a title is not added', async ({ boardPage: page, board }) => {
  const before = db.countDocuments('cards', { boardId: board.boardId });
  const res = await page.request.post(`/b/${board.boardId}/cards`, {
    form: { title: '   ', listId: board.listIds[0], swimlaneId: board.swimlaneId },
  });
  expect(res.status()).toBe(400);
  expect(db.countDocuments('cards', { boardId: board.boardId })).toBe(before);
});
test('the minicard menu opens the correct card actions', async ({ boardPage: page, board }) => {
  const mini = new BoardPage(page).minicard(board.listIds[0], 'Alpha Card');
  const menu = mini.locator('.js-open-minicard-details-menu');
  await expect(menu).toBeVisible();
  const cardPath = await menu.getAttribute('href');
  await menu.click();
  const actions = page.locator('.js-pop-over');
  await expect(actions.locator('.js-copy-card-link')).toHaveAttribute('data-path', cardPath);
  await expect(actions.locator('.js-move-card')).toBeVisible();
});

test('site settings hide the minicard controls independently of board settings', async ({ boardPage: page, board }) => {
  const mini = new BoardPage(page).minicard(board.listIds[0], 'Alpha Card');
  const menu = mini.locator('.js-open-minicard-details-menu');
  const collapse = mini.locator('.js-collapse-minicard');
  await expect(menu).toBeVisible();
  await expect(collapse).toBeVisible();
  db.updateOne('settings', {}, { $set: { 'cardFieldStates.minicardMenu': false, 'cardFieldStates.collapse': false } });
  try {
    await page.reload();
    await expect(menu).toHaveCount(0);
    await expect(collapse).toHaveCount(0);
    const settings = db.findOne('boards', { _id: board.boardId });
    expect(settings.allowsMinicardMenu).not.toBe(false);
    expect(settings.allowsMinicardCollapse).not.toBe(false);
  } finally {
    db.updateOne('settings', {}, { $unset: { 'cardFieldStates.minicardMenu': '', 'cardFieldStates.collapse': '' } });
  }
  await page.reload();
  await expect(menu).toBeVisible();
  await expect(collapse).toBeVisible();
});

test('#6811: the minicard draws filled custom fields and hides the empty ones', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const ids = { filled: db.uid('cf'), empty: db.uid('cf'), blank: db.uid('cf'), zero: db.uid('cf'), unticked: db.uid('cf') };
  const def = (id, name, type) => db.insertOne('customFields', {
    _id: id, boardIds: [board.boardId], name, type, settings: {}, showOnCard: true, showLabelOnMiniCard: true, automaticallyOnCard: true,
  });
  def(ids.filled, 'Filled field', 'text');
  def(ids.empty, 'Empty field', 'text');
  def(ids.blank, 'Blank field', 'text');
  def(ids.zero, 'Zero field', 'number');
  def(ids.unticked, 'Unticked field', 'checkbox');
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsCustomFieldsOnMinicard: true } });
  db.updateOne('cards', { _id: card._id }, { $set: { customFields: [
    { _id: ids.filled, value: 'BVH 123' }, { _id: ids.empty, value: null }, { _id: ids.blank, value: '   ' },
    { _id: ids.zero, value: 0 }, { _id: ids.unticked, value: false },
  ] } });
  await page.reload();
  const minicard = page.locator('.minicard', { hasText: 'Alpha Card' }).first();
  await expect(minicard.locator('.minicard-custom-field', { hasText: 'Filled field' })).toHaveCount(1);
  await expect(minicard.locator('.minicard-custom-field', { hasText: 'Zero field' })).toHaveCount(1);
  await expect(minicard.locator('.minicard-custom-field', { hasText: 'Unticked field' })).toHaveCount(1);
  // Negative: the empty and the blank one are not drawn.
  await expect(minicard.locator('.minicard-custom-field', { hasText: 'Empty field' })).toHaveCount(0);
  await expect(minicard.locator('.minicard-custom-field', { hasText: 'Blank field' })).toHaveCount(0);
  await expect(minicard.locator('.minicard-custom-field')).toHaveCount(3);
});

test('minicard text notes count only the card’s live notes', async ({ boardPage: page, board }) => {
  const alpha = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const beta = db.findOne('cards', { boardId: board.boardId, title: 'Beta Card' });
  const note = (card, extra = {}) => db.insertOne('card_text_notes', {
    _id: db.uid('note'), boardId: board.boardId, cardId: card._id, title: 'Note', text: 'Private note body', ...extra,
  });
  note(alpha);
  note(alpha);
  note(alpha, { deletedAt: new Date() });
  note(beta);
  const mini = new BoardPage(page).minicard(board.listIds[0], 'Alpha Card');
  await page.reload();
  await expect(mini.locator('.minicard-text-notes')).toHaveCount(0);
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsTextNotesOnMinicard: true } });
  await page.reload();
  await expect(mini.locator('.minicard-text-notes')).toHaveText('2');
  await expect(mini).not.toContainText('Private note body');
});

test('minicard description badge follows the board settings and stored description', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
  const badge = mini.locator('.badges .badge[title]');
  for (const [description, showText, showBadge, expected] of [
    ['Details <here>', false, true, true],
    ['Details <here>', true, true, false],
    ['Details <here>', false, false, false],
    ['  ', false, true, true],
    ['', false, true, false],
  ]) {
    db.updateOne('boards', { _id: board.boardId }, { $set: {
      allowsDescriptionTextOnMinicard: showText, allowsDescriptionBadgeOnMinicard: showBadge,
    } });
    db.updateOne('cards', { _id: card._id }, { $set: { description } });
    await page.reload();
    await expect(badge).toHaveCount(expected ? 1 : 0);
    if (expected) await expect(badge).toHaveAttribute('title', description);
    await expect(mini.locator('.minicard-description')).toHaveCount(showText ? 1 : 0);
  }
});

test('minicard subtask progress includes completed and archived subtasks', async ({ boardPage: page, board, user, user2 }) => {
  const alpha = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const beta = db.findOne('cards', { boardId: board.boardId, title: 'Beta Card' });
  const child = (title, fields) => db.insertOne('cards', {
    _id: db.uid('card'), boardId: board.boardId, listId: beta.listId, swimlaneId: beta.swimlaneId,
    title, archived: false, sort: 100, ...fields,
  });
  db.updateOne('cards', { _id: beta._id }, { $set: { parentId: alpha._id } });
  child('Done child', { parentIds: [alpha._id], dueComplete: true });
  child('Archived child', { parentId: alpha._id, parentIds: [alpha._id], archived: true });
  child('Deleted child', { parentId: alpha._id, deletedAt: new Date() });
  await page.reload();
  const badge = new BoardPage(page).minicard(board.listIds[0], 'Alpha Card').locator('.minicard-subtask-progress');
  await expect(badge).toHaveText('2/3');

  const other = db.seedBoard({ ownerId: user2.id, cardTitlesPerList: [['Private child']] });
  try {
    db.updateOne('boards', { _id: other.boardId }, { $set: { permission: 'private' } });
    db.updateOne('cards', { boardId: other.boardId }, { $set: { parentId: alpha._id } });
    await page.reload();
    await expect(badge).toHaveText('2/3');
    db.addBoardMember({ boardId: other.boardId, userId: user.id });
    await page.reload();
    await expect(badge).toHaveText('2/4');
  } finally {
    db.cleanup({ boardIds: [other.boardId] });
  }

  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsSubtasksOnMinicard: false } });
  await page.reload();
  await expect(badge).toHaveCount(0);
});

test('minicard parent titles follow the board’s placement and path settings', async ({ boardPage: page, board }) => {
  const alpha = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const beta = db.findOne('cards', { boardId: board.boardId, title: 'Beta Card' });
  const root = db.uid('card');
  db.insertOne('cards', {
    _id: root, boardId: board.boardId, listId: beta.listId, swimlaneId: beta.swimlaneId,
    title: 'Root <card>', parentId: beta._id, archived: false, sort: 100,
  });
  db.updateOne('cards', { _id: beta._id }, { $set: { parentId: alpha._id } });
  db.updateOne('cards', { _id: alpha._id }, { $set: { parentId: root } });
  const mini = page.locator(`.js-minicard[data-card-id="${beta._id}"]`);
  for (const [mode, selector, title] of [
    ['prefix-with-full-path', '.parent-prefix', 'Root <card> > Alpha Card'],
    ['subtext-with-parent', '.parent-subtext', 'Alpha Card'],
  ]) {
    db.updateOne('boards', { _id: board.boardId }, { $set: { presentParentTask: mode } });
    await page.reload();
    await expect(mini.locator(selector)).toHaveText(title);
  }
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsParentCardOnMinicard: false } });
  await page.reload();
  await expect(mini.locator('.parent-prefix, .parent-subtext')).toHaveCount(0);
});

test('minicards show the list title when the card or board requests it', async ({ boardPage: page, board }) => {
  const alpha = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const mini = page.locator(`.js-minicard[data-card-id="${alpha._id}"]`);
  const badge = mini.locator('.minicard-list-name');
  await expect(badge).toHaveCount(0);
  const boardURL = page.url();
  async function setListPreference(value, card = mini) {
    await card.locator('.js-open-minicard-details-menu').click();
    const control = page.locator('.js-pop-over .js-toggle-show-list-on-minicard');
    await expect(control).toHaveAttribute('aria-checked', String(!value));
    await expect(control).toHaveAttribute('data-card', alpha._id);
    const saved = page.waitForResponse(response => decodeURIComponent(response.url()).endsWith('/_methods//cards/update'));
    await control.click();
    expect((await (await saved).json()).result).toBe(1);
    await expect(control).toHaveCount(0);
    await page.goto(boardURL);
  }

  await setListPreference(true);
  await page.reload();
  await expect(badge).toHaveText('List A');
  db.updateOne('settings', {}, { $set: { 'cardFieldStates.listTitle': false } });
  try {
    await page.reload();
    await expect(badge).toHaveCount(0);
    expect(db.findOne('cards', { _id: alpha._id }).showListOnMinicard).toBe(true);
  } finally {
    db.updateOne('settings', {}, { $unset: { 'cardFieldStates.listTitle': '' } });
  }
  await page.reload();
  await expect(badge).toHaveText('List A');
  await setListPreference(false);
  const beta = db.findOne('cards', { boardId: board.boardId, title: 'Beta Card' });
  db.updateOne('cards', { _id: beta._id }, { $set: { type: 'cardType-linkedCard', linkedId: alpha._id, showListOnMinicard: false } });
  await page.reload();
  const linked = page.locator(`.js-minicard[data-card-id="${beta._id}"]`);
  await setListPreference(true, linked);
  await expect(linked.locator('.minicard-list-name')).toHaveText('List B');
  expect(db.findOne('cards', { _id: alpha._id }).showListOnMinicard).toBe(true);
  expect(db.findOne('cards', { _id: beta._id }).showListOnMinicard).toBe(false);
  await setListPreference(false, linked);
  await expect(linked.locator('.minicard-list-name')).toHaveCount(0);
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsShowListsOnMinicard: true } });
  await page.reload();
  await expect(badge).toHaveText('List A');
});

test('minicard checklist titles and due dates have separate visibility settings', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const checklist = db.uid('checklist');
  db.insertOne('checklists', {
    _id: checklist, boardId: board.boardId, cardId: card._id, title: 'Prepare release',
    dueAt: new Date('2099-03-17T12:00:00.000Z'), showChecklistAtMinicard: true, sort: 0,
  });
  db.insertOne('checklistItems', {
    _id: db.uid('item'), boardId: board.boardId, cardId: card._id, checklistId: checklist,
    title: 'Verify package', isFinished: false, sort: 0,
  });
  const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
  await page.reload();
  await expect(mini.locator('.checklist-title')).toHaveText('Prepare release');
  await expect(mini.locator('.minicard-checklist-due')).toHaveCount(0);
  db.updateOne('boards', { _id: board.boardId }, { $set: {
    allowsChecklistTitleOnMinicard: false, allowsChecklistDueDateOnMinicard: true,
  } });
  await page.reload();
  await expect(mini.locator('.checklist-title')).toHaveCount(0);
  await expect(mini.locator('.minicard-checklist-due')).toContainText('2099');
  await expect(mini.locator('.js-checklist-item')).toHaveText('Verify package');
  db.updateOne('boards', { _id: board.boardId }, { $set: {
    allowsChecklistTitle: false, allowsChecklistCountBadgeOnCard: true,
  } });
  await page.reload();
  await mini.click();
  const details = page.locator('.card-details .js-checklists-section');
  await expect(details.locator('.checklists-title')).toHaveCount(0);
  await expect(details.locator('.checklist-count-on-card')).toHaveText('0/1');
  await expect(details.locator('.checklist-title')).toContainText('Prepare release');
});
