'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test.use({ timezoneId: 'America/New_York' });

test('due-date day and week presets use local calendar boundaries', async ({ boardPage: page, board, user }) => {
  // Saturday starts the week here, so Sunday and Monday are in the same week.
  await page.clock.setFixedTime(new Date('2026-03-08T16:00:00Z'));
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.startDayOfWeek': 6 } });
  const seed = db.findOne('cards', { boardId: board.boardId });
  const dates = {
    saturday: '2026-03-07T05:00:00Z',
    sunday: '2026-03-08T05:00:00Z',
    monday: '2026-03-09T04:00:00Z',
    tuesday: '2026-03-10T04:00:00Z',
    nextSaturday: '2026-03-14T04:00:00Z',
    followingSaturday: '2026-03-21T04:00:00Z',
  };
  const ids = {};
  for (const [title, date] of Object.entries(dates)) {
    ids[title] = db.uid('card');
    db.insertOne('cards', { ...seed, _id: ids[title], title, dueAt: new Date(date) });
  }
  await page.reload();
  await page.locator('.js-open-filter-view').click();
  const visible = () => page.locator('.board-canvas .js-minicard').evaluateAll(rows => rows.map(row => row.dataset.cardId).sort());
  for (const [preset, titles] of Object.entries({
    today: ['sunday'],
    tomorrow: ['sunday', 'monday'],
    thisweek: ['saturday', 'sunday', 'monday', 'tuesday'],
    nextweek: ['nextSaturday'],
  })) {
    await page.locator(`input[name="filter-due"][value="${preset}"]`).check();
    await expect.poll(visible).toEqual(titles.map(title => ids[title]).sort());
  }
});
