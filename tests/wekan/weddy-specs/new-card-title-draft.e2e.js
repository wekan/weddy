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
