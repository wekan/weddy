'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('#6714 swimlanes create in paste order or preserve a multiline name', async ({ boardPage: page, board }) => {
  const original = db.findOne('swimlanes', { boardId: board.boardId });
  const neighbor = db.uid('lane');
  db.insertOne('swimlanes', { ...original, _id: neighbor, sort: original.sort + 10, title: 'Next lane' });
  await page.reload();
  const opener = page.locator('.js-open-add-swimlane-menu').first();
  await opener.click();
  let form = page.locator('.js-pop-over form');
  await expect(form.locator('.multiline-title-choice')).toBeVisible();
  await form.locator('textarea.swimlane-name-input').fill('Lane A\n\nLane B');
  await form.locator('.js-multiline-title-mode[value=separate]').check();
  await form.locator('button[type=submit]').click();
  await expect.poll(() => db.find('swimlanes', { boardId: board.boardId }).filter(l => /^Lane [AB]$/.test(l.title)).sort((a,b) => a.sort-b.sort).map(l => l.title)).toEqual(['Lane A', 'Lane B']);
  const ordered = () => db.find('swimlanes', { boardId: board.boardId })
    .sort((a, b) => a.sort - b.sort).map(lane => lane.title);
  expect(ordered()).toEqual([original.title, 'Lane A', 'Lane B', 'Next lane']);
  await expect(page.locator('.js-pop-over textarea.swimlane-name-input')).toHaveCount(0);
  await opener.click();
  form = page.locator('.js-pop-over form');
  await expect(form.locator('.multiline-title-choice')).toBeVisible();
  await form.locator('textarea.swimlane-name-input').fill('Lane\nwith lines');
  await form.locator('.js-multiline-title-mode[value=one]').check();
  await form.locator('.js-swimlane-placement[value=above]').check();
  await form.locator('button[type=submit]').click();
  await expect.poll(() => db.find('swimlanes', { boardId: board.boardId, title: 'Lane\nwith lines' }).length).toBe(1);
  expect(ordered()[0]).toBe('Lane\nwith lines');
});
