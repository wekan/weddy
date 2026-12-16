'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { openBoard } = require('../tests/playwright/helpers/auth');
const BoardPage = require('../tests/playwright/pages/BoardPage');

test('Configured comment hints are plain text and use the viewer language', async ({ boardPage: page, board }) => {
  const saved = db.findOne('settings', {});
  const hint = page.locator('.comment-editor-hint');
  try {
    db.updateOne('settings', { _id: saved._id }, { $unset: { commentEditorHints: '' } });
    await openBoard(page, board.boardId, board.slug);
    await new BoardPage(page).clickCard(board.listIds[0], 'Alpha Card');
    await expect(hint).toHaveCount(0);
    db.updateOne('settings', { _id: saved._id }, { $set: { commentEditorHints: {
      default: '<b>Use **Markdown**</b>', fi: 'Käytä Markdownia',
    } } });
    await openBoard(page, board.boardId, board.slug);
    await new BoardPage(page).clickCard(board.listIds[0], 'Alpha Card');
    await expect(hint).toHaveText('<b>Use **Markdown**</b>');
    await expect(hint.locator('b')).toHaveCount(0);
    await expect(page.locator('.js-new-comment-input')).toHaveAttribute('aria-describedby', 'comment-editor-hint-text');
    await page.evaluate(() => Meteor.callAsync('setLanguage', 'fi'));
    await openBoard(page, board.boardId, board.slug);
    await new BoardPage(page).clickCard(board.listIds[0], 'Alpha Card');
    await expect(hint).toHaveText('Käytä Markdownia');
  } finally {
    await page.evaluate(() => Meteor.callAsync('setLanguage', 'en'));
    db.updateOne('settings', { _id: saved._id }, saved.commentEditorHints
      ? { $set: { commentEditorHints: saved.commentEditorHints } }
      : { $unset: { commentEditorHints: '' } });
  }
});
