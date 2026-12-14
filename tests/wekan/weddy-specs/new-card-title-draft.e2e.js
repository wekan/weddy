'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const BoardPage = require('../tests/playwright/pages/BoardPage');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken, openBoard } = require('../tests/playwright/helpers/auth');

test('card composers restore drafts and clear only the saved title', async ({ boardPage: page, board }) => {
  const bp = new BoardPage(page);
  const [first, second] = board.listIds;
  const title = list => bp.list(list).locator('form.js-card-composer .js-card-title');
  await bp.openAddCardTop(first);
  await title(first).fill('Unfinished card title');
  await bp.closeComposers(first);
  await bp.openAddCardTop(second);
  await expect(title(second)).toHaveValue('');
  await title(second).fill('Another draft');
  await bp.closeComposers(second);

  await page.reload();
  await bp.openAddCardTop(first);
  await expect(title(first)).toHaveValue('Unfinished card title');
  await bp.list(first).locator('form.js-card-composer button[type="submit"]').click();
  await expect(bp.minicard(first, 'Unfinished card title')).toBeVisible();
  await bp.closeComposers(first);
  await bp.openAddCardTop(first);
  await expect(title(first)).toHaveValue('');
  await bp.openAddCardTop(second);
  await expect(title(second)).toHaveValue('Another draft');
});

test('switching accounts in the same tab keeps draft titles separate', async ({ boardPage: page, board, user, user2 }) => {
  db.addBoardMember({ boardId: board.boardId, userId: user2.id });
  const bp = new BoardPage(page);
  const [list] = board.listIds;
  const title = bp.list(list).locator('form.js-card-composer .js-card-title');
  await bp.openAddCardTop(list);
  await title.fill('First member draft');

  await loginWithToken(page, user2.id, user2.token);
  await openBoard(page, board.boardId, board.slug);
  await bp.openAddCardTop(list);
  await expect(title).toHaveValue('');
  await title.fill('Second member draft');

  await loginWithToken(page, user.id, user.token);
  await openBoard(page, board.boardId, board.slug);
  await bp.openAddCardTop(list);
  await expect(title).toHaveValue('First member draft');
});

test('draft titles restore in a fresh browser context', async ({ boardPage: page, board, user, browser }) => {
  const bp = new BoardPage(page);
  const [list] = board.listIds;
  await bp.openAddCardTop(list);
  const saved = page.waitForResponse(response => response.url().endsWith('/_methods/cardTitleDraft') &&
    response.request().postDataJSON().includes('Draft across browsers'));
  await bp.list(list).locator('form.js-card-composer .js-card-title').fill('Draft across browsers');
  expect((await saved).ok()).toBe(true);
  await bp.closeComposers(list);

  const context = await browser.newContext();
  try {
    const other = await context.newPage();
    await loginWithToken(other, user.id, user.token);
    await openBoard(other, board.boardId, board.slug);
    const otherBoard = new BoardPage(other);
    await otherBoard.openAddCardTop(list);
    await expect(otherBoard.list(list).locator('form.js-card-composer .js-card-title')).toHaveValue('Draft across browsers');
    const cleared = other.waitForResponse(response => response.url().endsWith('/_methods/cardTitleDraft') &&
      response.request().postDataJSON().length === 6);
    await otherBoard.list(list).locator('form.js-card-composer button[type="submit"]').click();
    expect((await cleared).ok()).toBe(true);
    await bp.openAddCardTop(list);
    await expect(bp.list(list).locator('form.js-card-composer .js-card-title')).toHaveValue('');
  } finally {
    await context.close();
  }
});
