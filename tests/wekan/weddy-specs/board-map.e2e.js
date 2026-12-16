'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('Map opens from Board View and renders saved card markers', async ({ boardPage: page, board }) => {
  const selector = '.js-open-map-view';
  const open = async () => {
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator('.js-pop-over ' + selector).click();
    await expect(page.locator('.js-map-view')).toBeVisible();
  };
  await open();
  await expect(page.locator('.map-view-empty')).toBeVisible();

  const card = db.findOne('cards', { boardId: board.boardId });
  db.updateOne('boards', { _id: board.boardId }, { $set: { mapImageAttachmentId: 'seeded-map-image' } });
  db.updateOne('cards', { _id: card._id }, { $set: { mapX: 40, mapY: 60 } });
  await page.reload();
  const marker = page.locator('.js-map-marker');
  await expect(marker).toHaveCount(1);
  await expect(marker).toHaveText(card.title);
  expect(await marker.evaluate(el => [el.style.left, el.style.top])).toEqual(['40%', '60%']);
  await expect(marker).toHaveAttribute('href', new RegExp('/' + card._id + '$'));
});

test('read-only members can open saved Map markers', async ({ page, board, user2 }) => {
  const { loginWithToken, openBoard } = require('../tests/playwright/helpers/auth');
  const card = db.findOne('cards', { boardId: board.boardId });
  db.addBoardMember({ boardId: board.boardId, userId: user2.id, isAdmin: false });
  db.updateOne('boards', { _id: board.boardId, 'members.userId': user2.id }, {
    $set: { mapImageAttachmentId: 'seeded-map-image', 'members.$.isReadOnly': true },
  });
  db.updateOne('cards', { _id: card._id }, { $set: { mapX: 0, mapY: 100 } });
  await loginWithToken(page, user2.id, user2.token);
  await openBoard(page, board.boardId, board.slug);
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-map-view').click();
  const marker = page.locator('.js-map-marker');
  await expect(marker).toHaveAttribute('draggable', 'false');
  expect(await marker.evaluate(el => [el.style.left, el.style.top])).toEqual(['0%', '100%']);
  await expect(page.locator('.js-map-upload-button, .js-map-remove-image, .js-map-unplaced')).toHaveCount(0);
  const response = await page.request.post('/b/' + board.boardId + '/cards/' + card._id + '/map-position', {
    form: { x: '10', y: '20' },
  });
  expect(response.status()).toBe(403);
  expect(db.findOne('cards', { _id: card._id })).toMatchObject({ mapX: 0, mapY: 100 });
  await marker.click();
  await expect(page).toHaveURL(new RegExp('/' + card._id + '(?:[?#]|$)'));
  await expect(page.locator('.js-card-details')).toBeVisible();
  await expect(page.locator('.js-map-view')).toBeVisible();
  await page.locator('.js-close-card-details').click();
  await expect(page.locator('.js-card-details')).toHaveCount(0);
  await expect(page.locator('.js-map-view')).toBeVisible();
  await expect(marker).toHaveText(card.title);
});

test('editors can place and reposition a Map marker', async ({ boardPage: page, board }) => {
  const { solidPng } = require('../tests/playwright/helpers/images');
  const png = await solidPng(page, 400, 200, '#dfe9f3');
  await page.route('**/cdn/storage/attachments/seeded-map-image', route =>
    route.fulfill({ contentType: 'image/png', body: png }));
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  db.updateOne('boards', { _id: board.boardId }, { $set: { mapImageAttachmentId: 'seeded-map-image' } });
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.js-pop-over .js-open-map-view').click();
  const image = page.locator('.map-view-image');
  await expect.poll(() => image.evaluate(el => el.naturalWidth)).toBe(400);
  const position = () => db.findOne('cards', { _id: card._id });

  await page.locator('.js-map-unplaced', { hasText: card.title }).click();
  await image.click({ position: { x: 100, y: 100 } });
  await expect.poll(() => position().mapX).toBeCloseTo(25, 0);
  expect(position().mapY).toBeCloseTo(50, 0);
  const marker = page.locator('.js-map-marker[data-card-id="' + card._id + '"]');
  await expect(marker).toHaveAttribute('draggable', 'true');
  await marker.dragTo(image, { targetPosition: { x: 300, y: 50 } });
  await expect.poll(() => position().mapX).toBeCloseTo(75, 0);
  expect(position().mapY).toBeCloseTo(25, 0);
  await expect(marker).toHaveCSS('left', '300px');
});

test('a board admin can upload and remove the Map image', async ({ boardPage: page, board, user2 }) => {
  const { solidPng } = require('../tests/playwright/helpers/images');
  const { loginWithToken, openBoard } = require('../tests/playwright/helpers/auth');
  const png = await solidPng(page, 400, 200, '#dfe9f3');
  const open = async () => {
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator('.js-pop-over .js-open-map-view').click();
  };
  await open();
  const upload = page.locator('.js-map-upload-input');
  const mapImage = () => db.findOne('boards', { _id: board.boardId }).mapImageAttachmentId;
  await upload.setInputFiles({
    name: 'invalid.png', mimeType: 'image/png', buffer: Buffer.from('This is not an image'),
  });
  await expect(page.locator('.js-map-status')).toContainText('Unsupported map image');
  expect(mapImage()).toBeFalsy();

  await upload.setInputFiles({ name: 'plan.png', mimeType: 'image/png', buffer: png });
  const image = page.locator('.map-view-image');
  await expect.poll(() => image.evaluate(el => el.naturalWidth)).toBe(400);
  const saved = () => db.findOne('boards', { _id: board.boardId }).mapImageAttachmentId;
  expect(saved()).toBeTruthy();

  db.addBoardMember({ boardId: board.boardId, userId: user2.id, isAdmin: false });
  const member = await page.context().browser().newPage();
  try {
    await loginWithToken(member, user2.id, user2.token);
    await openBoard(member, board.boardId, board.slug);
    await member.locator('.js-toggle-board-view').first().click();
    await member.locator('.js-pop-over .js-open-map-view').click();
    await expect.poll(() => member.locator('.map-view-image').evaluate(el => el.naturalWidth)).toBe(400);
    await expect(member.locator('.js-map-remove-image, .js-map-upload-input')).toHaveCount(0);
    const path = '/b/' + board.boardId + '/map-image';
    const id = saved();
    expect((await member.request.post(path + '?remove=1')).status()).toBe(403);
    expect((await member.request.post(path, {
      multipart: { file: { name: 'plan.png', mimeType: 'image/png', buffer: png } },
    })).status()).toBe(403);
    expect(saved()).toBe(id);
  } finally {
    await member.close();
  }

  await page.locator('.js-map-remove-image').click();
  await expect(page.locator('.map-view-empty')).toBeVisible();
  expect(saved()).toBeFalsy();
});

test('Map follows the board visibility setting', async ({ boardPage: page, board, user }) => {
  const selector = '.js-pop-over .js-open-map-view';
  const base = '/b/' + board.boardId + '/' + board.slug;
  const settings = `/api/boards/${board.boardId}/boardViewSettings`;
  const auth = { Authorization: `Bearer ${user.token}` };
  const save = async data => {
    const current = await page.request.get(settings, { headers: auth });
    expect(current.status()).toBe(200);
    expect((await current.json()).keys).toContain('board-view-map');
    const response = await page.request.put(settings, {
      headers: { ...auth, 'If-Match': current.headers().etag }, data,
    });
    expect(response.status()).toBe(200);
  };
  await save({ boardViewSettings: { 'board-view-map': { showOnPrivate: false } } });
  await page.goto(base + '?view=map');
  await expect(page.locator('.js-map-view')).toHaveCount(0);
  await page.locator('.js-toggle-board-view').first().click();
  await expect(page.locator(selector)).toHaveCount(0);

  await save({
    boardViewSettings: { 'board-view-map': { showOnPrivate: true } },
    defaultPrivateBoardView: 'board-view-map',
  });
  db.updateOne('users', { _id: user.id }, { $unset: { 'profile.boardView': '', 'profile.boardViews': '' } });
  await page.goto(base);
  await expect(page.locator('.js-map-view')).toBeVisible();
  await page.locator('.js-toggle-board-view').first().click();
  await expect(page.locator(selector)).toBeVisible();
});

test('Map selection is remembered only on the current board', async ({ boardPage: page, board, user }) => {
  const other = db.seedBoard({ ownerId: user.id, title: 'Board with independent view' });
  try {
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator('.js-pop-over .js-open-map-view').click();
    await expect(page.locator('.js-map-view')).toBeVisible();
    await page.goto('/b/' + other.boardId + '/' + other.slug);
    await expect(page.locator('.js-map-view')).toHaveCount(0);
    await page.goto('/b/' + board.boardId + '/' + board.slug);
    await expect(page.locator('.js-map-view')).toBeVisible();
  } finally {
    db.cleanup({ boardIds: [other.boardId] });
  }
});

test('Board settings can make Map public by default and hide it for members', async ({ boardPage: page, board, browser, baseURL, user }) => {
  const boardUrl = `/b/${board.boardId}/${board.slug}`;
  db.updateOne('boards', { _id: board.boardId }, { $set: { permission: 'public' } });
  db.updateOne('users', { _id: user.id }, { $unset: { 'profile.boardViews': '', 'profile.boardView': '' } });
  const openSettings = async () => {
    const menu = page.locator('.board-sidebar .js-open-board-menu');
    if (!(await menu.isVisible())) await page.locator('.js-toggle-page-sidebar').first().click();
    await menu.click();
    await page.locator('.js-pop-over .js-open-board-view-settings').click();
    return page.locator('.js-pop-over .board-view-settings [data-view="board-view-map"]');
  };
  await page.goto(boardUrl);
  const publicDefault = (await openSettings()).locator('.js-board-view-default[data-visibility="public"]');
  await publicDefault.press('Enter');
  await expect.poll(() => db.getBoard(board.boardId).defaultPublicBoardView).toBe('board-view-map');
  await page.reload();
  const privateVisibility = (await openSettings()).locator('.js-board-view-show[data-visibility="private"]');
  await privateVisibility.press('Space');
  await expect.poll(() => db.getBoard(board.boardId).boardViewSettings?.['board-view-map']?.showOnPrivate).toBe(false);
  await page.goto(boardUrl + '?view=map');
  await expect(page.locator('.js-map-view')).toHaveCount(0);
  const visitor = await browser.newPage({ baseURL });
  try {
    await visitor.goto(boardUrl);
    await expect(visitor.locator('.js-map-view')).toBeVisible();
  } finally {
    await visitor.close();
  }
});
