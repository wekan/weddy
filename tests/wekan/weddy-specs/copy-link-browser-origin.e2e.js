'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken, openBoard } = require('../tests/playwright/helpers/auth');
const CardPage = require('../tests/playwright/pages/CardPage');
const BoardPage = require('../tests/playwright/pages/BoardPage');

test('card links use the hostname that opened the board', async ({ page, board, user }) => {
  await loginWithToken(page, user.id, user.token);
  await openBoard(page, board.boardId, board.slug);
  const original = new URL(page.url());
  const alternate = new URL(original);
  alternate.hostname = 'localhost';
  expect(original.origin).not.toBe(alternate.origin);
  const cookies = await page.context().cookies(original.origin);
  await page.context().addCookies(cookies.map(({ domain, path, ...cookie }) => ({
    ...cookie, url: alternate.origin,
  })));
  await page.goto(alternate.href);
  const boardPage = new BoardPage(page);
  const cardPage = new CardPage(page);
  await boardPage.clickCard(board.listIds[0], 'Alpha Card');
  await cardPage.waitForOpen();
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const copied = await cardPage.copyLink();
  expect(new URL(copied).origin).toBe(alternate.origin);
  expect(new URL(copied).pathname).toBe('/b/' + board.boardId + '/' + board.slug + '/' + card._id);
  await page.goto(copied);
  await cardPage.waitForOpen();
});
