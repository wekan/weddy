'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithToken, openBoard } = require('../tests/playwright/helpers/auth');
const db = require('../tests/playwright/helpers/db');

for (const name of ['', 'Customer demo', 'Sprint Review']) {
  const summary = name && name !== 'Sprint Review' ? name + ' — Sprint Review' : 'Sprint Review';
  test('Scrum History shows the event type for ' + (name || 'an unnamed event'), async ({ page, user, board }) => {
    const boardId = board.boardId;
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, boardId, board.slug);
    const call = (method, ...args) =>
      page.evaluate(({ method, args }) => Meteor.callAsync(method, ...args), { method, args });
    try {
      const sprint = await call('scrum.saveSprint', boardId, null, { name: 'History sprint' }, null);
      await call('scrum.saveEvent', boardId, null, {
        sprintId: sprint._id, kind: 'review', startsAt: '2026-09-30T12:00:00Z',
        ...(name ? { name } : {}),
      }, null);
      await page.goto('/b/' + boardId + '/history');
      const summaries = page.locator('.history-content');
      expect((await summaries.allTextContents()).map(text => text.trim())).toEqual(
        expect.arrayContaining([expect.stringContaining(summary)]));
      expect((await call('changeHistory.undoLast', boardId)).undone).toBe(true);
      await page.reload();
      expect((await summaries.allTextContents()).map(text => text.trim())).toEqual(
        expect.arrayContaining([expect.stringContaining(summary + ' — Removed')]));
    } finally {
      for (const collection of ['scrumEvents', 'scrumSprints', 'scrumHistoryCompletions']) {
        db.deleteMany(collection, { boardId });
      }
    }
  });
}
