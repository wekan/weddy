'use strict';
// A Scrum History undo that stopped on a conflict blocks the board's Scrum
// edits; the History recovery notice lets a board administrator roll it back
// or keep the board as it is (server/lib/scrumHistoryRecovery.js), and tells an
// ordinary member who can. docs/Features/Board-Header/Board-Views/Scrum/Scrum-History-Recovery.md
const { test, expect } = require('../fixtures');
const db = require('../helpers/db');
const { loginWithToken, openBoard } = require('../helpers/auth');

const call = async (page, method, ...args) => {
  await page.waitForFunction(() => typeof window.Meteor?.callAsync === 'function');
  return page.evaluate(async ({ method, args }) => {
    try { return await Meteor.callAsync(method, ...args); } catch (e) { throw new Error(`${e.error}: ${e.reason || e.message}`); }
  }, { method, args });
};
function dates(value) {
  if (typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)) return new Date(value);
  if (Array.isArray(value)) return value.map(dates);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, dates(v)]));
  return value;
}
function clean(boardId) {
  for (const collection of ['scrumSprints', 'scrumHistoryCompletions', 'scrumHistoryRequests']) db.deleteMany(collection, { boardId });
  db.deleteOne('scrumHistoryPending', { _id: boardId });
  db.deleteMany('recoveryEvents', { boardIds: boardId });
}
// The user's Scrum edit of a card, and an undo of it that stopped: its
// checkpoint, as server/lib/scrumHistory.js saves it, with the failure its
// retries keep meeting. `state` is what happened to the card since.
async function stoppedUndo(page, user, board, state) {
  const card = db.find('cards', { boardId: board.boardId })[0];
  await call(page, 'scrum.updateCard', board.boardId, card._id, { issueType: 'Story' }, 0);
  const row = db.findOne('changeHistory', { boardId: board.boardId, entityType: 'scrum' });
  const revision = db.findOne('cards', { _id: card._id }).scrumRevision;
  if (state === 'applied') db.updateOne('cards', { _id: card._id }, { $set: { scrum: {}, scrumRevision: revision + 1 } });
  if (state === 'conflict') db.updateOne('cards', { _id: card._id }, { $set: { scrum: { issueType: 'Bug' }, scrumRevision: revision + 5 } });
  db.insertOne('scrumHistoryPending', dates({ _id: board.boardId, rowId: row._id, direction: 'undo', userId: user.id,
    operationId: `op-${board.boardId}`, content: row.previousContent, before: row.newContent, revisions: [revision],
    worker: 'gone', lastFailure: { error: 'scrum-conflict', at: new Date().toISOString() } }));
  return { card, revision, row, key: `op-${board.boardId}` };
}

for (const language of ['mg', 'ht', 'la', 'st', 'sw', 'mt', 'en', 'mr', 'ml', 'az', 'az-AZ', 'az-LA', 'uz', 'uz-UZ', 'uz-LA']) {
const strings = require(`../../../imports/i18n/data/${language}.i18n.json`);

test(`a board admin rolls back a stopped Scrum undo from the recovery notice in ${language}`, async ({ page, user, board }) => {
  try {
    await loginWithToken(page, user.id, user.token);
    await call(page, 'setLanguage', language);
    await openBoard(page, board.boardId, board.slug);
    const { card, revision, row } = await stoppedUndo(page, user, board, 'applied');
    expect(await call(page, 'scrum.inspectHistoryCheckpoint', board.boardId)).toMatchObject({
      present: true, stuck: true, canResolve: true, canRollback: true, canDiscard: true,
      applied: 1, total: 1, pending: 0, conflicted: 0,
    });
    // Blocked, as before.
    await expect(call(page, 'scrum.configure', board.boardId, { productGoal: 'Must wait' })).rejects.toThrow(/scrum-history-pending/);
    await page.reload({ waitUntil: 'domcontentloaded' });
    const notice = page.locator('.js-history-checkpoint-notice');
    await expect(notice).toBeVisible();
    await expect(notice.locator('p').first()).toHaveText(strings['scrum-history-checkpoint-stuck']);
    await expect(notice.getByText(strings['scrum-history-checkpoint-hint'], { exact: true })).toBeVisible();
    await expect(notice.locator('.js-history-checkpoint-counts')).toHaveText(strings['scrum-history-checkpoint-counts']
      .replace('__applied__', '1').replace('__total__', '1').replace('__pending__', '0').replace('__conflicted__', '0'));
    await notice.locator('.js-history-checkpoint-rollback').click();
    await expect(notice).toHaveCount(0);
    expect(db.findOne('scrumHistoryPending', { _id: board.boardId })).toBeNull();
    const saved = db.findOne('cards', { _id: card._id });
    expect(saved.scrum).toEqual(row.newContent.records[0].document.scrum);
    expect(saved.scrum.issueType).toBe('Story');
    expect(saved.scrumRevision).toBe(revision);
    const event = db.findOne('recoveryEvents', { type: 'scrum-history-checkpoint-resolved', boardIds: board.boardId });
    expect(event.done).toBe(true);
    expect(event.detail).toContain('rolled back 1 of 1 records');
    // The board's Scrum edits work again, and a repeat is a no-op.
    await call(page, 'scrum.configure', board.boardId, { productGoal: 'Works again' });
    expect((await call(page, 'scrum.resolveHistoryCheckpoint', board.boardId, `op-${board.boardId}`, 'rollback')).changed).toBe(false);
  } finally { clean(board.boardId); }
});

test(`a record changed by someone else leaves only "keep the board as it is" in ${language}`, async ({ page, user, board }) => {
  try {
    await loginWithToken(page, user.id, user.token);
    await call(page, 'setLanguage', language);
    await openBoard(page, board.boardId, board.slug);
    const { card } = await stoppedUndo(page, user, board, 'conflict');
    await page.reload({ waitUntil: 'domcontentloaded' });
    const notice = page.locator('.js-history-checkpoint-notice');
    await expect(notice).toBeVisible();
    await expect(notice.locator('.js-history-checkpoint-rollback')).toHaveCount(0);
    await expect(call(page, 'scrum.resolveHistoryCheckpoint', board.boardId, `op-${board.boardId}`, 'rollback'))
      .rejects.toThrow(/scrum-history-recovery/);
    await expect(notice.locator('.js-history-checkpoint-discard')).toHaveText(strings['scrum-history-checkpoint-discard']);
    // Declining the confirmation changes nothing.
    page.once('dialog', dialog => dialog.dismiss());
    await notice.locator('.js-history-checkpoint-discard').click();
    expect(db.findOne('scrumHistoryPending', { _id: board.boardId })).not.toBeNull();
    page.once('dialog', dialog => dialog.accept());
    await notice.locator('.js-history-checkpoint-discard').click();
    await expect(notice).toHaveCount(0);
    expect(db.findOne('scrumHistoryPending', { _id: board.boardId })).toBeNull();
    expect(db.findOne('cards', { _id: card._id }).scrum).toEqual({ issueType: 'Bug' });
  } finally { clean(board.boardId); }
});

test(`an ordinary member sees the board is blocked but cannot resolve it in ${language}`, async ({ page, user, user2, board }) => {
  try {
    db.addBoardMember({ boardId: board.boardId, userId: user2.id });
    await loginWithToken(page, user.id, user.token);
    await call(page, 'setLanguage', language);
    await openBoard(page, board.boardId, board.slug);
    const { key } = await stoppedUndo(page, user, board, 'applied');
    await loginWithToken(page, user2.id, user2.token);
    await call(page, 'setLanguage', language);
    await openBoard(page, board.boardId, board.slug);
    const notice = page.locator('.js-history-checkpoint-notice');
    await expect(notice).toBeVisible();
    await expect(notice.locator('p.quiet')).toHaveText(strings['scrum-history-checkpoint-ask-admin']);
    await expect(notice.locator('button')).toHaveCount(0);
    for (const action of ['rollback', 'discard']) {
      await expect(call(page, 'scrum.resolveHistoryCheckpoint', board.boardId, key, action)).rejects.toThrow(/not-authorized/);
    }
    const inspected = await call(page, 'scrum.inspectHistoryCheckpoint', board.boardId);
    expect(inspected.canResolve).toBe(false);
    expect(inspected.targets).toBeUndefined();
    expect(db.findOne('scrumHistoryPending', { _id: board.boardId })).not.toBeNull();
  } finally { clean(board.boardId); }
});

}

test('a board admin rolls back a stopped Scrum list metadata undo', async ({ page, user, board }) => {
  try {
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, board.boardId, board.slug);
    const list = db.findOne('lists', { boardId: board.boardId });
    await call(page, 'scrum.updateList', board.boardId, list._id, { category: 'todo' }, 0);
    const row = db.findOne('changeHistory', { boardId: board.boardId, entityType: 'scrum' });
    const updated = db.findOne('lists', { _id: list._id });
    db.updateOne('lists', { _id: list._id }, { $set: { scrum: {}, scrumRevision: updated.scrumRevision + 1, title: 'Edited list title' } });
    db.insertOne('scrumHistoryPending', dates({ _id: board.boardId, rowId: row._id, direction: 'undo', userId: user.id,
      operationId: `list-${board.boardId}`, content: row.previousContent, before: row.newContent, revisions: [updated.scrumRevision],
      worker: 'gone', lastFailure: { error: 'scrum-conflict', at: new Date().toISOString() } }));
    await page.reload({ waitUntil: 'domcontentloaded' });
    const notice = page.locator('.js-history-checkpoint-notice');
    await notice.locator('.js-history-checkpoint-rollback').click();
    await expect(notice).toHaveCount(0);
    expect(db.findOne('lists', { _id: list._id })).toMatchObject({
      title: 'Edited list title', scrum: { category: 'todo' }, scrumRevision: updated.scrumRevision,
    });
    expect(db.findOne('scrumHistoryPending', { _id: board.boardId })).toBeNull();
  } finally { clean(board.boardId); }
});

test('a board admin rolls back a stopped Scrum swimlane metadata undo', async ({ page, user, board }) => {
  try {
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, board.boardId, board.slug);
    const swimlane = db.findOne('swimlanes', { boardId: board.boardId });
    await call(page, 'scrum.updateSwimlane', board.boardId, swimlane._id, { purpose: 'Review work' }, 0);
    const row = db.findOne('changeHistory', { boardId: board.boardId, entityType: 'scrum' });
    const updated = db.findOne('swimlanes', { _id: swimlane._id });
    db.updateOne('swimlanes', { _id: swimlane._id }, { $set: { scrum: {}, scrumRevision: updated.scrumRevision + 1, title: 'Edited swimlane title' } });
    db.insertOne('scrumHistoryPending', dates({ _id: board.boardId, rowId: row._id, direction: 'undo', userId: user.id,
      operationId: `swimlane-${board.boardId}`, content: row.previousContent, before: row.newContent, revisions: [updated.scrumRevision],
      worker: 'gone', lastFailure: { error: 'scrum-conflict', at: new Date().toISOString() } }));
    await page.reload({ waitUntil: 'domcontentloaded' });
    const notice = page.locator('.js-history-checkpoint-notice');
    await notice.locator('.js-history-checkpoint-rollback').click();
    await expect(notice).toHaveCount(0);
    expect(db.findOne('swimlanes', { _id: swimlane._id })).toMatchObject({
      title: 'Edited swimlane title', scrum: { purpose: 'Review work' }, scrumRevision: updated.scrumRevision,
    });
    expect(db.findOne('scrumHistoryPending', { _id: board.boardId })).toBeNull();
  } finally { clean(board.boardId); }
});

for (const [kind, method, collection, initial, edit] of [
  ['release', 'scrum.saveRelease', 'scrumReleases', { name: 'Before edit' }, { name: 'After edit' }],
  ['sprint', 'scrum.saveSprint', 'scrumSprints', { name: 'Before edit' }, { name: 'After edit' }],
  ['event', 'scrum.saveEvent', 'scrumEvents', { kind: 'review', startsAt: '2026-09-30T12:00:00Z' },
    { kind: 'planning', startsAt: '2026-09-30T13:00:12.123Z' }],
]) {
test(`a board admin rolls back a stopped Scrum ${kind} edit`, async ({ page, user, board }) => {
  try {
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, board.boardId, board.slug);
    const values = { ...initial };
    if (kind === 'event') {
      const sprint = await call(page, 'scrum.saveSprint', board.boardId, null, { name: 'Event sprint' }, null);
      values.sprintId = sprint._id;
    }
    const record = await call(page, method, board.boardId, null, values, null);
    const before = db.findOne(collection, { _id: record._id });
    await call(page, method, board.boardId, record._id, edit, record.revision);
    const row = db.findOne('changeHistory', { boardId: board.boardId, entityType: 'scrum', changeType: 'edited' });
    const updated = db.findOne(collection, { _id: record._id });
    db.updateOne(collection, { _id: record._id }, { $set: { ...Object.fromEntries(Object.keys(edit).map(key => [key, dates(before[key])])), revision: updated.revision + 1 } });
    db.insertOne('scrumHistoryPending', dates({ _id: board.boardId, rowId: row._id, direction: 'undo', userId: user.id,
      operationId: `${kind}-${board.boardId}`, content: row.previousContent, before: row.newContent, revisions: [updated.revision],
      worker: 'gone', lastFailure: { error: 'scrum-conflict', at: new Date().toISOString() } }));
    await page.reload({ waitUntil: 'domcontentloaded' });
    const notice = page.locator('.js-history-checkpoint-notice');
    await notice.locator('.js-history-checkpoint-rollback').click();
    await expect(notice).toHaveCount(0);
    const filter = { _id: record._id };
    if (kind === 'event') filter.startsAt = new Date(edit.startsAt);
    expect(db.findOne(collection, filter)).toMatchObject({
      ...Object.fromEntries(Object.keys(edit).map(key => [key, updated[key]])), revision: updated.revision,
    });
    expect(db.findOne('scrumHistoryPending', { _id: board.boardId })).toBeNull();
  } finally {
    db.deleteMany(collection, { boardId: board.boardId });
    clean(board.boardId);
  }
});
}

for (const [kind, method, collection] of [
  ['release', 'scrum.saveRelease', 'scrumReleases'],
  ['sprint', 'scrum.saveSprint', 'scrumSprints'],
  ['event', 'scrum.saveEvent', 'scrumEvents'],
]) {
test(`a board admin recreates the ${kind} deleted by a stopped Scrum undo`, async ({ page, user, board }) => {
  try {
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, board.boardId, board.slug);
    const values = { name: `Deleted ${kind}` };
    if (kind === 'event') {
      const sprint = await call(page, 'scrum.saveSprint', board.boardId, null, { name: 'Event sprint' }, null);
      Object.assign(values, { sprintId: sprint._id, kind: 'review', startsAt: '2026-09-30T12:00:12.123Z' });
    }
    const record = await call(page, method, board.boardId, null, values, null);
    const row = db.findOne('changeHistory', { boardId: board.boardId, entityType: 'scrum', changeType: 'added', entityId: record._id });
    const saved = db.findOne(collection, { _id: record._id });
    db.deleteOne(collection, { _id: record._id });
    db.insertOne('scrumHistoryPending', dates({ _id: board.boardId, rowId: row._id, direction: 'undo', userId: user.id,
      operationId: `delete-${kind}-${board.boardId}`, content: row.previousContent, before: row.newContent, revisions: [saved.revision],
      incarnations: [{ before: saved.incarnation || null, after: null }],
      worker: 'gone', lastFailure: { error: 'scrum-conflict', at: new Date().toISOString() } }));
    await page.reload({ waitUntil: 'domcontentloaded' });
    const notice = page.locator('.js-history-checkpoint-notice');
    await notice.locator('.js-history-checkpoint-rollback').click();
    await expect(notice).toHaveCount(0);
    const filter = { _id: record._id, createdAt: new Date(saved.createdAt) };
    if (kind === 'event') filter.startsAt = new Date(saved.startsAt);
    expect(db.findOne(collection, filter)).toMatchObject({
      name: saved.name, revision: saved.revision, ...(saved.incarnation ? { incarnation: saved.incarnation } : {}),
    });
    expect(db.findOne('scrumHistoryPending', { _id: board.boardId })).toBeNull();
  } finally {
    db.deleteMany(collection, { boardId: board.boardId });
    clean(board.boardId);
  }
});
}

for (const [kind, method, collection] of [
  ['release', 'scrum.saveRelease', 'scrumReleases'],
  ['sprint', 'scrum.saveSprint', 'scrumSprints'],
  ['event', 'scrum.saveEvent', 'scrumEvents'],
]) {
test(`a board admin removes the ${kind} created by a stopped Scrum redo`, async ({ page, user, board }) => {
  try {
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, board.boardId, board.slug);
    const values = { name: `Interrupted ${kind}` };
    if (kind === 'event') {
      const sprint = await call(page, 'scrum.saveSprint', board.boardId, null, { name: 'Event sprint' }, null);
      Object.assign(values, { sprintId: sprint._id, kind: 'review', startsAt: '2026-09-30T12:00:12.123Z' });
    }
    const record = await call(page, method, board.boardId, null, values, null);
    const row = db.findOne('changeHistory', { boardId: board.boardId, entityType: 'scrum', changeType: 'added', entityId: record._id });
    const saved = db.findOne(collection, { _id: record._id });
    db.insertOne('scrumHistoryPending', dates({ _id: board.boardId, rowId: row._id, direction: 'redo', userId: user.id,
      operationId: `create-${kind}-${board.boardId}`, content: row.newContent, before: row.previousContent, revisions: [null],
      incarnations: [{ before: null, after: saved.incarnation || null }],
      worker: 'gone', lastFailure: { error: 'scrum-conflict', at: new Date().toISOString() } }));
    await page.reload({ waitUntil: 'domcontentloaded' });
    const notice = page.locator('.js-history-checkpoint-notice');
    await notice.locator('.js-history-checkpoint-rollback').click();
    await expect(notice).toHaveCount(0);
    expect(db.findOne(collection, { _id: record._id })).toBeNull();
    expect(db.findOne('scrumHistoryPending', { _id: board.boardId })).toBeNull();
  } finally {
    db.deleteMany(collection, { boardId: board.boardId });
    clean(board.boardId);
  }
});
}

test('rollback refuses to remove a release now referenced by a card', async ({ page, user, board }) => {
  try {
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, board.boardId, board.slug);
    const release = await call(page, 'scrum.saveRelease', board.boardId, null, { name: 'Referenced release' }, null);
    const row = db.findOne('changeHistory', { boardId: board.boardId, entityType: 'scrum', changeType: 'added', entityId: release._id });
    const saved = db.findOne('scrumReleases', { _id: release._id });
    const card = db.findOne('cards', { boardId: board.boardId });
    await call(page, 'scrum.updateCard', board.boardId, card._id, { releaseIds: [release._id] }, 0);
    const key = `referenced-release-${board.boardId}`;
    db.insertOne('scrumHistoryPending', dates({ _id: board.boardId, rowId: row._id, direction: 'redo', userId: user.id,
      operationId: key, content: row.newContent, before: row.previousContent, revisions: [null],
      incarnations: [{ before: null, after: saved.incarnation || null }],
      worker: 'gone', lastFailure: { error: 'scrum-conflict', at: new Date().toISOString() } }));
    await page.reload({ waitUntil: 'domcontentloaded' });
    const notice = page.locator('.js-history-checkpoint-notice');
    await expect(notice.locator('.js-history-checkpoint-discard')).toBeVisible();
    await expect(notice.locator('.js-history-checkpoint-rollback')).toHaveCount(0);
    await expect(call(page, 'scrum.resolveHistoryCheckpoint', board.boardId, key, 'rollback'))
      .rejects.toThrow(/scrum-history-recovery/);
    expect(db.findOne('scrumReleases', { _id: release._id })).toEqual(saved);
    expect(db.findOne('cards', { _id: card._id }).scrum.releaseIds).toEqual([release._id]);
    expect(db.findOne('scrumHistoryPending', { _id: board.boardId }).operationId).toBe(key);
  } finally {
    db.deleteMany('scrumReleases', { boardId: board.boardId });
    clean(board.boardId);
  }
});

test('rollback refuses to remove a sprint now referenced by an event', async ({ page, user, board }) => {
  try {
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, board.boardId, board.slug);
    const sprint = await call(page, 'scrum.saveSprint', board.boardId, null, { name: 'Referenced sprint' }, null);
    const row = db.findOne('changeHistory', { boardId: board.boardId, entityType: 'scrum', changeType: 'added', entityId: sprint._id });
    const saved = db.findOne('scrumSprints', { _id: sprint._id });
    const event = await call(page, 'scrum.saveEvent', board.boardId, null, {
      sprintId: sprint._id, kind: 'review', startsAt: '2026-09-30T12:00:00Z',
    }, null);
    const key = `referenced-sprint-${board.boardId}`;
    db.insertOne('scrumHistoryPending', dates({ _id: board.boardId, rowId: row._id, direction: 'redo', userId: user.id,
      operationId: key, content: row.newContent, before: row.previousContent, revisions: [null],
      incarnations: [{ before: null, after: saved.incarnation || null }],
      worker: 'gone', lastFailure: { error: 'scrum-conflict', at: new Date().toISOString() } }));
    await page.reload({ waitUntil: 'domcontentloaded' });
    const notice = page.locator('.js-history-checkpoint-notice');
    await expect(notice.locator('.js-history-checkpoint-discard')).toBeVisible();
    await expect(notice.locator('.js-history-checkpoint-rollback')).toHaveCount(0);
    await expect(call(page, 'scrum.resolveHistoryCheckpoint', board.boardId, key, 'rollback'))
      .rejects.toThrow(/scrum-history-recovery/);
    expect(db.findOne('scrumSprints', { _id: sprint._id })).toEqual(saved);
    expect(db.findOne('scrumEvents', { _id: event._id }).sprintId).toBe(sprint._id);
    expect(db.findOne('scrumHistoryPending', { _id: board.boardId }).operationId).toBe(key);
  } finally {
    db.deleteMany('scrumEvents', { boardId: board.boardId });
    clean(board.boardId);
  }
});

test('a board admin can recover a legacy Scrum checkpoint by its History row ID', async ({ page, user, board }) => {
  try {
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, board.boardId, board.slug);
    const { card, revision, row } = await stoppedUndo(page, user, board, 'applied');
    db.updateOne('scrumHistoryPending', { _id: board.boardId }, { $unset: { operationId: '' } });
    const key = `row:${row._id}`;
    expect(await call(page, 'scrum.inspectHistoryCheckpoint', board.boardId)).toMatchObject({ key, canRollback: true });
    await page.reload({ waitUntil: 'domcontentloaded' });
    const notice = page.locator('.js-history-checkpoint-notice');
    await expect(notice).toHaveAttribute('data-key', key);
    await notice.locator('.js-history-checkpoint-rollback').click();
    await expect(notice).toHaveCount(0);
    expect(db.findOne('cards', { _id: card._id })).toMatchObject({ scrumRevision: revision, scrum: { issueType: 'Story' } });
    expect(db.findOne('scrumHistoryPending', { _id: board.boardId })).toBeNull();
  } finally { clean(board.boardId); }
});

test('WeLite hides recovery actions for a claimed Scrum checkpoint', async ({ page, user, board }) => {
  test.skip(!process.env.WELITE_TEST_RESULTS, 'Exercises the shared SQLite recovery claim');
  try {
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, board.boardId, board.slug);
    const { card, key } = await stoppedUndo(page, user, board, 'applied');
    const cardBefore = db.findOne('cards', { _id: card._id });
    db.updateOne('scrumHistoryPending', { _id: board.boardId }, {
      $set: { resolving: { action: 'rollback', offline: true, at: new Date() } },
    });
    const checkpoint = db.findOne('scrumHistoryPending', { _id: board.boardId });
    await page.reload({ waitUntil: 'domcontentloaded' });
    const notice = page.locator('.js-history-checkpoint-notice');
    await expect(notice).toBeVisible();
    await expect(notice.locator('button')).toHaveCount(0);
    expect(await call(page, 'scrum.inspectHistoryCheckpoint', board.boardId)).toMatchObject({
      present: true, canRollback: false, canDiscard: false,
    });
    for (const action of ['rollback', 'discard']) {
      await expect(call(page, 'scrum.resolveHistoryCheckpoint', board.boardId, key, action))
        .rejects.toThrow(/scrum-history-recovery/);
    }
    expect(db.findOne('cards', { _id: card._id })).toEqual(cardBefore);
    expect(db.findOne('scrumHistoryPending', { _id: board.boardId })).toEqual(checkpoint);
  } finally { clean(board.boardId); }
});

test('checkpoint rollback restores Scrum board settings and preserves a later board title', async ({ page, user, board }) => {
  try {
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, board.boardId, board.slug);
    await call(page, 'scrum.configure', board.boardId, { productGoal: 'Initial goal' });
    await call(page, 'scrum.configure', board.boardId, { productGoal: 'Updated goal' });
    const row = db.find('changeHistory', { boardId: board.boardId, entityType: 'scrum' })
      .find(entry => entry.newContent.records[0].document.scrum.productGoal === 'Updated goal');
    const saved = db.findOne('boards', { _id: board.boardId });
    db.updateOne('boards', { _id: board.boardId }, { $set: {
      scrum: row.previousContent.records[0].document.scrum, scrumRevision: saved.scrumRevision + 1,
      title: 'Later board title',
    } });
    db.insertOne('scrumHistoryPending', dates({ _id: board.boardId, rowId: row._id, direction: 'undo', userId: user.id,
      operationId: `board-${board.boardId}`, content: row.previousContent, before: row.newContent, revisions: [saved.scrumRevision],
      worker: 'gone', lastFailure: { error: 'scrum-conflict', at: new Date().toISOString() } }));
    await page.reload({ waitUntil: 'domcontentloaded' });
    const notice = page.locator('.js-history-checkpoint-notice');
    await notice.locator('.js-history-checkpoint-rollback').click();
    await expect(notice).toHaveCount(0);
    expect(db.findOne('boards', { _id: board.boardId })).toMatchObject({
      title: 'Later board title', scrumRevision: saved.scrumRevision, scrum: { productGoal: 'Updated goal' },
    });
  } finally { clean(board.boardId); }
});

test('WeLite refuses to roll back estimate settings during an active Scrum sprint', async ({ page, user, board }) => {
  test.skip(!process.env.WELITE_TEST_RESULTS, 'Exercises the shared SQLite active sprint guard');
  try {
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, board.boardId, board.slug);
    await call(page, 'scrum.configure', board.boardId, { estimateUnit: 'points' });
    await call(page, 'scrum.configure', board.boardId, { estimateUnit: 'hours' });
    const row = db.find('changeHistory', { boardId: board.boardId, entityType: 'scrum' })
      .find(entry => entry.newContent.records[0].document.scrum?.estimateUnit === 'hours');
    const saved = db.findOne('boards', { _id: board.boardId });
    const sprint = await call(page, 'scrum.saveSprint', board.boardId, null, { name: 'Active sprint', plannedStart: '2026-09-01', plannedEnd: '2026-09-30' }, null);
    db.updateOne('boards', { _id: board.boardId }, { $set: {
      scrum: row.previousContent.records[0].document.scrum, scrumRevision: saved.scrumRevision + 1,
    } });
    await call(page, 'scrum.startSprint', board.boardId, sprint._id, sprint.revision);
    const key = `active-sprint-${board.boardId}`;
    db.insertOne('scrumHistoryPending', dates({ _id: board.boardId, rowId: row._id, direction: 'undo', userId: user.id,
      operationId: key, content: row.previousContent, before: row.newContent, revisions: [saved.scrumRevision],
      worker: 'gone', lastFailure: { error: 'scrum-conflict', at: new Date().toISOString() } }));
    await page.reload({ waitUntil: 'domcontentloaded' });
    const notice = page.locator('.js-history-checkpoint-notice');
    await expect(notice.locator('.js-history-checkpoint-discard')).toBeVisible();
    await expect(notice.locator('.js-history-checkpoint-rollback')).toHaveCount(0);
    await expect(call(page, 'scrum.resolveHistoryCheckpoint', board.boardId, key, 'rollback'))
      .rejects.toThrow(/scrum-history-recovery/);
    expect(db.findOne('boards', { _id: board.boardId })).toMatchObject({
      scrumRevision: saved.scrumRevision + 1, scrum: { estimateUnit: 'points' },
    });
    expect(db.findOne('scrumSprints', { _id: sprint._id })).toMatchObject({ state: 'active' });
    expect(db.findOne('scrumHistoryPending', { _id: board.boardId }).operationId).toBe(key);
  } finally { clean(board.boardId); }
});
