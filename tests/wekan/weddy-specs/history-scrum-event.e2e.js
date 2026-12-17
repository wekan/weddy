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

test('Scrum History displays sprint and release status labels', async ({ page, user, board }) => {
  const boardId = board.boardId;
  await loginWithToken(page, user.id, user.token);
  await openBoard(page, boardId, board.slug);
  const call = (method, ...args) =>
    page.evaluate(({ method, args }) => Meteor.callAsync(method, ...args), { method, args });
  try {
    const sprint = await call('scrum.saveSprint', boardId, null, { name: 'Iteration One', goal: 'Prepare a demo', capacity: 0, capacityUnit: 'points' }, null);
    const release = await call('scrum.saveRelease', boardId, null, { name: 'Version One' }, null);
    await call('scrum.saveRelease', boardId, release._id, { state: 'released', releasedAt: '2026-09-30T13:15:00Z' }, release.revision);
    await page.goto('/b/' + boardId + '/history');
    const summaries = page.locator('.history-content');
    await expect(summaries.filter({ hasText: 'Iteration One — Planned' })).toHaveCount(1);
    await expect(summaries.filter({ hasText: 'Version One — Planned → Released' })).toHaveCount(1);
    await expect(summaries.filter({ hasText: 'Released at: — → 2026-09-30 13:15' })).toHaveCount(1);
    expect((await call('changeHistory.undoLast', boardId)).undone).toBe(true);
    await page.reload();
    await expect(summaries.filter({ hasText: 'Version One — Released → Planned' })).toHaveCount(1);
    const current = db.findOne('scrumReleases', { _id: release._id });
    await call('scrum.saveRelease', boardId, release._id, { name: 'Version Two' }, current.revision);
    await page.reload();
    await expect(summaries.filter({ hasText: 'Version One → Version Two — Planned' })).toHaveCount(1);
    expect((await call('changeHistory.undoLast', boardId)).undone).toBe(true);
    await page.reload();
    await expect(summaries.filter({ hasText: 'Version Two → Version One — Planned' })).toHaveCount(1);
    const restored = db.findOne('scrumReleases', { _id: release._id });
    await call('scrum.saveRelease', boardId, release._id, { notes: 'Ready for review' }, restored.revision);
    await page.reload();
    await expect(summaries.filter({ hasText: 'Notes and outcomes: — → Ready for review' })).toHaveCount(1);
    expect((await call('changeHistory.undoLast', boardId)).undone).toBe(true);
    await page.reload();
    await expect(summaries.filter({ hasText: 'Notes and outcomes: Ready for review → —' })).toHaveCount(1);
    await call('scrum.saveSprint', boardId, sprint._id, { goal: 'Present the demo', plannedStart: '2026-09-30', plannedEnd: '2026-10-02', capacity: 12.5, capacityUnit: 'hours' }, sprint.revision);
    await page.reload();
    await expect(summaries.filter({ hasText: 'Sprint Goal: Prepare a demo → Present the demo' })).toHaveCount(1);
    await expect(summaries.filter({ hasText: 'Start: — → 2026-09-30' })).toHaveCount(1);
    await expect(summaries.filter({ hasText: 'End: — → 2026-10-02' })).toHaveCount(1);
    await expect(summaries.filter({ hasText: 'Capacity: 0 → 12.5' })).toHaveCount(1);
    await expect(summaries.filter({ hasText: 'Estimate unit: points → hours' })).toHaveCount(1);
    expect((await call('changeHistory.undoLast', boardId)).undone).toBe(true);
    await page.reload();
    await expect(summaries.filter({ hasText: 'Sprint Goal: Present the demo → Prepare a demo' })).toHaveCount(1);
    await expect(summaries.filter({ hasText: 'End: 2026-10-02 → —' })).toHaveCount(1);
    await expect(summaries.filter({ hasText: 'Capacity: 12.5 → 0' })).toHaveCount(1);
    await expect(summaries.filter({ hasText: 'Estimate unit: hours → points' })).toHaveCount(1);
  } finally {
    for (const collection of ['scrumReleases', 'scrumSprints']) {
      db.deleteMany(collection, { boardId });
    }
  }
});

test('Scrum History displays the sprint cancellation reason', async ({ page, user, board }) => {
  const boardId = board.boardId;
  await loginWithToken(page, user.id, user.token);
  await openBoard(page, boardId, board.slug);
  const call = (method, ...args) =>
    page.evaluate(({ method, args }) => Meteor.callAsync(method, ...args), { method, args });
  try {
    const sprint = await call('scrum.saveSprint', boardId, null, { name: 'Deferred sprint' }, null);
    await call('scrum.cancelSprint', boardId, sprint._id, sprint.revision, 'Waiting on approval');
    await page.goto('/b/' + boardId + '/history');
    const summaries = page.locator('.history-content');
    await expect(summaries.filter({ hasText: /Cancelled: — → \d{4}-\d{2}-\d{2} \d{2}:\d{2}/ })).toHaveCount(1);
    await expect(summaries.filter({
      hasText: 'Deferred sprint — Planned → Cancelled — Cancellation reason: — → Waiting on approval',
    })).toHaveCount(1);
    expect((await call('changeHistory.undoLast', boardId)).undone).toBe(true);
    await page.reload();
    await expect(summaries.filter({ hasText: /Cancelled: \d{4}-\d{2}-\d{2} \d{2}:\d{2} → —/ })).toHaveCount(1);
    await expect(summaries.filter({
      hasText: 'Deferred sprint — Cancelled → Planned — Cancellation reason: Waiting on approval → —',
    })).toHaveCount(1);
  } finally {
    for (const collection of ['scrumSprints', 'scrumHistoryCompletions']) {
      db.deleteMany(collection, { boardId });
    }
  }
});

test('Scrum History displays event type, schedule and timebox changes', async ({ page, user, board }) => {
  const boardId = board.boardId;
  await loginWithToken(page, user.id, user.token);
  await openBoard(page, boardId, board.slug);
  const call = (method, ...args) =>
    page.evaluate(({ method, args }) => Meteor.callAsync(method, ...args), { method, args });
  try {
    const sprint = await call('scrum.saveSprint', boardId, null, { name: 'History sprint' }, null);
    const next = await call('scrum.saveSprint', boardId, null, { name: 'Next <input>' }, null);
    const event = await call('scrum.saveEvent', boardId, null, {
      sprintId: sprint._id, name: 'Customer demo', kind: 'review', startsAt: '2026-09-30T12:00:00Z', timeboxMinutes: 0,
    }, null);
    const card = db.findOne('cards', { boardId });
    await call('scrum.saveEvent', boardId, event._id, {
      sprintId: next._id, kind: 'planning', timeboxMinutes: 25, startsAt: '2026-09-30T13:15:00Z', followUpCardIds: [card._id],
    }, event.revision);
    await page.goto('/b/' + boardId + '/history');
    const summaries = page.locator('.history-content');
    await expect(summaries.filter({ hasText: 'Customer demo — Sprint Review → Customer demo — Sprint Planning' })).toHaveCount(1);
    const changed = summaries.filter({ hasText: 'Sprint: History sprint → Next <input>' });
    await expect(changed).toHaveCount(1);
    await expect(changed.locator('input')).toHaveCount(0);
    await expect(summaries.filter({ hasText: 'Timebox (minutes): 0 → 25' })).toHaveCount(1);
    await expect(summaries.filter({ hasText: 'Follow-up cards: 0 → 1 — Added: 1 (' + card.title + ')' })).toHaveCount(1);
    await expect(summaries.filter({ hasText: 'Date: 2026-09-30 12:00 → 2026-09-30 13:15' })).toHaveCount(1);
    expect((await call('changeHistory.undoLast', boardId)).undone).toBe(true);
    await page.reload();
    await expect(summaries.filter({ hasText: 'Customer demo — Sprint Planning → Customer demo — Sprint Review' })).toHaveCount(1);
    await expect(summaries.filter({ hasText: 'Sprint: Next <input> → History sprint' })).toHaveCount(1);
    await expect(summaries.filter({ hasText: 'Timebox (minutes): 25 → 0' })).toHaveCount(1);
    await expect(summaries.filter({ hasText: 'Follow-up cards: 1 → 0 — Removed: 1 (' + card.title + ')' })).toHaveCount(1);
    await expect(summaries.filter({ hasText: 'Date: 2026-09-30 13:15 → 2026-09-30 12:00' })).toHaveCount(1);
    const restored = db.findOne('scrumEvents', { _id: event._id });
    const first = await call('scrum.saveEvent', boardId, event._id, { followUpCardIds: [card._id] }, restored.revision);
    const other = db.find('cards', { boardId }).find(candidate => candidate._id !== card._id);
    const replaced = await call('scrum.saveEvent', boardId, event._id, { followUpCardIds: [other._id] }, first.revision);
    await page.reload();
    await expect(summaries.filter({ hasText: 'Follow-up cards: 1 — Added: 1 (' + other.title + ') — Removed: 1 (' + card.title + ')' })).toHaveCount(1);
    const third = db.find('cards', { boardId }).find(candidate => ![card._id, other._id].includes(candidate._id));
    await call('scrum.saveEvent', boardId, event._id, { followUpCardIds: [card._id, third._id] }, replaced.revision);
    await page.reload();
    await expect(summaries.filter({ hasText: 'Follow-up cards: 1 → 2 — Added: 2 (' + card.title + ', ' + third.title + ') — Removed: 1 (' + other.title + ')' })).toHaveCount(1);
    expect((await call('changeHistory.undoLast', boardId)).undone).toBe(true);
    await page.reload();
    await expect(summaries.filter({ hasText: 'Follow-up cards: 2 → 1 — Added: 1 (' + other.title + ') — Removed: 2 (' + card.title + ', ' + third.title + ')' })).toHaveCount(1);
    const creationRow = page.locator('.js-history-row').filter({
      has: summaries.filter({ hasText: /Timebox \(minutes\): 0 — Follow-up cards: 0(?!\s*→)/ }),
    });
    const creationRowId = await creationRow.getAttribute('data-id');
    await creationRow.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('scrumEvents', { _id: event._id })).toMatchObject({
      kind: 'review', timeboxMinutes: 0,
    });
    const restoredEvent = db.findOne('scrumEvents', { _id: event._id });
    expect(restoredEvent.followUpCardIds ?? []).toEqual([]);
    expect(new Date(restoredEvent.startsAt).toISOString()).toBe('2026-09-30T12:00:00.000Z');
    await expect.poll(() => db.find('changeHistory', { boardId, restoredFromId: creationRowId }).length).toBe(1);
  } finally {
    for (const collection of ['scrumEvents', 'scrumSprints', 'scrumHistoryCompletions']) {
      db.deleteMany(collection, { boardId });
    }
  }
});

test('Scrum History displays sprint start and close timestamps', async ({ page, user, board }) => {
  const boardId = board.boardId;
  await loginWithToken(page, user.id, user.token);
  await openBoard(page, boardId, board.slug);
  const call = (method, ...args) =>
    page.evaluate(({ method, args }) => Meteor.callAsync(method, ...args), { method, args });
  try {
    const sprint = await call('scrum.saveSprint', boardId, null, { name: 'Timed sprint', plannedStart: '2026-09-01', plannedEnd: '2026-09-30' }, null);
    const active = await call('scrum.startSprint', boardId, sprint._id, sprint.revision);
    await call('scrum.closeSprint', boardId, sprint._id, active.revision, null);
    await page.goto('/b/' + boardId + '/history');
    const summaries = page.locator('.history-content');
    await expect(summaries.filter({ hasText: /Active: — → \d{4}-\d{2}-\d{2} \d{2}:\d{2}/ })).toHaveCount(1);
    await expect(summaries.filter({ hasText: /Closed: — → \d{4}-\d{2}-\d{2} \d{2}:\d{2}/ })).toHaveCount(1);
    expect((await call('changeHistory.undoLast', boardId)).undone).toBe(true);
    await page.reload();
    await expect(summaries.filter({ hasText: /Closed: \d{4}-\d{2}-\d{2} \d{2}:\d{2} → —/ })).toHaveCount(1);
  } finally {
    for (const collection of ['scrumSprints', 'scrumHistoryCompletions']) {
      db.deleteMany(collection, { boardId });
    }
  }
});

test('Scrum History labels card metadata changes and their undo', async ({ page, user, board }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  await loginWithToken(page, user.id, user.token);
  await openBoard(page, boardId, board.slug);
  const call = (method, ...args) =>
    page.evaluate(({ method, args }) => Meteor.callAsync(method, ...args), { method, args });
  try {
    const sprint = await call('scrum.saveSprint', boardId, null, { name: 'Metadata sprint' }, null);
    const release = await call('scrum.saveRelease', boardId, null, { name: 'Metadata release' }, null);
    const second = await call('scrum.saveRelease', boardId, null, { name: 'Next <input>' }, null);
    const initial = await call('scrum.updateCard', boardId, card._id, {
      issueType: 'Story', acceptanceCriteria: 'Check <input>', backlogRank: 0,
      sprintId: sprint._id, releaseIds: [release._id, second._id],
    }, 0);
    await call('scrum.updateCard', boardId, card._id, {
      issueType: 'Task', acceptanceCriteria: '', backlogRank: 2.5, sprintId: null, releaseIds: [],
    }, initial.scrumRevision);
    await page.goto('/b/' + boardId + '/history');
    const summaries = page.locator('.history-content');
    const edited = summaries.filter({ hasText: 'Work item type: Story → Task' });
    await expect(edited).toHaveCount(1);
    await expect(edited).toContainText('Acceptance criteria: Check <input> → —');
    await expect(edited).toContainText('Backlog rank: 0 → 2.5');
    await expect(edited).toContainText('Sprint: Metadata sprint → —');
    await expect(edited).toContainText('Past sprints: — → Metadata sprint');
    await expect(edited).toContainText('Release: Metadata release, Next <input> → —');
    await expect(edited.locator('input')).toHaveCount(0);
    await expect(edited).not.toContainText('"issueType"');
    expect((await call('changeHistory.undoLast', boardId)).undone).toBe(true);
    await page.reload();
    const undone = summaries.filter({ hasText: 'Work item type: Task → Story' });
    await expect(undone).toContainText('Release: — → Metadata release, Next <input>');
    db.deleteMany('scrumReleases', { _id: second._id });
    await page.reload();
    await expect(undone).toContainText('Release: — → Metadata release, ' + second._id);
    await expect(undone).toContainText('Backlog rank: 2.5 → 0');
    await expect(undone).toContainText('Acceptance criteria: — → Check <input>');
  } finally {
    for (const collection of ['scrumReleases', 'scrumSprints', 'scrumHistoryCompletions']) {
      db.deleteMany(collection, { boardId });
    }
  }
});

test('Scrum History labels list workflow categories and swimlane planning changes', async ({ page, user, board }) => {
  const { boardId, listIds: [list] } = board;
  const lane = db.findOne('swimlanes', { boardId })._id;
  await loginWithToken(page, user.id, user.token);
  await openBoard(page, boardId, board.slug);
  const call = (method, ...args) =>
    page.evaluate(({ method, args }) => Meteor.callAsync(method, ...args), { method, args });
  try {
    const sprint = await call('scrum.saveSprint', boardId, null, { name: 'Planning sprint' }, null);
    const release = await call('scrum.saveRelease', boardId, null, { name: 'Planning release' }, null);
    let revision = 0;
    for (const category of ['backlog', 'todo', 'doing', 'done']) {
      const updated = await call('scrum.updateList', boardId, list, { category }, revision);
      revision = updated.scrumRevision;
    }
    await page.goto('/b/' + boardId + '/history');
    const summaries = page.locator('.history-content');
    for (const change of ['Backlog → To do', 'To do → In progress', 'In progress → Done']) {
      await expect(summaries.filter({ hasText: 'Scrum workflow category: ' + change })).toHaveCount(1);
    }
    expect((await call('changeHistory.undoLast', boardId)).undone).toBe(true);
    await page.reload();
    await expect(summaries.filter({ hasText: 'Scrum workflow category: Done → In progress' })).toHaveCount(1);
    const initial = await call('scrum.updateSwimlane', boardId, lane, {
      purpose: 'Review <input>', sprintId: sprint._id, releaseId: release._id,
    }, 0);
    await call('scrum.updateSwimlane', boardId, lane, {
      purpose: 'Ship', sprintId: null, releaseId: null,
    }, initial.scrumRevision);
    await page.reload();
    const edited = summaries.filter({ hasText: 'Scrum swimlane purpose: Review <input> → Ship' });
    await expect(edited).toContainText('Sprint: Planning sprint → —');
    await expect(edited).toContainText('Release: Planning release → —');
    await expect(edited.locator('input')).toHaveCount(0);
    await expect(edited).not.toContainText('"purpose"');
    expect((await call('changeHistory.undoLast', boardId)).undone).toBe(true);
    await page.reload();
    const undone = summaries.filter({ hasText: 'Scrum swimlane purpose: Ship → Review <input>' });
    await expect(undone).toContainText('Sprint: — → Planning sprint');
    await expect(undone).toContainText('Release: — → Planning release');
  } finally {
    for (const collection of ['scrumReleases', 'scrumSprints', 'scrumHistoryCompletions']) {
      db.deleteMany(collection, { boardId });
    }
  }
});

test('Scrum History shows changed board settings and reverses them on undo', async ({ page, user, user2, board }) => {
  const { boardId } = board;
  const member = db.findOne('boards', { _id: boardId }).members.find(row => row.userId === user.id);
  db.updateOne('boards', { _id: boardId }, { $push: { members: { ...member, userId: user2.id, isAdmin: false } } });
  await loginWithToken(page, user.id, user.token);
  await openBoard(page, boardId, board.slug);
  const call = (method, ...args) =>
    page.evaluate(({ method, args }) => Meteor.callAsync(method, ...args), { method, args });
  const first = await call('scrum.configure', boardId, {
    enabled: true, productGoal: 'Plan <input>', visibility: { cardSprint: true },
    productOwnerId: user.id, scrumMasterId: user2.id, developerIds: [user.id],
    workingDays: [1, 2], standupMinutes: 2, completionPolicy: 'dueComplete',
  }, 0);
  await call('scrum.configure', boardId, {
    productGoal: 'Deliver', visibility: { cardSprint: false },
    productOwnerId: user2.id, scrumMasterId: user.id, developerIds: [user2.id, user.id],
    workingDays: [3, 5], standupMinutes: 4, completionPolicy: 'doneLists',
  }, first.settingsRevision);
  await page.goto('/b/' + boardId + '/history');
  const summaries = page.locator('.history-content');
  const edited = summaries.filter({ hasText: 'Product Goal: Plan <input> → Deliver' });
  await expect(edited).toContainText('Product Owner: ' + user.username + ' → ' + user2.username);
  await expect(edited).toContainText('Scrum Master: ' + user2.username + ' → ' + user.username);
  await expect(edited).toContainText('Developers: ' + user.username + ' → ' + user2.username + ', ' + user.username);
  await expect(edited).toContainText('Working days: Monday, Tuesday → Wednesday, Friday');
  await expect(edited).toContainText('Minutes per person: 2 → 4');
  await expect(edited).toContainText('Visibility / Card / Sprint: Yes → No');
  await expect(edited).toContainText('Completion policy: Card marked complete → Card in a Done-category list');
  await expect(edited).not.toContainText('Enable Scrum planning');
  await expect(edited).not.toContainText('"productGoal"');
  await expect(edited.locator('input')).toHaveCount(0);
  expect((await call('changeHistory.undoLast', boardId)).undone).toBe(true);
  await page.reload();
  const undone = summaries.filter({ hasText: 'Product Goal: Deliver → Plan <input>' });
  await expect(undone).toContainText('Visibility / Card / Sprint: No → Yes');
  await expect(undone).toContainText('Product Owner: ' + user2.username + ' → ' + user.username);
  db.updateOne('boards', { _id: boardId }, { $pull: { members: { userId: user2.id } } });
  await page.reload();
  await expect(undone).toContainText('Product Owner: ' + user2.id + ' → ' + user.username);
  await expect(undone).not.toContainText(user2.username);
  await expect(undone).toContainText('Working days: Wednesday, Friday → Monday, Tuesday');
});

test('Scrum History names board estimate fields and falls back after removal', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const ids = [db.uid('points'), db.uid('hours')];
  const configure = (settings, revision) => page.evaluate(({ boardId, settings, revision }) =>
    Meteor.callAsync('scrum.configure', boardId, settings, revision), { boardId, settings, revision });
  try {
    for (const [i, name] of ['Points <input>', 'Hours'].entries()) {
      db.insertOne('customFields', { _id: ids[i], boardIds: [boardId], name, type: 'number' });
    }
    const first = await configure({ enabled: true, estimateSource: 'customField', estimateCustomFieldId: ids[0] }, 0);
    await configure({ estimateCustomFieldId: ids[1] }, first.settingsRevision);
    await page.goto('/b/' + boardId + '/history');
    const summaries = page.locator('.history-content');
    const edited = summaries.filter({ hasText: 'Custom Fields: Points <input> → Hours' });
    await expect(edited).toHaveCount(1);
    await expect(edited.locator('input')).toHaveCount(0);
    await page.evaluate(id => Meteor.callAsync('changeHistory.undoLast', id), boardId);
    await page.reload();
    await expect(summaries.filter({ hasText: 'Custom Fields: Hours → Points <input>' })).toHaveCount(1);
    db.deleteMany('customFields', { _id: ids[1] });
    await page.reload();
    await expect(summaries.filter({ hasText: 'Custom Fields: ' + ids[1] + ' → Points <input>' })).toHaveCount(1);
  } finally {
    for (const id of ids) db.deleteMany('customFields', { _id: id });
  }
});
