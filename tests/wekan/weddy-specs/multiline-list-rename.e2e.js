'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('#6714 lists create individually or retain multiline names and allow editing', async ({ boardPage: page, board }) => {
  await page.locator(`#js-list-${board.listIds[0]} .js-add-list-here`).click();
  const form = page.locator('.js-add-list-inline-form');
  await expect(form.locator('.multiline-title-choice')).toBeVisible();
  await form.locator('textarea.list-name-input').fill('Pasted A\nPasted B');
  await form.locator('.js-multiline-title-mode[value=separate]').check();
  await form.locator('button[type=submit]').click();
  await expect.poll(() => db.find('lists', { boardId: board.boardId }).filter(l => /^Pasted [AB]$/.test(l.title)).sort((a,b) => a.sort-b.sort).map(l => l.title)).toEqual(['Pasted A', 'Pasted B']);
  await expect(form.locator('.multiline-title-choice')).toBeVisible();
  await form.locator('textarea.list-name-input').fill('Two\nlines');
  await form.locator('.js-multiline-title-mode[value=one]').check();
  await form.locator('button[type=submit]').click();
  await expect.poll(() => db.find('lists', { boardId: board.boardId, title: 'Two\nlines' }).length).toBe(1);
  const list = db.findOne('lists', { boardId: board.boardId, title: 'Two\nlines' });
  const heading = page.locator(`#js-list-${list._id} .list-header-name`).first();
  await expect(heading).toHaveCSS('white-space', 'pre-wrap');
  await heading.click();
  const editor = page.locator(`#js-list-${list._id} textarea.list-name-input`);
  await expect(editor).toHaveValue('Two\nlines');
  await editor.fill('Changed\nname');
  await editor.locator('xpath=ancestor::form').locator('button[type=submit]').click();
  await expect.poll(() => db.findOne('lists', { _id: list._id }).title).toBe('Changed\nname');
});
