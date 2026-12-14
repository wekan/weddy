'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('#6714 inline lists create individually or retain multiline names', async ({ boardPage: page, board }) => {
  const trigger = page.locator(`#js-list-${board.listIds[0]} .js-add-list-here`);
  await expect(trigger).toHaveAccessibleName('Add List');
  const icon = trigger.locator('.fa-plus-square-o');
  await expect(icon).toBeVisible();
  await expect.poll(() => icon.evaluate(element => getComputedStyle(element, '::before').content)).toBe(JSON.stringify('⊞'));
  await trigger.click();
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
});
