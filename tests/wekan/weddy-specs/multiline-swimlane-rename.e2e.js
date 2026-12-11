'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('swimlane renaming preserves line breaks in the editor and heading', async ({ boardPage: page, board }) => {
  const lane = db.findOne('swimlanes', { boardId: board.boardId });
  db.updateOne('swimlanes', { _id: lane._id }, { $set: { title: 'First line\nSecond line' } });
  await page.reload();
  const rename = page.locator('.swimlane-rename').first();
  const heading = rename.locator('.swimlane-header-name');
  await expect(heading).toHaveCSS('white-space', 'pre-wrap');
  await heading.click();
  const editor = rename.locator('textarea[name=title]');
  await expect(editor).toHaveValue('First line\nSecond line');
  await editor.fill('Edited\nSwimlane');
  await rename.locator('button[type=submit]').click();
  await expect.poll(() => db.findOne('swimlanes', { _id: lane._id }).title).toBe('Edited\nSwimlane');
  await expect(heading).toHaveText('Edited Swimlane');
  await heading.click();
  await expect(editor).toHaveValue('Edited\nSwimlane');
});
