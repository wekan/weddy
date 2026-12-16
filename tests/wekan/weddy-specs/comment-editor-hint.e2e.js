'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { openBoard, loginWithToken } = require('../tests/playwright/helpers/auth');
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

test('Admin Appearance can save and clear comment editor hints', async ({ boardPage: member, browser, adminUser }) => {
  const saved = db.findOne('settings', {});
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await loginWithToken(page, adminUser.id, adminUser.token);
    await page.goto('/admin/settings/appearance');
    const form = page.locator('.js-comment-editor-hint-form');
    await form.locator('select').selectOption('fi');
    await form.locator('input').fill('Käytä Markdownia');
    await form.locator('button').click();
    await expect.poll(() => db.findOne('settings', { _id: saved._id }).commentEditorHints?.fi).toBe('Käytä Markdownia');
    await expect(form.locator('select')).toHaveValue('fi');
    await expect(form.locator('input')).toHaveValue('Käytä Markdownia');
    await form.locator('input').fill('');
    await form.locator('button').click();
    await expect.poll(() => db.findOne('settings', { _id: saved._id }).commentEditorHints?.fi).toBeUndefined();
    await expect(form.locator('select')).toHaveValue('fi');
    await expect(form.locator('input')).toHaveValue('');
    const denied = await member.request.post('/admin/settings/comment-editor-hint', {
      form: { language: 'fi', hint: 'unauthorized' },
    });
    expect(denied.status()).toBe(404);
  } finally {
    db.updateOne('settings', { _id: saved._id }, saved.commentEditorHints
      ? { $set: { commentEditorHints: saved.commentEditorHints } }
      : { $unset: { commentEditorHints: '' } });
    await context.close();
  }
});
