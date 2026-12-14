'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('copying a description code block stays on the card and copies its text', async ({ boardPage: page, board, context }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async value => {
        if (window.rejectCodeCopy) throw new Error('Clipboard unavailable');
        window.copiedCode = value;
      } },
    });
  });
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  db.updateOne('cards', { _id: card._id }, { $set: { description: 'Commands\n\n```\necho hello\n  echo world\n```' } });
  await page.goto(`/b/${board.boardId}/${board.slug}/${card._id}`);
  const viewer = page.locator('.card-details-group-description .viewer');
  const copy = viewer.getByRole('button', { name: 'Copy to clipboard' });
  const pages = context.pages().length;
  const url = page.url();
  const status = page.locator('.js-copy-code-status');
  await copy.click();
  await expect(status).toHaveText('Copied!');
  await expect.poll(() => page.evaluate(() => window.copiedCode)).toBe(await viewer.locator('pre > code').textContent());
  expect((await page.evaluate(() => window.copiedCode)).trimEnd()).toBe('echo hello\n  echo world');
  await page.evaluate(() => { window.rejectCodeCopy = true; });
  await copy.click();
  await expect(status).toHaveText('Error');
  await expect(copy).toBeEnabled();
  expect(context.pages()).toHaveLength(pages);
  expect(page.url()).toBe(url);
  await expect(page.locator('.js-new-description-input')).toHaveCount(0);
});

test('copied code can be pasted through the browser clipboard', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const code = 'echo copy-' + board.boardId;
  db.updateOne('cards', { _id: card._id }, { $set: { description: '\n```\n' + code + '\n```' } });
  await page.goto(`/b/${board.boardId}/${board.slug}/${card._id}`);
  const viewer = page.locator('.card-details-group-description .viewer');
  await viewer.getByRole('button', { name: 'Copy to clipboard' }).click();
  await expect(viewer.locator('.js-copy-code-status')).toHaveText('Copied!');
  await page.evaluate(() => {
    const input = document.createElement('textarea');
    input.id = 'clipboard-probe';
    document.body.prepend(input);
    input.focus();
  });
  const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
  await page.keyboard.press(modifier + '+v');
  await expect(page.locator('#clipboard-probe')).toHaveValue(await viewer.locator('pre > code').textContent());
});

test('plain-source card descriptions preserve fences and omit copy controls', { tag: '@site-wide' }, async ({ boardPage: page, board }) => {
  const settings = db.findOne('settings', {});
  const scope = { _id: settings._id };
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const description = 'Example\n\n```\necho hello\n```';
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } });
  });
  db.updateOne('cards', { _id: card._id }, { $set: { description } });
  try {
    db.updateOne('settings', scope, { $set: { alwaysShowCodeAsText: true } });
    const url = `/b/${board.boardId}/${board.slug}/${card._id}`;
    await page.goto(url);
    const viewer = page.locator('.card-details-group-description .viewer');
    expect(await viewer.locator('pre').textContent()).toBe(description);
    await expect(viewer.locator('.js-copy-code')).toHaveCount(0);

    db.updateOne('settings', scope, { $set: { alwaysShowCodeAsText: false } });
    await page.reload();
    await expect(viewer.locator('pre > code')).toContainText('echo hello');
    await expect(viewer.getByRole('button', { name: 'Copy to clipboard' })).toBeVisible();
  } finally {
    db.updateOne('settings', scope, settings.alwaysShowCodeAsText === undefined
      ? { $unset: { alwaysShowCodeAsText: '' } }
      : { $set: { alwaysShowCodeAsText: settings.alwaysShowCodeAsText } });
  }
});

test('card comments can copy rendered code without opening the editor', async ({ boardPage: page, board, user }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async value => { window.copiedCommentCode = value; } },
    });
  });
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  await page.goto(`/b/${board.boardId}/${board.slug}/${card._id}`);
  const text = 'Example line one\nExample line two\n\n```\necho comment\n```';
  await page.locator('.js-new-comment-input').fill(text);
  await page.locator('.js-add-comment').click();
  const comment = page.locator('.comment').filter({ hasText: 'echo comment' }).first();
  await expect(comment.locator('.viewer p')).toHaveJSProperty('innerText', 'Example line one\nExample line two');
  const copy = comment.getByRole('button', { name: 'Copy to clipboard' });
  await copy.click();
  await expect(comment.getByRole('status')).toHaveText('Copied!');
  await expect.poll(() => page.evaluate(() => window.copiedCommentCode?.trimEnd())).toBe('echo comment');
  await expect(comment.locator('.js-edit-comment[open]')).toHaveCount(0);
});

test('card comment links honor the plain-link setting', { tag: '@site-wide' }, async ({ boardPage: page, board }) => {
  const settings = db.findOne('settings', {});
  const scope = { _id: settings._id };
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  try {
    db.updateOne('settings', scope, { $set: { renderLinksAsPlainText: false } });
    await page.goto(`/b/${board.boardId}/${board.slug}/${card._id}`);
    await page.locator('.js-new-comment-input').fill('Read [the handbook](https://example.com/handbook)');
    await page.locator('.js-add-comment').click();
    const comment = page.locator('.comment .viewer').filter({ hasText: 'the handbook' }).first();
    await expect(comment.getByRole('link', { name: 'the handbook' })).toHaveAttribute('href', 'https://example.com/handbook');
    db.updateOne('settings', scope, { $set: { renderLinksAsPlainText: true } });
    await page.reload();
    await expect(comment).toContainText('the handbook');
    await expect(comment.locator('a')).toHaveCount(0);
  } finally {
    db.updateOne('settings', scope, settings.renderLinksAsPlainText === undefined
      ? { $unset: { renderLinksAsPlainText: '' } }
      : { $set: { renderLinksAsPlainText: settings.renderLinksAsPlainText } });
  }
});
