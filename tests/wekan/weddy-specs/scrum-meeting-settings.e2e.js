'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('board Scrum settings save meeting switches and validate standup minutes', async ({ boardPage, board }) => {
  await boardPage.locator('.js-toggle-board-view').first().click();
  await boardPage.locator('.pop-over .js-open-sprints-view').click();
  await boardPage.locator('.scrum-settings > summary').click();
  const form = boardPage.locator('.js-scrum-settings');
  await expect(form.locator('[name=standupTimer]')).toBeChecked();
  await expect(form.locator('[name=retrospectiveBoard]')).toBeChecked();
  await expect(form.locator('[name=standupMinutes]')).toHaveValue('2');
  await form.locator('[name=standupTimer]').uncheck();
  await form.locator('[name=retrospectiveBoard]').uncheck();
  await form.locator('[name=standupMinutes]').fill('7');
  await form.locator('button[type=submit]').click();
  const readBoard = () => db.findOne('boards', { _id: board.boardId });
  await expect.poll(() => readBoard().scrum).toMatchObject({
    standupTimer: false, standupMinutes: 7, retrospectiveBoard: false,
  });
  const availability = await boardPage.request.get(`/b/${board.boardId}/meeting-features`);
  expect(availability.status()).toBe(200);
  expect(await availability.json()).toEqual({ standup: false, retrospective: false });
  const saved = readBoard();
  const rejected = await boardPage.evaluate(async ({ id, revision }) => {
    const results = [];
    for (const standupMinutes of [0, 16, 2.5, '7']) {
      try {
        await Meteor.callAsync('scrum.configure', id, { standupMinutes }, revision);
        results.push(false);
      } catch {
        results.push(true);
      }
    }
    return results;
  }, { id: board.boardId, revision: saved.scrumRevision });
  expect(rejected).toEqual([true, true, true, true]);
  expect(readBoard().scrum).toEqual(saved.scrum);
});
