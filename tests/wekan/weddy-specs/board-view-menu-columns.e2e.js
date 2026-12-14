'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

for (const language of ['en', 'ar']) {
  test('Board View uses available space and stays usable in ' + language, async ({ boardPage: page, board, user }) => {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': language } });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.reload();
    await page.locator('.js-toggle-board-view').first().click();
    const popup = page.locator('.js-pop-over[data-popup="boardChangeViewPopup"]');
    const menu = popup.locator('.pop-over-list');
    const entries = menu.locator('.js-board-view-entry');
    await expect(menu).toHaveCSS('column-count', '2');
    await expect(popup).toHaveCSS('direction', language === 'ar' ? 'rtl' : 'ltr');
    const columns = () => entries.evaluateAll(nodes => new Set(nodes.map(node =>
      Math.round(node.getBoundingClientRect().left))).size);
    expect(await columns()).toBe(2);
    const bounds = await popup.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(1280);

    await page.setViewportSize({ width: 375, height: 800 });
    await expect(menu).toHaveCSS('column-count', 'auto');
    expect(await columns()).toBe(1);
    const time = menu.locator('.js-open-time-view');
    const href = await time.getAttribute('href');
    await time.click();
    await expect(page).toHaveURL(url => url.pathname + url.search === href);
    expect(new URL(page.url()).pathname).toContain(board.boardId);
  });
}

test('List Actions switches columns and opens its width editor', async ({ boardPage: page, board }) => {
  const menuButton = page.locator('#js-list-' + board.listIds[0] + ' .js-open-list-menu');
  await page.setViewportSize({ width: 1280, height: 800 });
  await menuButton.click();
  const menu = page.locator('.js-pop-over[data-popup="listActionPopup"] > .pop-over-list');
  await expect(menu).toHaveCSS('column-count', '2');
  const links = menu.locator('a');
  const columns = () => links.evaluateAll(nodes => new Set(nodes.map(node =>
    Math.round(node.getBoundingClientRect().left))).size);
  expect(await columns()).toBe(2);

  await page.setViewportSize({ width: 375, height: 800 });
  await expect(menu).toHaveCSS('column-count', 'auto');
  expect(await columns()).toBe(1);
  await menu.locator('.js-set-list-width').click();
  await expect(menu).toHaveCount(0);
  await expect(page.locator('.js-pop-over #js-list-width-edit')).toBeVisible();
});

test('Swimlane Actions keeps its color form usable at both widths', async ({ boardPage: page, board }) => {
  const button = page.locator('.js-open-swimlane-menu').first();
  await page.setViewportSize({ width: 1280, height: 800 });
  await button.click();
  const menu = page.locator('.js-pop-over[data-popup="swimlaneActionPopup"] > .pop-over-list');
  const form = menu.locator('.js-swimlane-color-form');
  await expect(menu).toHaveCSS('column-count', '2');
  await expect(form.locator('input[type="color"]')).toBeVisible();

  await page.setViewportSize({ width: 375, height: 800 });
  await expect(menu).toHaveCSS('column-count', 'auto');
  await form.locator('input[type="color"]').fill('#123456');
  await form.locator('button[type="submit"]').first().click();
  await expect.poll(() => db.findOne('swimlanes', { _id: board.swimlaneId }).color).toBe('#123456');
});

test('Card Actions switches columns and copies the card address', async ({ boardPage: page, board }) => {
  const CardPage = require('../tests/playwright/pages/CardPage');
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async value => { window.copiedCardAddress = value; } },
    });
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/b/' + board.boardId + '/' + board.slug + '/' + card._id);
  await new CardPage(page).openActionsMenu();
  const menu = page.locator('.js-pop-over[data-popup="cardDetailsActionsPopup"] > .pop-over-list');
  await expect(menu).toHaveCSS('column-count', '2');
  await page.setViewportSize({ width: 375, height: 800 });
  await expect(menu).toHaveCSS('column-count', 'auto');
  await menu.locator('.js-copy-card-link').click();
  await expect.poll(() => page.evaluate(() => window.copiedCardAddress)).toBe(page.url());
  await expect(menu).toHaveCount(0);
});

test('Board Settings switches columns and opens Date Settings', async ({ boardPage: page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const opener = page.locator('.board-sidebar .js-open-board-menu');
  if (!(await opener.isVisible())) await page.locator('.js-toggle-page-sidebar').first().click();
  await opener.click();
  const menu = page.locator('.js-pop-over[data-popup="boardInfoOnMyBoardsPopup"] .pop-over-list').first();
  await expect(menu).toHaveCSS('column-count', '2');
  const columns = () => menu.locator(':scope > li:visible').evaluateAll(nodes =>
    new Set(nodes.map(node => Math.round(node.getBoundingClientRect().left))).size);
  expect(await columns()).toBe(2);

  await page.setViewportSize({ width: 375, height: 800 });
  await expect(menu).toHaveCSS('column-count', 'auto');
  expect(await columns()).toBe(1);
  await menu.locator('.js-open-board-date-settings').click();
  await expect(menu).toHaveCount(0);
  await expect(page.locator('.js-pop-over[data-popup="boardDateSettingsPopup"]')).toBeVisible();
});

test('Member Settings switches columns and opens the profile form', async ({ boardPage: page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.locator('.js-open-header-member-menu').first().click();
  const menu = page.locator('.js-pop-over[data-popup="memberMenuPopup"] .pop-over-list').first();
  const columns = () => menu.locator(':scope > li:visible').evaluateAll(nodes =>
    new Set(nodes.map(node => Math.round(node.getBoundingClientRect().left))).size);
  await expect(menu).toHaveCSS('column-count', '2');
  expect(await columns()).toBe(2);

  await page.setViewportSize({ width: 375, height: 800 });
  await expect(menu).toHaveCSS('column-count', 'auto');
  expect(await columns()).toBe(1);
  await menu.locator('.js-edit-profile').click();
  await expect(menu).toHaveCount(0);
  await expect(page.locator('.js-pop-over .js-edit-profile-form')).toBeVisible();
});

test('a long label picker uses columns and opens a separate create form', async ({ boardPage: page, board }) => {
  const CardPage = require('../tests/playwright/pages/CardPage');
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const labels = Array.from({ length: 12 }, (_, i) => ({
    _id: db.uid('label'), name: 'Column label ' + i, color: 'green',
  }));
  db.updateOne('boards', { _id: board.boardId }, { $set: { labels } });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/b/' + board.boardId + '/' + board.slug + '/' + card._id);
  const cardPage = new CardPage(page);
  await cardPage.openLabelSelector();
  const picker = page.locator('.js-pop-over[data-popup="cardLabelsPopup"]');
  const list = picker.locator('.edit-labels-pop-over');
  const rows = list.locator('.js-card-label-item');
  await expect(rows).toHaveCount(12);
  await expect(list).toHaveCSS('column-count', '2');
  expect(await rows.evaluateAll(nodes => new Set(nodes.map(node =>
    Math.round(node.getBoundingClientRect().left))).size)).toBe(2);

  await page.setViewportSize({ width: 375, height: 800 });
  await expect(list).toHaveCSS('column-count', 'auto');
  await rows.filter({ hasText: 'Column label 11' }).locator('.js-select-label').click();
  await expect.poll(() => db.findOne('cards', { _id: card._id }).labelIds).toContain(labels[11]._id);
  await page.reload();
  await cardPage.openLabelSelector();
  await picker.locator('.js-add-label').click();
  await expect(picker).toHaveCount(0);
  await expect(page.locator('.js-pop-over form.create-label')).toBeVisible();
});

test('card member search stays full width while filtering columns', async ({ boardPage: page, board }) => {
  const CardPage = require('../tests/playwright/pages/CardPage');
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const users = Array.from({ length: 9 }, (_, i) => ({
    _id: db.uid('picker'), username: 'picker' + i + board.boardId, profile: { fullname: 'Picker Person ' + i },
  }));
  try {
    db.insertMany('users', users);
    db.updateOne('boards', { _id: board.boardId }, { $push: {
      members: { $each: users.map(user => ({ userId: user._id, isActive: true })) },
    } });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/b/' + board.boardId + '/' + board.slug + '/' + card._id);
    const cardPage = new CardPage(page);
    const opener = cardPage.root.locator('.js-add-members');
    await opener.press('Enter');
    const popup = page.locator('.js-pop-over[data-popup="cardMembersPopup"]');
    const list = popup.locator('.js-card-member-list');
    const search = popup.locator('.card-members-filter');
    await expect(search).toBeFocused();
    await search.press('Escape');
    await expect(popup).toHaveCount(0);
    await expect(opener).toBeFocused();
    await opener.press('Enter');
    await expect(search).toBeFocused();
    await expect(list).toHaveCSS('column-count', '2');
    const width = (await popup.boundingBox()).width;
    expect((await search.boundingBox()).width).toBeCloseTo((await list.boundingBox()).width, 0);
    await search.fill('pIcKeR pErSoN 0');
    await expect(list.locator('li:visible')).toHaveCount(1);
    expect((await popup.boundingBox()).width).toBe(width);
    await page.setViewportSize({ width: 375, height: 800 });
    await expect(list).toHaveCSS('column-count', 'auto');
    await search.fill('No matching board member');
    await expect(list.locator('li:visible')).toHaveCount(0);
    const status = popup.getByRole('status');
    await expect(status).toHaveText('No results');
    await search.fill('');
    await expect(list.locator('li:visible')).toHaveCount(users.length + 1);
    await expect(status).toBeEmpty();
    await search.fill('Picker Person 0');
    await expect(list.locator('li:visible')).toHaveCount(1);
    await search.press('ArrowDown');
    const match = list.locator('.js-select-member:visible');
    await expect(match).toBeFocused();
    await match.press('Enter');
    await expect.poll(() => db.findOne('cards', { _id: card._id }).members).toContain(users[0]._id);
  } finally {
    db.cleanup({ userIds: users.map(user => user._id) });
  }
});
