'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('Scrum transfer History replays active, closed and cancelled sprints with daily observations', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const startedAt = '2026-11-10T08:00:00.000Z';
  const completedAt = '2026-11-14T16:00:00.000Z';
  const snapshot = { unit: 'points', estimateSource: 'poker', completionPolicy: 'dueComplete',
    totalEstimate: 0, missingEstimates: 0, workingDays: [1, 2, 3, 4, 5], cards: [] };
  const sprint = { _id: 'closed-replay-source', name: 'Closed replay', state: 'closed', startedAt, completedAt,
    startSnapshot: { ...snapshot, at: startedAt }, closeSnapshot: { ...snapshot, at: completedAt } };
  const cancelled = { _id: 'cancelled-replay-source', name: 'Cancelled replay', state: 'cancelled',
    startedAt, cancelledAt: completedAt, cancellationReason: 'Priorities changed',
    startSnapshot: { ...snapshot, at: startedAt } };
  const active = { _id: 'active-replay-source', name: 'Active replay', state: 'active',
    startedAt, startSnapshot: { ...snapshot, at: startedAt } };
  const capturedAt = '2026-11-11T12:00:00.000Z';
  const card = db.findOne('cards', { boardId });
  const observationCard = { cardId: card._id, listId: card.listId, estimate: 3, done: false, archived: false };
  const observation = { sprintId: sprint._id, startedAt, capturedAt, day: '2026-11-11',
    consistency: 'observed', snapshot: { ...snapshot, at: capturedAt, totalEstimate: 3, cards: [observationCard] } };
  try {
    const applied = await page.request.post('/_methods/scrum.importIntoBoard', {
      data: [boardId, { format: 'wekan-scrum-2', settings: {}, sprints: [sprint, cancelled, active],
        releases: [{ _id: 'daily-replay-release', name: 'Recorded release', state: 'planned' }], events: [], cards: [], lists: [], swimlanes: [], dailyObservations: [observation] }, { dryRun: false }],
    });
    expect(applied.status(), await applied.text()).toBe(200);
    const saved = db.findOne('scrumSprints', { boardId, state: 'closed' });
    const savedActive = db.findOne('scrumSprints', { boardId, state: 'active' });
    const savedCancelled = db.findOne('scrumSprints', { boardId, state: 'cancelled' });
    const release = db.findOne('scrumReleases', { boardId });
    const daily = db.findOne('scrumDailySnapshots', { boardId, sprintId: saved._id });
    expect(daily).toBeTruthy();
    for (const [method, key, count] of [['undoLast', 'undone', 0], ['redoLast', 'redone', 1]]) {
      if (method === 'redoLast') {
        db.updateOne('boards', { _id: boardId }, { $set: { 'scrum.estimateUnit': 'hours' } });
        const rejected = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
        expect((await rejected.json()).result?.redone).not.toBe(true);
        expect(db.find('scrumSprints', { boardId })).toEqual([]);
        db.updateOne('boards', { _id: boardId }, { $set: { 'scrum.estimateUnit': 'points' } });
      }
      const response = await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] });
      const body = await response.json();
      expect(response.status(), JSON.stringify(body)).toBe(200);
      expect(body.result).toMatchObject({ [key]: true });
      expect(db.find('scrumSprints', { boardId, _id: saved._id })).toHaveLength(count);
      expect(db.find('scrumSprints', { boardId, _id: savedActive._id })).toHaveLength(count);
      expect(db.find('scrumSprints', { boardId, _id: savedCancelled._id })).toHaveLength(count);
      expect(db.find('scrumReleases', { boardId, _id: release._id })).toHaveLength(count);
      expect(db.find('scrumDailySnapshots', { boardId, _id: daily._id })).toHaveLength(count);
    }
    const exported = await page.request.get('/api/boards/' + boardId + '/export', {
      headers: { Authorization: 'Bearer ' + user.token },
    });
    expect(exported.status(), await exported.text()).toBe(200);
    const { scrumTransfer } = await exported.json();
    expect(scrumTransfer.dailyObservations).toEqual([expect.objectContaining({
      sprintId: saved._id, day: observation.day,
      snapshot: expect.objectContaining({ at: capturedAt, cards: [expect.objectContaining(observationCard)] }),
    })]);
    expect(scrumTransfer.sprints).toEqual(expect.arrayContaining([expect.objectContaining({
      _id: saved._id, state: 'closed',
      startSnapshot: expect.objectContaining({ at: startedAt, cards: [] }),
      closeSnapshot: expect.objectContaining({ at: completedAt, cards: [] }),
    }), expect.objectContaining({
      _id: savedCancelled._id, state: 'cancelled', cancelledAt: completedAt,
      cancellationReason: cancelled.cancellationReason,
      startSnapshot: expect.objectContaining({ at: startedAt, cards: [] }),
    }), expect.objectContaining({
      _id: savedActive._id, state: 'active', startSnapshot: expect.objectContaining({ at: startedAt, cards: [] }),
    })]));
  } finally {
    db.deleteMany('scrumSprints', { boardId });
    db.deleteMany('scrumReleases', { boardId });
    db.deleteMany('scrumSnapshotRows', { boardId });
    db.deleteMany('scrumDailySnapshots', { boardId });
  }
});
