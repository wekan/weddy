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
    db.updateOne('settings', { _id: saved._id }, { $set: {
      'commentEditorHints.en': 'Base English hint',
      'commentEditorHints.en-GB': 'Regional English hint',
    } });
    await page.evaluate(() => Meteor.callAsync('setLanguage', 'en-GB'));
    await openBoard(page, board.boardId, board.slug);
    await new BoardPage(page).clickCard(board.listIds[0], 'Alpha Card');
    await expect(hint).toHaveText('Regional English hint');
    db.updateOne('settings', { _id: saved._id }, { $unset: { 'commentEditorHints.en-GB': '' } });
    await openBoard(page, board.boardId, board.slug);
    await new BoardPage(page).clickCard(board.listIds[0], 'Alpha Card');
    await expect(hint).toHaveText('Base English hint');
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
    db.updateOne('settings', { _id: saved._id }, { $set: { commentEditorHints: { default: 'Fallback hint' } } });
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
    for (const [language, hint] of [
      ['unknown-locale', 'Invalid locale'],
      ['fi', 'First line\nSecond line'],
      ['fi', '😀'.repeat(151)],
    ]) {
      const rejected = await page.request.post('/admin/settings/comment-editor-hint', {
        form: { language, hint },
      });
      expect(rejected.status()).toBe(400);
    }
    expect(db.findOne('settings', { _id: saved._id }).commentEditorHints).toEqual({
      default: 'Fallback hint', fi: 'Käytä Markdownia',
    });
    await form.locator('input').fill('');
    await form.locator('button').click();
    await expect.poll(() => db.findOne('settings', { _id: saved._id }).commentEditorHints?.fi).toBeUndefined();
    await expect(form.locator('select')).toHaveValue('fi');
    await expect(form.locator('input')).toHaveValue('');
    expect(db.findOne('settings', { _id: saved._id }).commentEditorHints).toEqual({ default: 'Fallback hint' });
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

test('Admin Appearance edits comment hints with JavaScript disabled', async ({ browser, adminUser, baseURL }) => {
  const saved = db.findOne('settings', {});
  const loginContext = await browser.newContext({ baseURL });
  let context;
  try {
    db.updateOne('settings', { _id: saved._id }, { $set: { commentEditorHints: {
      default: 'Default hint', fi: 'Suomenkielinen ohje',
    } } });
    const login = await loginContext.newPage();
    await loginWithToken(login, adminUser.id, adminUser.token);
    context = await browser.newContext({ baseURL, javaScriptEnabled: false, storageState: await loginContext.storageState() });
    const page = await context.newPage();
    await page.goto('/admin/settings/appearance');
    const picker = page.locator('.comment-hint-language-picker');
    await picker.locator('select').selectOption('fi');
    await picker.locator('button').click();
    const form = page.locator('.js-comment-editor-hint-form');
    await expect(form.locator('input')).toHaveValue('Suomenkielinen ohje');
    await form.locator('input').fill('Päivitetty ohje');
    await form.locator('button').click();
    await expect(form.locator('input')).toHaveValue('Päivitetty ohje');
    expect(db.findOne('settings', { _id: saved._id }).commentEditorHints).toEqual({
      default: 'Default hint', fi: 'Päivitetty ohje',
    });
  } finally {
    db.updateOne('settings', { _id: saved._id }, saved.commentEditorHints
      ? { $set: { commentEditorHints: saved.commentEditorHints } }
      : { $unset: { commentEditorHints: '' } });
    await context?.close();
    await loginContext.close();
  }
});
