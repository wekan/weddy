'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken } = require('../tests/playwright/helpers/auth');

test('Scrum settings merge Card Settings visibility and reject stale changes', async ({ boardPage: page, board, user2 }) => {
  const id = board.boardId;
  const stored = () => db.findOne('boards', { _id: id });
  const configure = (changes, revision) =>
    page.request.post('/_methods/scrum.configure', { data: [id, changes, revision] });
  const showCardSettings = async () => {
    await page.evaluate(() => {
      Popup.close();
      Popup.open('boardCardSettings').call({ currentData: () => ({}) }, {
        currentTarget: document.body, target: document.body, preventDefault() {}, stopPropagation() {},
      });
    });
    return page.locator('.js-pop-over[data-popup="boardCardSettingsPopup"]');
  };

  const initial = stored().scrumRevision || 0;
  const saved = await configure({
    enabled: true, productGoal: 'Review notes — 日本語', workingDays: [1, 3, 3, 5],
    visibility: { cardSprint: true },
  }, initial);
  expect((await saved.json()).result).toMatchObject({
    settingsRevision: initial + 1,
    settings: { enabled: true, workingDays: [1, 3, 5], visibility: { cardSprint: true } },
  });

  await page.reload();
  const settings = await showCardSettings();
  const card = settings.locator('[data-scrum="cardSprint"] [role="checkbox"]');
  const mini = settings.locator('[data-scrum="minicardSprint"] [role="checkbox"]');
  await expect(card).toHaveAttribute('aria-checked', 'true');
  await expect(mini).toHaveAttribute('aria-checked', 'false');
  await mini.click();
  await expect.poll(() => stored().scrumRevision).toBe(initial + 2);
  expect(stored().scrum).toMatchObject({
    productGoal: 'Review notes — 日本語', visibility: { cardSprint: true, minicardSprint: true },
  });

  const stale = await configure({ visibility: { cardSprint: false } }, initial + 1);
  expect((await stale.json()).error).toBe('scrum-conflict');
  const invalid = await configure({ visibility: { cardSprint: 'yes' } }, initial + 2);
  expect((await invalid.json()).error).toBe('invalid-scrum');
  const active = `active-${id}`;
  db.insertOne('scrumSprints', { _id: active, boardId: id, name: 'In progress', state: 'active' });
  try {
    const locked = await configure({ estimateUnit: 'hours' }, initial + 2);
    expect((await locked.json()).error).toBe('invalid-scrum');
  } finally {
    db.deleteMany('scrumSprints', { _id: active, boardId: id });
  }

  for (const [method, key, visible] of [
    ['undoLast', 'undone', false], ['redoLast', 'redone', true],
  ]) {
    const response = await page.request.post(`/_methods/changeHistory.${method}`, { data: [id] });
    const result = await response.json();
    expect(response.status(), JSON.stringify(result)).toBe(200);
    expect(result.result).toMatchObject({ [key]: true });
    expect(stored().scrum.visibility.minicardSprint === true).toBe(visible);
  }

  const settingsRow = db.find('changeHistory', { boardId: id, group: 'scrum' }).find(row =>
    !row.isCheckpoint && row.newContent?.records?.[0]?.document?.scrum?.visibility?.cardSprint === true &&
    !row.newContent.records[0].document.scrum.visibility.minicardSprint);
  expect(settingsRow?._id).toBeTruthy();
  const restoreSettings = () => page.request.post('/_methods/changeHistory.restore', {
    data: [[settingsRow._id]],
  });
  const pendingSprint = `pending-${id}`;
  db.insertOne('scrumSprints', { _id: pendingSprint, boardId: id, state: 'closed', rolloverPending: true });
  try {
    const pending = await restoreSettings();
    expect(pending.ok()).toBe(false);
    expect(['scrum-conflict', 'history-conflict']).toContain((await pending.json()).error);
    expect(stored().scrum.visibility.minicardSprint).toBe(true);
    expect(stored().scrumRevision).toBe(initial + 4);
  } finally {
    db.deleteMany('scrumSprints', { _id: pendingSprint, boardId: id });
  }
  const restored = await restoreSettings();
  expect(restored.status(), await restored.text()).toBe(200);
  expect((await restored.json()).result).toMatchObject({ restored: 1 });
  expect(stored().scrum.visibility.cardSprint).toBe(true);
  expect(stored().scrum.visibility.minicardSprint).not.toBe(true);
  expect(db.findOne('changeHistory', { boardId: id, restoredFromId: settingsRow._id,
    changeType: 'restored' })).toBeTruthy();

  db.updateOne('boards', { _id: id }, { $push: {
    members: { userId: user2.id, isActive: true, isAdmin: false, isReadOnly: true },
  } });
  await loginWithToken(page, user2.id, user2.token);
  expect((await restoreSettings()).status()).toBeGreaterThanOrEqual(400);
  const denied = await configure({ enabled: false }, initial + 5);
  expect((await denied.json()).error).toBeTruthy();
  expect(stored().scrum.enabled).toBe(true);
  expect(stored().scrumRevision).toBe(initial + 5);
  expect(stored().scrum.visibility.cardSprint).toBe(true);
});

test('Scrum values use board planning names and independent card visibility', async ({ boardPage: page, board }) => {
  const boardId = board.boardId;
  const { _id: cardId } = db.findOne('cards', { boardId });
  const sprint = `sprint-${boardId}`;
  const past = `past-${boardId}`;
  const release = `release-${boardId}`;
  const otherRelease = `other-release-${boardId}`;
  db.insertOne('scrumSprints', { _id: sprint, boardId, name: 'Current sprint', state: 'planned' });
  db.insertOne('scrumSprints', { _id: past, boardId, name: 'Past sprint', state: 'closed' });
  db.insertOne('scrumReleases', { _id: release, boardId, name: 'First release', state: 'planned' });
  db.insertOne('scrumReleases', { _id: otherRelease, boardId, name: 'Second release', state: 'planned' });
  try {
    db.updateOne('cards', { _id: cardId }, { $set: { scrum: {
      sprintId: sprint, pastSprintIds: [past], releaseId: release,
      releaseIds: [release, otherRelease], issueType: 'Story', backlogRank: 0,
      acceptanceCriteria: '<b>レビュー</b>',
    } } });
    db.updateOne('boards', { _id: boardId }, { $set: { 'scrum.visibility': {
      cardSprint: true, cardPastSprints: true, cardRelease: true, cardAcceptanceCriteria: true,
      minicardBacklogRank: true,
    } } });

    await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
    const mini = page.locator('.minicard .scrum-metadata').filter({ hasText: /Backlog rank:\s*0/ });
    await expect(mini).toHaveCount(1);
    await expect(mini).not.toContainText('Current sprint');
    const details = page.locator('.card-details .scrum-metadata');
    await expect(details).toContainText('Current sprint');
    await expect(details).toContainText('Past sprint');
    await expect(details).toContainText('First release, Second release');
    await expect(details).toContainText('<b>レビュー</b>');
    await expect(details).not.toContainText('Backlog rank');
  } finally {
    db.deleteMany('scrumSprints', { boardId });
    db.deleteMany('scrumReleases', { boardId });
  }
});

test('Scrum card editor saves a sprint move and releases at the current revision', async ({ boardPage: page, board }) => {
  const boardId = board.boardId;
  const { _id: cardId } = db.findOne('cards', { boardId });
  const oldSprint = `old-sprint-${boardId}`;
  const sprint = `new-sprint-${boardId}`;
  const release = `editor-release-${boardId}`;
  for (const [_id, name] of [[oldSprint, 'Old sprint'], [sprint, 'New sprint']]) {
    db.insertOne('scrumSprints', { _id, boardId, name, state: 'planned' });
  }
  db.insertOne('scrumReleases', { _id: release, boardId, name: 'Editor release' });
  try {
    db.updateOne('cards', { _id: cardId }, { $set: { scrum: { sprintId: oldSprint }, scrumRevision: 0 } });
    db.updateOne('boards', { _id: boardId }, { $set: { 'scrum.visibility': {
      cardSprint: true, cardPastSprints: true, cardRelease: true, cardBacklogRank: true,
    } } });
    await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
    await page.locator('.card-details .scrum-metadata summary').click();
    const editor = page.locator('form.js-scrum-metadata');
    await editor.locator('[name="sprintId"]').selectOption(sprint);
    await editor.locator('[name="releaseIds"]').selectOption(release);
    await editor.locator('[name="backlogRank"]').fill('2.5');
    await editor.locator('button[type="submit"]').click();
    const stored = () => db.findOne('cards', { _id: cardId });
    await expect.poll(() => stored().scrumRevision).toBe(1);
    expect(stored().scrum).toMatchObject({
      sprintId: sprint, pastSprintIds: [oldSprint], releaseIds: [release], backlogRank: 2.5,
    });
    const stale = await page.request.post('/_methods/scrum.updateCard', {
      data: [boardId, cardId, { backlogRank: 0 }, 0],
    });
    expect((await stale.json()).error).toBe('scrum-conflict');
    expect(stored().scrum.backlogRank).toBe(2.5);
    const change = db.findOne('changeHistory', { boardId, cardId, group: 'scrum' });
    expect(change.previousContent.records[0]).toMatchObject({
      type: 'card', id: cardId, document: { scrum: { sprintId: oldSprint } },
    });
    expect(change.newContent.records[0].document.scrum).toMatchObject({
      sprintId: sprint, releaseIds: [release],
    });
    for (const [method, key, expected] of [
      ['undoLast', 'undone', oldSprint], ['redoLast', 'redone', sprint],
    ]) {
      const replay = await page.request.post(`/_methods/changeHistory.${method}`, { data: [boardId] });
      expect(replay.status()).toBe(200);
      expect((await replay.json()).result).toMatchObject({ [key]: true });
      expect(stored().scrum.sprintId).toBe(expected);
    }
    const edited = await page.request.post('/_methods/scrum.updateCard', {
      data: [boardId, cardId, { backlogRank: 7 }, stored().scrumRevision],
    });
    expect(edited.status()).toBe(200);
    expect(stored().scrum.backlogRank).toBe(7);
    const restore = await page.request.post('/_methods/changeHistory.restore', {
      data: [[change._id]],
    });
    expect(restore.status(), await restore.text()).toBe(200);
    expect((await restore.json()).result).toMatchObject({ restored: 1 });
    expect(stored().scrum).toMatchObject({ sprintId: sprint, backlogRank: 2.5 });
    const restored = db.findOne('changeHistory', { boardId, restoredFromId: change._id, changeType: 'restored' });
    expect(restored.newContent.records[0].document.scrum.backlogRank).toBe(2.5);

    db.deleteMany('scrumSprints', { boardId, _id: sprint });
    const before = stored();
    const restorations = () => db.find('changeHistory', { boardId, restoredFromId: change._id, changeType: 'restored' });
    const count = restorations().length;
    const missing = await page.request.post('/_methods/changeHistory.restore', {
      data: [[change._id]],
    });
    expect(missing.status()).toBeGreaterThanOrEqual(400);
    expect(stored()).toMatchObject({ scrum: before.scrum, scrumRevision: before.scrumRevision });
    expect(restorations()).toHaveLength(count);



  } finally {
    db.deleteMany('scrumSprints', { boardId });
    db.deleteMany('scrumReleases', { boardId });
  }
});

test('Scrum planning records can be created and edited with board-scoped revisions', async ({ boardPage: page, board }) => {
  const boardId = board.boardId;
  const { _id: cardId } = db.findOne('cards', { boardId });
  const call = async (method, id, changes, revision = null) => {
    const response = await page.request.post(`/_methods/scrum.${method}`, {
      data: [boardId, id, changes, revision],
    });
    return response.json();
  };
  const save = async (...args) => {
    const response = await call(...args);
    expect(response.error).toBeUndefined();
    expect(response.result?._id).toBeTruthy();
    return response.result;
  };
  try {
    const sprint = await save('saveSprint', null, {
      name: 'Planned sprint', goal: 'Ship the change', plannedStart: '2026-10-01', plannedEnd: '2026-10-15',
    });
    expect(sprint).toMatchObject({ state: 'planned', revision: 1 });
    expect(new Date(sprint.plannedStart).toISOString()).toBe('2026-10-01T00:00:00.000Z');
    const renamed = await save('saveSprint', sprint._id, { name: 'New sprint name' }, sprint.revision);
    expect(renamed).toMatchObject({ _id: sprint._id, revision: 2, goal: sprint.goal });
    expect((await call('saveSprint', sprint._id, { name: 'Stale' }, 1)).error).toBe('scrum-conflict');
    expect((await call('saveSprint', sprint._id, { plannedEnd: '2026-09-01' }, 2)).error).toBe('invalid-scrum');

    const release = await save('saveRelease', null, { name: 'Release', notes: 'Review' });
    const revised = await save('saveRelease', release._id, { state: 'released' }, release.revision);
    expect(revised).toMatchObject({ _id: release._id, state: 'released', notes: 'Review', revision: 2 });

    const event = await save('saveEvent', null, {
      kind: 'review', name: 'Sprint review', sprintId: sprint._id,
      startsAt: '2026-10-15T12:30:00.123Z', followUpCardIds: [cardId, cardId],
    });
    expect(event.followUpCardIds).toEqual([cardId]);
    expect(new Date(event.startsAt).toISOString()).toBe('2026-10-15T12:30:00.123Z');
    const edited = await save('saveEvent', event._id, { notes: 'Updated agenda' }, event.revision);
    expect(edited).toMatchObject({ _id: event._id, revision: 2, followUpCardIds: [cardId] });
    expect((await call('saveEvent', event._id, { followUpCardIds: ['missing-card'] }, 2)).error)
      .toBe('invalid-scrum');
    expect(db.findOne('scrumEvents', { _id: event._id })).toMatchObject({
      revision: 2, followUpCardIds: [cardId],
    });

    const eventScope = { _id: event._id, boardId };
    for (const [method, key, notes, revision] of [
      ['undoLast', 'undone', undefined, 3],
      ['redoLast', 'redone', edited.notes, 4],
    ]) {
      const response = await page.request.post(`/_methods/changeHistory.${method}`, { data: [boardId] });
      const body = await response.json();
      expect(response.status(), JSON.stringify(body)).toBe(200);
      expect(body.result).toMatchObject({ [key]: true });
      const stored = db.findOne('scrumEvents', eventScope);
      expect(stored.notes).toBe(notes);
      expect(stored.revision).toBe(revision);
    }

    for (const [type, id, before, after] of [
      ['scrum-sprint', sprint._id, { name: sprint.name }, { name: renamed.name }],
      ['scrum-release', release._id, { state: release.state }, { state: revised.state }],
      ['scrum-event', event._id, { followUpCardIds: [cardId] }, { notes: edited.notes }],
    ]) {
      const rows = db.find('changeHistory', { boardId, group: 'scrum', entityId: id, isCheckpoint: false });
      expect(rows).toHaveLength(2);
      const added = rows.find(row => row.changeType === 'added');
      const changed = rows.find(row => row.changeType === 'edited');
      expect(added.previousContent.records).toEqual([{ type, id, document: null }]);
      expect(added.newContent.records).toMatchObject([{ type, id, document: { _id: id, boardId, ...before } }]);
      expect(changed.previousContent).toEqual(added.newContent);
      expect(changed.newContent.records).toMatchObject([{ type, id, document: { _id: id, boardId, ...after } }]);
      for (const field of ['revision', 'updatedAt', 'updatedBy', 'incarnation']) {
        expect(changed.newContent.records[0].document).not.toHaveProperty(field);
      }
      if (type === 'scrum-event') {
        const response = await page.request.post('/_methods/changeHistory.restore', {
          data: [[added._id]],
        });
        const body = await response.json();
        expect(response.status(), JSON.stringify(body)).toBe(200);
        expect(body.result).toMatchObject({ restored: 1 });
        expect(db.findOne('scrumEvents', eventScope).notes).toBeUndefined();
        expect(db.findOne('scrumEvents', eventScope).revision).toBe(5);
        expect(db.findOne('changeHistory', { boardId, restoredFromId: added._id, changeType: 'restored' })).toBeTruthy();
      }
    }

    const disposable = await save('saveEvent', null, {
      kind: 'review', name: 'Temporary review', sprintId: sprint._id,
      startsAt: '2026-10-15T12:30:00.123Z',
    });
    const disposableScope = { _id: disposable._id, boardId };
    const disposableRow = db.findOne('changeHistory', { boardId, group: 'scrum',
      entityId: disposable._id, changeType: 'added', isCheckpoint: false });
    const replay = async (method, data, key) => {
      const response = await page.request.post(`/_methods/changeHistory.${method}`, { data });
      const body = await response.json();
      expect(response.status(), JSON.stringify(body)).toBe(200);
      expect(body.result).toMatchObject(key);
    };
    await replay('undoLast', [boardId], { undone: true });
    expect(db.findOne('scrumEvents', disposableScope)).toBeFalsy();
    await replay('redoLast', [boardId], { redone: true });
    expect(db.findOne('scrumEvents', disposableScope)).toMatchObject({ name: disposable.name, revision: 1 });
    await replay('undoLast', [boardId], { undone: true });
    await replay('restore', [[disposableRow._id]], { restored: 1 });
    expect(db.findOne('scrumEvents', disposableScope)).toMatchObject({ name: disposable.name, revision: 1 });
    const recreated = db.findOne('changeHistory', { boardId, restoredFromId: disposableRow._id, changeType: 'restored' });
    expect(recreated.previousContent.records[0].document).toBeNull();

    const referenced = await save('saveSprint', null, { name: 'Referenced sprint' });
    const cardScope = { _id: cardId, boardId };
    db.updateOne('cards', cardScope, { $set: { 'scrum.sprintId': referenced._id } });
    try {
      const blocked = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
      expect(blocked.ok()).toBe(false);
      expect(['scrum-conflict', 'history-conflict']).toContain((await blocked.json()).error);
      expect(db.findOne('scrumSprints', { _id: referenced._id, boardId })).toBeTruthy();
      expect(db.findOne('cards', cardScope).scrum.sprintId).toBe(referenced._id);
    } finally {
      db.updateOne('cards', cardScope, { $unset: { 'scrum.sprintId': '' } });
    }
  } finally {
    for (const collection of ['scrumSprints', 'scrumReleases', 'scrumEvents']) {
      db.deleteMany(collection, { boardId });
    }
  }
});

test('Starting a sprint freezes the initial cards and estimates', async ({ boardPage: page, board, user }) => {
  const boardId = board.boardId;
  const [first, unknown, archived] = db.find('cards', { boardId });
  const call = async (method, ...args) => {
    const response = await page.request.post(`/_methods/scrum.${method}`, {
      data: [boardId, ...args],
    });
    return response.json();
  };
  try {
    const planned = await call('saveSprint', null, {
      name: 'Starting sprint', plannedStart: '2026-10-01', plannedEnd: '2026-10-15',
    }, null);
    expect(planned.error).toBeUndefined();
    const sprint = planned.result;
    for (const card of [first, unknown, archived]) {
      const assigned = await call('updateCard', card._id, { sprintId: sprint._id }, 0);
      expect(assigned.error).toBeUndefined();
    }
    db.updateOne('cards', { _id: first._id }, { $set: { 'poker.estimation': '3.5', dueComplete: true } });
    db.updateOne('cards', { _id: archived._id }, { $set: { archived: true } });
    const started = await call('startSprint', sprint._id, sprint.revision);
    expect(started.error).toBeUndefined();
    expect(started.result).toMatchObject({
      state: 'active', revision: 2, startSnapshot: { totalEstimate: 3.5, missingEstimates: 1 },
    });
    expect((await call('startSprint', sprint._id, sprint.revision)).error).toBe('scrum-conflict');
    db.updateOne('cards', { _id: first._id }, { $set: { 'poker.estimation': 8, dueComplete: false } });
    for (const [method, key, state] of [
      ['undoLast', 'undone', 'planned'], ['redoLast', 'redone', 'active'],
    ]) {
      const reply = await page.request.post(`/_methods/changeHistory.${method}`, { data: [boardId] });
      const body = await reply.json();
      expect(reply.status(), JSON.stringify(body)).toBe(200);
      expect(body.result).toMatchObject({ [key]: true });
      expect(db.findOne('scrumSprints', { boardId, _id: sprint._id }).state).toBe(state);
    }


    const response = await page.request.get(`/api/boards/${boardId}/export`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status()).toBe(200);
    const { scrumTransfer } = await response.json();
    const { startSnapshot } = scrumTransfer.sprints.find(row => row._id === sprint._id);
    expect(startSnapshot.cards).toHaveLength(2);
    expect(startSnapshot.cards).toEqual(expect.arrayContaining([
      expect.objectContaining({ cardId: first._id, estimate: 3.5, done: true }),
      expect.objectContaining({ cardId: unknown._id, estimate: null, done: false }),
    ]));
  } finally {
    db.deleteMany('scrumSnapshotRows', { boardId });
    db.deleteMany('scrumSprints', { boardId });
  }
});

test('Cancelling a sprint preserves its commitment and requires a reason', async ({ boardPage: page, board, user }) => {
  const boardId = board.boardId;
  const call = async (method, ...args) => {
    const response = await page.request.post(`/_methods/scrum.${method}`, { data: [boardId, ...args] });
    return response.json();
  };
  try {
    const { result: planned } = await call('saveSprint', null, {
      name: 'Cancelled sprint', plannedStart: '2026-10-01', plannedEnd: '2026-10-15',
    }, null);
    const { result: active } = await call('startSprint', planned._id, planned.revision);
    expect(active.state).toBe('active');
    expect((await call('cancelSprint', active._id, active.revision, '  ')).error).toBe('invalid-scrum');
    expect((await call('cancelSprint', active._id, planned.revision, 'Stale')).error).toBe('scrum-conflict');

    const reason = 'Priorities changed — 日本語';
    const { result: cancelled } = await call('cancelSprint', active._id, active.revision, reason);
    expect(cancelled).toMatchObject({
      state: 'cancelled', cancellationReason: reason, revision: active.revision + 1,
      startedAt: active.startedAt, startSnapshot: active.startSnapshot,
    });
    expect(new Date(cancelled.cancelledAt).getTime()).toBeGreaterThanOrEqual(new Date(active.startedAt).getTime());
    expect((await call('cancelSprint', active._id, cancelled.revision, 'Again')).error).toBe('invalid-scrum');

    const entries = db.find('changeHistory', { boardId, group: 'scrum', entityId: active._id, isCheckpoint: false });
    expect(entries).toHaveLength(3);
    const lifecycle = state => entries.find(row => row.changeType === 'edited' &&
      row.newContent.records[0].document.state === state);
    const start = lifecycle('active');
    const cancel = lifecycle('cancelled');
    expect(start.previousContent.records).toMatchObject([
      { type: 'scrum-sprint', id: active._id, document: { state: 'planned' } },
    ]);
    expect(start.newContent.records[0].document.startSnapshot).toBeTruthy();
    expect(cancel.previousContent).toEqual(start.newContent);
    expect(cancel.newContent.records[0].document).toMatchObject({
      state: 'cancelled', cancellationReason: reason,
      startSnapshot: start.newContent.records[0].document.startSnapshot,
    });

    const response = await page.request.get(`/api/boards/${boardId}/export`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status()).toBe(200);
    const { scrumTransfer } = await response.json();
    expect(scrumTransfer.sprints.find(row => row._id === active._id)).toMatchObject({
      state: 'cancelled', cancellationReason: reason, startSnapshot: { cards: [] },
    });

    const replay = async (method, args, result) => {
      const reply = await page.request.post(`/_methods/changeHistory.${method}`, { data: args });
      const body = await reply.json();
      expect(reply.status(), JSON.stringify(body)).toBe(200);
      expect(body.result).toMatchObject(result);
    };
    const stored = () => db.findOne('scrumSprints', { boardId, _id: active._id });
    await replay('undoLast', [boardId], { undone: true });
    expect(stored().state).toBe('active');
    expect(stored().cancellationReason).toBeUndefined();
    await replay('undoLast', [boardId], { undone: true });
    expect(stored().state).toBe('planned');
    expect(stored().startSnapshot).toBeUndefined();
    await replay('redoLast', [boardId], { redone: true });
    expect(stored()).toMatchObject({ state: 'active', startSnapshot: { totalEstimate: 0 } });
    await replay('redoLast', [boardId], { redone: true });
    expect(stored()).toMatchObject({ state: 'cancelled', cancellationReason: reason });
    await replay('undoLast', [boardId], { undone: true });
    expect(stored().state).toBe('active');
    await replay('restore', [[cancel._id]], { restored: 1 });
    expect(stored()).toMatchObject({ state: 'cancelled', cancellationReason: reason });
    expect(db.findOne('changeHistory', { boardId, restoredFromId: cancel._id, changeType: 'restored' })).toBeTruthy();

  } finally {
    db.deleteMany('scrumSnapshotRows', { boardId });
    db.deleteMany('scrumSprints', { boardId });
  }
});

test('Closing a sprint snapshots results and rolls unfinished cards forward once', async ({ boardPage: page, board, user, user2 }) => {
  const boardId = board.boardId;
  const [done, unfinished, archived] = db.find('cards', { boardId });
  const call = async (method, ...args) => {
    const response = await page.request.post(`/_methods/scrum.${method}`, { data: [boardId, ...args] });
    return response.json();
  };
  const create = async name => (await call('saveSprint', null, {
    name, plannedStart: '2026-10-01', plannedEnd: '2026-10-15',
  }, null)).result;
  try {
    const sprint = await create('Original sprint');
    const target = await create('Rollover sprint');
    for (const card of [done, unfinished, archived]) {
      expect((await call('updateCard', card._id, { sprintId: sprint._id }, 0)).error).toBeUndefined();
    }
    db.updateOne('cards', { _id: done._id }, { $set: { 'poker.estimation': 3, dueComplete: true } });
    db.updateOne('cards', { _id: unfinished._id }, { $set: { 'poker.estimation': 5 } });
    const { result: active } = await call('startSprint', sprint._id, sprint.revision);
    expect(active.state).toBe('active');
    db.updateOne('cards', { _id: archived._id }, { $set: { archived: true } });
    expect((await call('closeSprint', sprint._id, active.revision, sprint._id)).error).toBe('invalid-scrum');

    const closed = await call('closeSprint', sprint._id, active.revision, target._id);
    expect(closed.error).toBeUndefined();
    expect(closed.result).toMatchObject({ state: 'closed', revision: active.revision + 1,
      rolloverSprintId: target._id, closeSnapshot: { totalEstimate: 8, missingEstimates: 1 },
    });
    const retry = await call('closeSprint', sprint._id, active.revision, target._id);
    expect(retry.error).toBeUndefined();
    expect(retry.result.revision).toBe(closed.result.revision);
    for (const [card, next] of [[done, null], [unfinished, target._id], [archived, null]]) {
      const stored = db.findOne('cards', { _id: card._id });
      expect(stored.scrumRevision).toBe(2);
      expect(stored.scrum).toMatchObject({ sprintId: next, pastSprintIds: [sprint._id] });
    }

    const closeRows = db.find('changeHistory', { boardId, group: 'scrum', isCheckpoint: false }).filter(row =>
      row.newContent?.records?.some(record => record.type === 'scrum-sprint' &&
        record.id === sprint._id && record.document?.state === 'closed'));
    expect(closeRows).toHaveLength(1);
    const { previousContent, newContent } = closeRows[0];
    expect(previousContent.records).toHaveLength(4);
    expect(newContent.records).toHaveLength(4);
    const document = (content, id) => content.records.find(record => record.id === id)?.document;
    expect(document(previousContent, sprint._id)).toMatchObject({ state: 'active' });
    expect(document(newContent, sprint._id)).toMatchObject({ state: 'closed', rolloverSprintId: target._id });
    for (const [card, next] of [[done, null], [unfinished, target._id], [archived, null]]) {
      expect(document(previousContent, card._id).scrum.sprintId).toBe(sprint._id);
      expect(document(newContent, card._id).scrum).toMatchObject({ sprintId: next, pastSprintIds: [sprint._id] });
    }

    const response = await page.request.get(`/api/boards/${boardId}/export`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status()).toBe(200);
    const { scrumTransfer } = await response.json();
    const { closeSnapshot } = scrumTransfer.sprints.find(row => row._id === sprint._id);
    expect(closeSnapshot.cards).toHaveLength(3);
    expect(closeSnapshot.cards).toEqual(expect.arrayContaining([
      expect.objectContaining({ cardId: done._id, done: true, estimate: 3 }),
      expect.objectContaining({ cardId: unfinished._id, done: false, estimate: 5 }),
      expect.objectContaining({ cardId: archived._id, archived: true }),
    ]));

    const replay = async (method, data, result, state, nextSprint) => {
      const reply = await page.request.post(`/_methods/changeHistory.${method}`, { data });
      const body = await reply.json();
      expect(reply.status(), JSON.stringify(body)).toBe(200);
      expect(body.result).toMatchObject(result);
      expect(db.findOne('scrumSprints', { boardId, _id: sprint._id }).state).toBe(state);
      expect(db.findOne('cards', { boardId, _id: unfinished._id }).scrum.sprintId).toBe(nextSprint);
    };
    const unfinishedScope = { boardId, _id: unfinished._id };
    db.updateOne('cards', unfinishedScope, { $set: { 'scrum.backlogRank': 99 } });
    try {
      const blocked = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
      expect(blocked.ok()).toBe(false);
      expect(['scrum-conflict', 'history-conflict']).toContain((await blocked.json()).error);
      expect(db.findOne('scrumSprints', { boardId, _id: sprint._id }).state).toBe('closed');
      expect(db.findOne('cards', { boardId, _id: done._id }).scrumRevision).toBe(2);
      expect(db.findOne('cards', unfinishedScope).scrum.backlogRank).toBe(99);
    } finally {
      db.updateOne('cards', unfinishedScope, { $unset: { 'scrum.backlogRank': '' } });
    }
    await replay('undoLast', [boardId], { undone: true }, 'active', sprint._id);
    for (const card of [done, unfinished, archived]) {
      const stored = db.findOne('cards', { boardId, _id: card._id });
      expect(stored.scrum.sprintId).toBe(sprint._id);
      expect(stored.scrumRevision).toBe(3);
    }
    await replay('redoLast', [boardId], { redone: true }, 'closed', target._id);
    await replay('undoLast', [boardId], { undone: true }, 'active', sprint._id);
    await replay('restore', [[closeRows[0]._id]], { restored: 1 }, 'closed', target._id);
    const restored = db.findOne('changeHistory', { boardId, restoredFromId: closeRows[0]._id, changeType: 'restored' });
    expect(restored.newContent.records).toHaveLength(4);

    await page.locator('.js-toggle-board-view').first().click();
    await page.locator('.pop-over .js-open-sprint-report-view').click();
    await page.locator('.js-scrum-sprint').selectOption(sprint._id);
    const summary = page.locator('.scrum-chart-row').filter({ has: page.getByText(sprint.name, { exact: true }) });
    const committed = summary.locator('.scrum-chart-label').first();
    await expect(committed).toHaveText('Committed: 3');
    await page.locator('.js-scrum-chart-metric').selectOption('estimate');
    await expect(committed).toHaveText('Committed: 8');
    await expect(page.locator('.scrum-working-days')).toHaveText('11');

    const reportUrl = page.url();
    db.updateOne('boards', { _id: boardId }, { $push: { members: {
      userId: user2.id, isActive: true, isAdmin: false, isReadAssignedOnly: true,
    } } });
    db.updateOne('cards', { boardId, _id: done._id }, { $set: { assignees: [user2.id] } });
    await loginWithToken(page, user2.id, user2.token);
    await page.goto(reportUrl);
    await expect(summary).toContainText('only part of the original snapshot');
    await expect(committed).toHaveText('Committed: 1');
    await page.locator('.js-scrum-chart-metric').selectOption('estimate');
    await expect(committed).toHaveText('Committed: 3');
  } finally {
    for (const collection of ['scrumSnapshotRows', 'scrumRolloverRows', 'scrumSprints']) {
      db.deleteMany(collection, { boardId });
    }
  }
});

test('A sprint close replays every part of its History batch', async ({ boardPage: page, board }) => {
  test.setTimeout(240000);
  const { boardId } = board;
  const { listId, swimlaneId, userId } = db.findOne('cards', { boardId });
  const call = async (method, data, expected) => {
    const reply = await page.request.post('/_methods/' + method, { data, timeout: 60000 });
    const body = await reply.json();
    expect(reply.status(), JSON.stringify(body)).toBe(200);
    expect(body.result).toMatchObject(expected);
    return body.result;
  };
  const sprint = await call('scrum.saveSprint', [boardId, null, {
    name: 'Large sprint', plannedStart: '2026-10-01', plannedEnd: '2026-10-15',
  }, null], { state: 'planned' });
  const ids = Array.from({ length: 1000 }, (_, index) => sprint._id + '-' + index);
  db.insertMany('cards', ids.map((_id, sort) => ({
    _id, boardId, listId, swimlaneId, userId, sort, title: 'Batch card ' + sort,
    archived: false, scrum: { sprintId: sprint._id }, scrumRevision: 1,
  })));
  try {
    const active = await call('scrum.startSprint', [boardId, sprint._id, sprint.revision], { state: 'active' });
    await call('scrum.closeSprint', [boardId, sprint._id, active.revision, null], { state: 'closed' });
    const scope = { boardId, group: 'scrum', isCheckpoint: false };
    const close = db.find('changeHistory', scope).find(row => row.newContent?.records?.some(record =>
      record.id === sprint._id && record.document?.state === 'closed'));
    expect(close?.batchId).toBeTruthy();
    const parts = () => db.find('changeHistory', { ...scope, batchId: close.batchId });
    expect(parts()).toHaveLength(2);
    const cards = () => db.find('cards', { boardId, _id: { $in: ids } });
    await call('changeHistory.undoLast', [boardId], { undone: true });
    expect(parts().every(part => part.undone)).toBe(true);
    expect(cards().filter(card => card.scrum.sprintId === sprint._id)).toHaveLength(ids.length);
    await call('changeHistory.redoLast', [boardId], { redone: true });
    expect(parts().every(part => !part.undone)).toBe(true);
    expect(cards().filter(card => card.scrum.sprintId === null)).toHaveLength(ids.length);
    await call('changeHistory.undoLast', [boardId], { undone: true });
    const cardPart = parts().find(part => part._id !== close._id);
    await call('changeHistory.restore', [[cardPart._id]], { restored: 1 });
    expect(cards().filter(card => card.scrum.sprintId === null)).toHaveLength(cardPart.newContent.records.length);
    expect(db.findOne('scrumSprints', { boardId, _id: sprint._id }).state).toBe('active');
    await call('changeHistory.restore', [[close._id]], { restored: 1 });
    expect(db.findOne('scrumSprints', { boardId, _id: sprint._id }).state).toBe('closed');

  } finally {
    for (const collection of ['scrumSnapshotRows', 'scrumRolloverRows', 'scrumSprints']) {
      db.deleteMany(collection, { boardId });
    }
    db.deleteMany('cards', { boardId, _id: { $in: ids } });
  }
});

test('Sprint scope history replays membership and detects an unrecorded estimate edit', async ({ boardPage: page, board, user2 }) => {
  const { boardId } = board;
  const [first, second] = db.find('cards', { boardId });
  const call = async (method, ...args) => {
    const response = await page.request.post('/_methods/scrum.' + method, { data: [boardId, ...args] });
    const body = await response.json();
    expect(response.status(), JSON.stringify(body)).toBe(200);
    return body.result;
  };
  try {
    db.updateOne('cards', { _id: first._id }, { $set: { 'poker.estimation': 3 } });
    db.updateOne('cards', { _id: second._id }, { $set: { 'poker.estimation': 5 } });
    const sprint = await call('saveSprint', null, {
      name: 'Scope history', plannedStart: '2026-09-01', plannedEnd: '2026-12-30',
    }, null);
    expect(await call('getScopeHistory', sprint._id)).toMatchObject({ points: [], partial: false });
    await call('updateCard', first._id, { sprintId: sprint._id }, 0);
    await call('startSprint', sprint._id, sprint.revision);
    await call('updateCard', second._id, { sprintId: sprint._id }, 0);
    const report = await call('getScopeHistory', sprint._id);
    expect(report).toMatchObject({ consistent: true, truncated: false, partial: false, unit: 'points' });
    expect(report.points).toMatchObject([
      { cause: 'start', scope: 3, cards: 1, remaining: 3, completed: 0 },
      { cause: 'scrum', scope: 8, cards: 2, remaining: 8, completed: 0 },
    ]);
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator('.pop-over .js-open-sprint-report-view').click();
    await page.locator('.js-scrum-sprint').selectOption(sprint._id);
    const chart = page.locator('.scrum-scope-history');
    const chartRows = chart.locator('.scrum-scope-row');
    await expect(chartRows).toHaveCount(2);
    await expect(chartRows.first()).toContainText('Sprint started');
    await expect(chartRows.last()).toContainText('Sprint membership changed');
    await expect(chartRows.last().locator('.scrum-chart-label').first()).toHaveText(/: 8$/);
    await expect(chart.locator('.js-scrum-scope-inconsistent')).toHaveCount(0);
    db.updateOne('cards', { _id: first._id }, { $set: { 'poker.estimation': 30 } });
    await page.reload();
    await expect(chart.locator('.js-scrum-scope-inconsistent')).toBeVisible();
    expect(await call('getScopeHistory', sprint._id)).toMatchObject({ consistent: false, inconsistentAt: ['start'] });
    db.updateOne('boards', { _id: boardId }, { $push: { members: {
      userId: user2.id, isActive: true, isAdmin: false, isReadAssignedOnly: true,
    } } });
    db.updateOne('cards', { _id: second._id }, { $set: { assignees: [user2.id] } });
    await loginWithToken(page, user2.id, user2.token);
    const partial = await call('getScopeHistory', sprint._id);
    expect(partial.partial).toBe(true);
    expect(partial.points).toMatchObject([
      { cause: 'start', scope: 0, cards: 0 },
      { cause: 'scrum', scope: 5, cards: 1 },
    ]);
  } finally {
    db.deleteMany('scrumSnapshotRows', { boardId });
    db.deleteMany('scrumSprints', { boardId });
  }
});

test('Velocity compares matching Scrum snapshots and limits assigned-only totals', async ({ boardPage: page, board, user2 }) => {
  const { boardId } = board;
  const [first, hidden] = db.find('cards', { boardId });
  db.updateOne('boards', { _id: boardId }, { $push: { members: {
    userId: user2.id, isActive: true, isAdmin: false, isReadAssignedOnly: true,
  } } });
  db.updateOne('cards', { boardId, _id: first._id }, { $set: { assignees: [user2.id] } });
  for (const [name, unit, estimate] of [['Earlier points', 'points', 3], ['Later points', 'points', 6], ['Hours sprint', 'hours', 3]]) {
    const snapshot = {
      at: new Date(), unit, estimateSource: 'poker', completionPolicy: 'dueComplete',
      cards: [{ cardId: first._id, estimate, done: true }, { cardId: hidden._id, estimate: 999, done: true }],
      totalEstimate: estimate + 999, missingEstimates: 0,
    };
    db.insertOne('scrumSprints', { _id: name + '-' + boardId, boardId, name,
      state: 'closed', revision: 1, startSnapshot: snapshot, closeSnapshot: snapshot });
  }
  try {
    const boardUrl = page.url();
    await loginWithToken(page, user2.id, user2.token);
    await page.goto(boardUrl);
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator('.pop-over .js-open-velocity-view').click();
    const velocity = page.locator('.scrum-view');
    await expect(velocity.locator('.scrum-chart')).toHaveCount(2);
    await expect(velocity.locator('.scrum-chart-row')).toHaveCount(3);
    await expect(velocity.locator('.scrum-partial-report')).toBeVisible();
    const row = name => velocity.locator('.scrum-chart-row').filter({ hasText: name });
    const committed = name => row(name).locator('.scrum-chart-series').first();
    await expect(committed('Earlier points').locator('.scrum-chart-label')).toHaveText('Committed: 1');
    await velocity.locator('.js-scrum-chart-metric').selectOption('estimate');
    await expect(committed('Earlier points').locator('.scrum-chart-label')).toHaveText('Committed: 3');
    await expect(committed('Earlier points')).toHaveAttribute('data-width-estimate', '50');
    await expect(committed('Hours sprint')).toHaveAttribute('data-width-estimate', '100');
    await expect(velocity).not.toContainText('999');
    const reply = await page.request.post('/_methods/scrum.getBoardData', { data: [boardId] });
    expect(reply.status()).toBe(200);
    const { result } = await reply.json();
    expect(result).toMatchObject({ boardId, partial: true, canAdmin: false });
    expect(result.cards.map(card => card._id)).toEqual([first._id]);
    const earlier = result.sprints.find(sprint => sprint.name === 'Earlier points');
    expect(earlier.report.committed).toEqual({ count: 1, estimate: 3, unknown: 0 });
    expect(earlier.closeSnapshot.totalEstimate).toBe(3);
    expect(earlier.closeSnapshot.cards).toBeUndefined();
    expect(JSON.stringify(result)).not.toContain(hidden._id);
  } finally {
    db.deleteMany('scrumSprints', { boardId });
  }
});

test('Product Backlog sorts, paginates and edits Scrum cards', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const [lead, assigned, archived] = db.find('cards', { boardId });
  const sprint = 'backlog-sprint-' + boardId;
  const release = 'backlog-release-' + boardId;
  const extraIds = Array.from({ length: 101 }, (_, index) => 'backlog-' + boardId + '-' + index);
  db.insertOne('scrumSprints', { _id: sprint, boardId, name: 'Next sprint', state: 'planned' });
  db.insertOne('scrumReleases', { _id: release, boardId, name: 'Next release', state: 'planned' });
  db.updateOne('cards', { _id: lead._id, boardId }, { $set: { 'scrum.backlogRank': 1 } });
  db.updateOne('cards', { _id: assigned._id, boardId }, { $set: { 'scrum.sprintId': sprint } });
  db.updateOne('cards', { _id: archived._id, boardId }, { $set: { archived: true } });
  db.insertMany('cards', extraIds.map((_id, index) => ({
    _id, boardId, listId: lead.listId, swimlaneId: lead.swimlaneId, userId: lead.userId,
    title: 'Backlog card ' + index, sort: index + 10, archived: false,
  })));
  try {
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator('.pop-over .js-open-product-backlog-view').click();
    const backlog = page.locator('.scrum-view');
    const cards = backlog.locator('tr[data-card-id]');
    await expect(cards).toHaveCount(100);
    await expect(cards.first()).toHaveAttribute('data-card-id', lead._id);
    await expect(backlog.locator('tr[data-card-id="' + assigned._id + '"]')).toHaveCount(0);
    await expect(backlog.locator('tr[data-card-id="' + archived._id + '"]')).toHaveCount(0);
    await expect(backlog.locator('.js-scrum-show-more')).toHaveText('Show 2 more');
    await backlog.locator('.js-scrum-show-more').click();
    await expect(cards).toHaveCount(102);
    const form = cards.first().locator('.js-scrum-card');
    await form.locator('[name="sprintId"]').selectOption(sprint);
    await form.locator('[name="releaseIds"]').selectOption([release]);
    await form.locator('[name="backlogRank"]').fill('2');
    await form.locator('[name="issueType"]').fill('Story');
    await form.locator('[name="acceptanceCriteria"]').fill('One verified result');
    await form.getByRole('button', { name: 'Save' }).click();
    await expect.poll(() => db.findOne('cards', { _id: lead._id, boardId }).scrum).toMatchObject({
      sprintId: sprint, backlogRank: 2, releaseIds: [release],
      issueType: 'Story', acceptanceCriteria: 'One verified result',
    });
    await expect(backlog.locator('tr[data-card-id="' + lead._id + '"]')).toHaveCount(0);
  } finally {
    db.deleteMany('scrumSprints', { boardId });
    db.deleteMany('scrumReleases', { boardId });
    db.deleteMany('cards', { boardId, _id: { $in: extraIds } });
  }
});

test('Sprints view cancels a planned sprint with its reason', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const scope = { _id: 'cancel-view-' + boardId, boardId };
  db.insertOne('scrumSprints', { ...scope, name: 'Sprint to cancel', state: 'planned', revision: 1 });
  try {
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator('.pop-over .js-open-sprints-view').click();
    await page.locator('.js-scrum-sprint').selectOption(scope._id);
    await page.locator('.js-scrum-cancel-reason').fill('Release priorities changed');
    page.once('dialog', dialog => dialog.accept());
    await page.locator('.js-scrum-cancel').click();
    await expect.poll(() => db.findOne('scrumSprints', scope)).toMatchObject({
      state: 'cancelled', cancellationReason: 'Release priorities changed', revision: 2,
    });
    await expect(page.locator('.js-scrum-cancel')).toHaveCount(0);
  } finally {
    db.deleteMany('scrumSprints', scope);
  }
});

test('Scrum settings panel saves working days and accountabilities', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.pop-over .js-open-sprints-view').click();
  const panel = page.locator('.scrum-settings');
  await panel.locator('summary').click();
  const form = panel.locator('.js-scrum-settings');
  await form.locator('[name="enabled"]').check();
  await form.locator('[name="productGoal"]').fill('Ship the planned work');
  await form.locator('[name="definitionOfDone"]').fill('Reviewed and verified');
  await form.locator('[name="workingDays"]').selectOption(['1', '7']);
  await form.locator('[name="productOwnerId"]').selectOption(user.id);
  await form.locator('[name="scrumMasterId"]').selectOption(user.id);
  await form.locator('[name="developerIds"]').selectOption([user.id]);
  await form.locator('[name="estimateUnit"]').fill('hours');
  await form.locator('[name="completionPolicy"]').selectOption('doneLists');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect.poll(() => db.findOne('boards', { _id: boardId }).scrum).toMatchObject({
    enabled: true, productGoal: 'Ship the planned work', definitionOfDone: 'Reviewed and verified',
    workingDays: [1, 7], productOwnerId: user.id, scrumMasterId: user.id, developerIds: [user.id],
    estimateUnit: 'hours', completionPolicy: 'doneLists',
  });
  await page.reload();
  await panel.locator('summary').click();
  await expect(form.locator('[name="workingDays"]')).toHaveValues(['1', '7']);
  await expect(form.locator('[name="productOwnerId"]')).toHaveValue(user.id);
  await expect(form.locator('[name="estimateUnit"]')).toHaveValue('hours');
});

test('Scrum container metadata checks revisions and appears in board data', async ({ boardPage: page, board, user2 }) => {
  const { boardId } = board;
  const { listId, swimlaneId } = db.findOne('cards', { boardId });
  const sprintId = 'lane-sprint-' + boardId;
  db.insertOne('scrumSprints', { _id: sprintId, boardId, state: 'planned', name: 'Lane sprint' });
  const call = async (method, ...args) => {
    const reply = await page.request.post('/_methods/scrum.' + method, { data: [boardId, ...args] });
    return reply.json();
  };
  try {
    expect(await call('updateList', listId, { category: 'done' }, 0)).toMatchObject({
      result: { _id: listId, scrum: { category: 'done' }, scrumRevision: 1 },
    });
    expect((await call('updateList', listId, { category: 'doing' }, 0)).error).toBe('scrum-conflict');
    expect(await call('updateSwimlane', swimlaneId, { sprintId, purpose: 'Review work' }, 0)).toMatchObject({
      result: { _id: swimlaneId, scrum: { sprintId, purpose: 'Review work' }, scrumRevision: 1 },
    });
    expect((await call('updateSwimlane', swimlaneId, { sprintId: 'missing' }, 1)).error).toMatch(/invalid-scrum/);
    const { result } = await call('getBoardData');
    expect(result.lists.find(list => list._id === listId)).toMatchObject({
      scrum: { category: 'done' }, scrumRevision: 1,
    });
    expect(result.swimlanes.find(lane => lane._id === swimlaneId)).toMatchObject({
      scrum: { sprintId, purpose: 'Review work' }, scrumRevision: 1,
    });
    for (const [type, id] of [['list', listId], ['swimlane', swimlaneId]]) {
      const row = db.findOne('changeHistory', { boardId, group: 'scrum', entityId: id, isCheckpoint: false });
      expect(row.newContent.records[0]).toMatchObject({ type, id });
    }
    const change = async (method, data, expected) => {
      const response = await page.request.post('/_methods/changeHistory.' + method, { data });
      const body = await response.json();
      expect(response.status(), JSON.stringify(body)).toBe(200);
      expect(body.result).toMatchObject(expected);
    };
    await change('undoLast', [boardId], { undone: true });
    expect(db.findOne('swimlanes', { _id: swimlaneId, boardId }).scrum).toEqual({});
    await change('redoLast', [boardId], { redone: true });
    expect(db.findOne('swimlanes', { _id: swimlaneId, boardId })).toMatchObject({
      scrum: { sprintId, purpose: 'Review work' }, scrumRevision: 3,
    });
    const listHistory = db.findOne('changeHistory', { boardId, group: 'scrum', entityId: listId, isCheckpoint: false });
    expect(await call('updateList', listId, { category: 'doing' }, 1)).toMatchObject({
      result: { scrum: { category: 'doing' }, scrumRevision: 2 },
    });
    await change('restore', [[listHistory._id]], { restored: 1 });
    expect(db.findOne('lists', { _id: listId, boardId })).toMatchObject({
      scrum: { category: 'done' }, scrumRevision: 3,
    });
    db.updateOne('boards', { _id: boardId }, { $push: { members: {
      userId: user2.id, isActive: true, isAdmin: false, isReadOnly: true,
    } } });
    await loginWithToken(page, user2.id, user2.token);
    expect((await call('updateList', listId, { category: 'doing' }, 1)).error).toBe('not-authorized');
  } finally {
    db.deleteMany('scrumSprints', { _id: sprintId, boardId });
  }
});

test('Cross-board card copy maps matching Scrum planning records', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const destination = db.seedBoard({ ownerId: user.id, title: 'Copy planning destination' });
  const records = ids => ({ sprintId: ids.sprint, releaseId: ids.release, releaseIds: [ids.release] });
  const source = { sprint: 'copy-sprint-' + boardId, release: 'copy-release-' + boardId };
  const target = { sprint: 'copy-sprint-' + destination.boardId, release: 'copy-release-' + destination.boardId };
  try {
    for (const [id, ids] of [[boardId, source], [destination.boardId, target]]) {
      db.insertOne('scrumSprints', { _id: ids.sprint, boardId: id, name: 'Matching sprint', state: 'planned' });
      db.insertOne('scrumReleases', { _id: ids.release, boardId: id, name: 'Matching release', state: 'planned' });
    }
    const card = db.findOne('cards', { boardId });
    const original = { ...records(source), backlogRank: 4, issueType: 'Story' };
    db.updateOne('cards', { boardId, _id: card._id }, { $set: { scrum: original, scrumRevision: 9 } });
    const list = db.findOne('lists', { boardId: destination.boardId });
    const reply = await page.request.post('/_methods/copyCard', {
      data: [card._id, destination.boardId, destination.swimlaneId, list._id, false, {}],
    });
    const body = await reply.json();
    expect(reply.status(), JSON.stringify(body)).toBe(200);
    expect(db.findOne('cards', { _id: body.result, boardId: destination.boardId })).toMatchObject({
      scrum: { ...records(target), issueType: 'Story' }, scrumRevision: 1,
    });
    expect(db.findOne('cards', { _id: body.result }).scrum.backlogRank).toBeUndefined();
    expect(db.findOne('cards', { _id: card._id, boardId })).toMatchObject({ scrum: original, scrumRevision: 9 });
  } finally {
    db.cleanup({ boardIds: [destination.boardId] });
    for (const collection of ['scrumSprints', 'scrumReleases']) {
      for (const id of [boardId, destination.boardId]) db.deleteMany(collection, { boardId: id });
    }
  }
});

test('Moving a swimlane keeps the Scrum category of its shared list', async ({ boardPage: page, board, user }) => {
  const { boardId, swimlaneId } = board;
  const destination = db.seedBoard({ ownerId: user.id, title: 'Swimlane planning destination' });
  const card = db.findOne('cards', { boardId, swimlaneId });
  const list = { _id: card.listId, boardId };
  db.updateOne('lists', list, { $set: { swimlaneId: '', scrum: { category: 'doing' }, scrumRevision: 8 } });
  try {
    const response = await page.request.post('/_methods/moveBoardObjects', {
      data: [boardId, [{ kind: 'swimlane', id: swimlaneId }], { boardId: destination.boardId }],
    });
    const body = await response.json();
    expect(response.status(), JSON.stringify(body)).toBe(200);
    expect(body.result).toMatchObject({ moved: 1 });
    const moved = db.findOne('cards', { _id: card._id, boardId: destination.boardId });
    expect(moved.swimlaneId).toBe(swimlaneId);
    expect(moved.listId).not.toBe(card.listId);
    expect(db.findOne('lists', { _id: moved.listId, boardId: destination.boardId })).toMatchObject({
      scrum: { category: 'doing' }, scrumRevision: 8,
    });
    expect(db.findOne('lists', list)).toMatchObject({ scrum: { category: 'doing' }, scrumRevision: 8 });
  } finally {
    db.cleanup({ boardIds: [destination.boardId] });
  }
});

test('REST board copy retains a list Scrum category with a fresh revision', async ({ request, board, user }) => {
  const { boardId } = board;
  const list = db.findOne('lists', { boardId });
  db.updateOne('lists', { _id: list._id, boardId }, {
    $set: { scrum: { category: 'doing' }, scrumRevision: 8 },
  });
  const response = await request.post('/api/boards/' + boardId + '/copy', {
    headers: { Authorization: 'Bearer ' + user.token }, data: { title: 'Scrum list category copy' },
  });
  expect(response.status(), await response.text()).toBe(200);
  const copy = await response.json();
  try {
    expect(copy).not.toBe(boardId);
    expect(db.findOne('lists', { boardId: copy, title: list.title })).toMatchObject({
      scrum: { category: 'doing' }, scrumRevision: 1,
    });
    expect(db.findOne('lists', { _id: list._id, boardId })).toMatchObject({
      scrum: { category: 'doing' }, scrumRevision: 8,
    });
  } finally {
    if (typeof copy === 'string' && copy !== boardId) db.cleanup({ boardIds: [copy] });
  }
});

test('REST board copy creates independent planned Scrum records', async ({ request, board, user }) => {
  const { boardId } = board;
  db.updateOne('boards', { _id: boardId }, { $set: {
    scrum: { enabled: true, productGoal: 'Prepare the next demo' }, scrumRevision: 6,
  } });
  const sprint = { _id: 'planned-' + boardId, boardId, state: 'planned', name: 'Next sprint', goal: 'Prepare demo', revision: 7 };
  const release = { _id: 'release-' + boardId, boardId, state: 'planned', name: 'Next release', notes: 'Release notes', revision: 5 };
  db.insertOne('scrumSprints', sprint);
  db.insertOne('scrumReleases', release);
  const list = db.findOne('lists', { boardId });
  const lane = db.findOne('swimlanes', { boardId });
  const laneScrum = { sprintId: sprint._id, releaseId: release._id, purpose: 'Demo planning' };
  db.updateOne('swimlanes', { _id: lane._id, boardId }, { $set: { scrum: laneScrum, scrumRevision: 4 } });
  const card = { _id: 'copy-card-' + boardId, boardId, listId: list._id,
    swimlaneId: lane._id, title: 'Planned copy card',
    scrum: { sprintId: sprint._id, releaseId: release._id, releaseIds: [release._id],
      backlogRank: 12 }, scrumRevision: 6 };
  db.insertOne('cards', card);
  const startedAt = new Date('2026-11-10T08:00:00Z');
  const completedAt = new Date('2026-11-14T16:00:00Z');
  const snapshot = { unit: 'points', estimateSource: 'poker', completionPolicy: 'dueComplete',
    totalEstimate: 3, missingEstimates: 0, workingDays: [1, 2, 3, 4, 5],
    cards: [{ cardId: card._id, listId: list._id, estimate: 3, done: false, archived: false }] };
  const closed = { _id: 'closed-' + boardId, boardId, state: 'closed', name: 'Finished sprint', revision: 8,
    startedAt, completedAt, rolloverSprintId: sprint._id, startSnapshot: { ...snapshot, at: startedAt },
    closeSnapshot: { ...snapshot, at: completedAt, cards: [{ ...snapshot.cards[0], done: true }] } };
  db.insertOne('scrumSprints', closed);
  const capturedAt = new Date('2026-11-11T12:00:00Z');
  db.insertOne('scrumDailySnapshots', { _id: 'daily-' + boardId, boardId, sprintId: closed._id,
    startedAt, capturedAt, day: '2026-11-11', consistency: 'observed', snapshot: { ...snapshot, at: capturedAt } });
  const event = { _id: 'event-' + boardId, boardId, sprintId: closed._id, kind: 'review',
    startsAt: completedAt, timeboxMinutes: 30, notes: 'Review demo', followUpCardIds: [card._id], revision: 4 };
  db.insertOne('scrumEvents', event);
  let copy;
  const copiedIds = {};
  try {
    const response = await request.post('/api/boards/' + boardId + '/copy', {
      headers: { Authorization: 'Bearer ' + user.token }, data: { title: 'Scrum planning copy' },
    });
    expect(response.status(), await response.text()).toBe(200);
    copy = await response.json();
    expect(copy).not.toBe(boardId);
    for (const [collection, source, details] of [
      ['scrumSprints', sprint, { goal: sprint.goal }],
      ['scrumReleases', release, { notes: release.notes }],
    ]) {
      const record = db.findOne(collection, { boardId: copy, name: source.name });
      expect(record).toMatchObject({ state: 'planned', revision: 1, ...details });
      expect(record._id).not.toBe(source._id);
      copiedIds[collection] = record._id;
      expect(db.findOne(collection, { _id: source._id })).toMatchObject(source);
    }
    expect(db.findOne('swimlanes', { boardId: copy, title: lane.title })).toMatchObject({
      scrum: { sprintId: copiedIds.scrumSprints, releaseId: copiedIds.scrumReleases, purpose: laneScrum.purpose },
      scrumRevision: 1,
    });
    expect(db.findOne('swimlanes', { _id: lane._id, boardId })).toMatchObject({ scrum: laneScrum, scrumRevision: 4 });
    const copiedCard = db.findOne('cards', { boardId: copy, title: card.title });
    expect(copiedCard).toMatchObject({ scrum: { sprintId: copiedIds.scrumSprints,
      releaseId: copiedIds.scrumReleases, backlogRank: 12 },
      scrumRevision: 1 });
    const copiedList = db.findOne('lists', { boardId: copy, title: list.title });
    const exported = await request.get('/api/boards/' + copy + '/export', {
      headers: { Authorization: 'Bearer ' + user.token },
    });
    expect(exported.status(), await exported.text()).toBe(200);
    const { scrumTransfer } = await exported.json();
    expect(scrumTransfer.settings).toMatchObject({ enabled: true, productGoal: 'Prepare the next demo' });
    expect(db.findOne('boards', { _id: copy }).scrumRevision).toBe(1);
    const copiedClosed = scrumTransfer.sprints.find(record => record.name === closed.name);
    expect(copiedClosed).toMatchObject({ state: 'closed', rolloverSprintId: copiedIds.scrumSprints,
      startSnapshot: { totalEstimate: 3, cards: [{ cardId: copiedCard._id, listId: copiedList._id, done: false }] },
      closeSnapshot: { totalEstimate: 3, cards: [{ cardId: copiedCard._id, listId: copiedList._id, done: true }] },
    });
    expect(copiedClosed._id).not.toBe(closed._id);
    expect(scrumTransfer.dailyObservations).toEqual([expect.objectContaining({
      sprintId: copiedClosed._id, day: '2026-11-11', consistency: 'observed',
      snapshot: expect.objectContaining({ totalEstimate: 3, cards: [expect.objectContaining({
        cardId: copiedCard._id, listId: copiedList._id, estimate: 3,
      })] }),
    })]);
    expect(scrumTransfer.events).toEqual([expect.objectContaining({
      sprintId: copiedClosed._id, kind: 'review', timeboxMinutes: 30,
      notes: event.notes, followUpCardIds: [copiedCard._id],
    })]);
    expect(scrumTransfer.events[0]._id).not.toBe(event._id);
    expect(copiedCard.scrum.pastSprintIds ?? []).toEqual([]);
    expect(db.findOne('cards', { _id: card._id })).toMatchObject(card);
  } finally {
    for (const collection of ['scrumSprints', 'scrumReleases', 'scrumDailySnapshots', 'scrumEvents']) {
      db.deleteMany(collection, { boardId });
      if (typeof copy === 'string' && copy !== boardId) db.deleteMany(collection, { boardId: copy });
    }
    if (typeof copy === 'string' && copy !== boardId) db.cleanup({ boardIds: [copy] });
  }
});

test('Scrum transfer previews new and matched planning without changing the board', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const existing = { _id: 'preview-existing-' + boardId, boardId, state: 'planned', name: 'Existing sprint', revision: 2 };
  db.insertOne('scrumSprints', existing);
  const [card, protectedCard] = db.find('cards', { boardId });
  const releases = ['first', 'second'].map(id => ({
    _id: id + '-' + boardId, boardId, name: 'Ambiguous release', state: 'planned',
  }));
  for (const release of releases) db.insertOne('scrumReleases', release);
  db.updateOne('cards', { _id: protectedCard._id }, { $set: { scrum: { releaseId: releases[0]._id } } });
  db.updateOne('cards', { _id: card._id }, { $set: { cardNumber: 42 } });
  const startedAt = '2026-11-10T08:00:00.000Z';
  const capturedAt = '2026-11-11T12:00:00.000Z';
  const observation = sprintId => ({ sprintId, startedAt, capturedAt, day: '2026-11-11',
    consistency: 'observed', snapshot: { at: capturedAt, unit: 'points', estimateSource: 'poker',
      completionPolicy: 'dueComplete', cards: [], missingEstimates: 0, totalEstimate: 0 } });
  try {
    const response = await page.request.post('/_methods/scrum.importIntoBoard', { data: [
      boardId,
      { _id: 'preview-source', cards: [{ _id: 'preview-card', title: card.title, cardNumber: 42 }],
        scrumTransfer: { format: 'wekan-scrum-2', settings: {}, sprints: [
        { _id: existing._id, name: existing.name, state: 'planned' },
        { _id: 'preview-new', name: 'New sprint', state: 'planned' },
      ], releases: [
        { _id: 'preview-release', name: 'New release', state: 'planned' },
        { _id: 'ambiguous-release', name: 'Ambiguous release', state: 'planned' },
      ],
      events: [], cards: [
        { _id: 'preview-card', scrum: { sprintId: 'preview-new', releaseId: 'preview-release' } },
        { _id: protectedCard._id, scrum: { releaseId: 'ambiguous-release' } },
        { _id: 'preview-unmatched', scrum: { sprintId: 'preview-new' } },
      ], lists: [], swimlanes: [], dailyObservations: [observation(existing._id), observation('preview-new')] } },
      { dryRun: true },
    ] });
    const body = await response.json();
    expect(response.status(), JSON.stringify(body)).toBe(200);
    expect(body.result).toMatchObject({ dryRun: true, changed: false, dailyObservations: 1,
      sprints: { created: ['New sprint'], matched: ['Existing sprint'], skipped: [] },
      releases: { created: ['New release'], matched: [], skipped: ['Ambiguous release'] },
      cards: { updated: 1, unchanged: 1, unmatched: 1 },
    });
    expect(db.find('scrumSprints', { boardId })).toEqual([expect.objectContaining(existing)]);
    expect(db.find('scrumReleases', { boardId })).toHaveLength(2);
    expect(body.result.losses).toEqual(expect.arrayContaining([expect.objectContaining({
      path: 'cards.' + protectedCard._id + '.scrum.releaseIds',
      sourceId: 'ambiguous-release', reason: 'record-ambiguous',
    })]));
    expect(db.findOne('cards', { _id: protectedCard._id }).scrum.releaseId).toBe(releases[0]._id);
    expect(db.find('scrumDailySnapshots', { boardId })).toEqual([]);
    expect(db.findOne('cards', { _id: card._id }).scrum).toEqual(card.scrum);
  } finally {
    db.deleteMany('scrumSprints', { boardId });
    db.deleteMany('scrumReleases', { boardId });
  }
});

test('Sprints view previews a selected Scrum transfer file and applies it', async ({ boardPage: page, board }) => {
  await page.locator('.js-toggle-board-view').first().click();
  await page.locator('.pop-over .js-open-sprints-view').click();
  const panel = page.locator('.scrum-transfer-import');
  await panel.locator('summary').click();
  await panel.locator('.js-scrum-transfer-file').setInputFiles({
    name: 'scrum.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ format: 'wekan-scrum-2', settings: {},
      sprints: [{ _id: 'file-sprint', name: 'Sprint from file', state: 'planned' }],
      releases: [], events: [], lists: [], cards: [], swimlanes: [], dailyObservations: [],
    })),
  });
  const response = page.waitForResponse(res => res.url().endsWith('/_methods/scrum.importIntoBoard'));
  await panel.locator('.js-scrum-transfer-preview').click();
  expect((await response).status()).toBe(200);
  await expect(panel.locator('.scrum-transfer-preview')).toContainText('1 new');
  const { boardId } = board;
  expect(db.find('scrumSprints', { boardId })).toEqual([]);
  try {
    const applied = page.waitForResponse(res => res.url().endsWith('/_methods/scrum.importIntoBoard'));
    await panel.locator('.js-scrum-transfer-apply').click();
    expect((await applied).status()).toBe(200);
    await expect(panel.locator('.js-scrum-transfer-done')).toBeVisible();
    expect(db.find('scrumSprints', { boardId })).toEqual([expect.objectContaining({
      name: 'Sprint from file', state: 'planned', revision: 1,
    })]);
    const saved = db.findOne('scrumSprints', { boardId });
    for (const [method, key, expectedCount] of [['undoLast', 'undone', 0], ['redoLast', 'redone', 1]]) {
      const replay = await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] });
      const body = await replay.json();
      expect(replay.status(), JSON.stringify(body)).toBe(200);
      expect(body.result).toMatchObject({ [key]: true });
      expect(db.find('scrumSprints', { boardId, _id: saved._id })).toHaveLength(expectedCount);
    }
  } finally {
    db.deleteMany('scrumSprints', { boardId });
  }
});

test('Scrum transfer saves new planned records once', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId });
  const file = { format: 'wekan-scrum-2', settings: {},
    sprints: [{ _id: 'transfer-sprint', name: 'Imported sprint', state: 'planned', goal: 'Demo',
      plannedStart: '2026-11-10T08:00:00.000Z', plannedEnd: '2026-11-14T16:00:00.000Z' }],
    releases: [{ _id: 'transfer-release', name: 'Imported release', state: 'planned', notes: 'Release notes' }],
    events: [{ _id: 'transfer-event', sprintId: 'transfer-sprint', kind: 'review',
      startsAt: '2026-11-14T16:00:00.000Z', followUpCardIds: [card._id, 'unmatched-event-card'] }],
    cards: [{ _id: card._id, scrum: {
      sprintId: 'transfer-sprint', releaseId: 'transfer-release', backlogRank: 8,
    } }], lists: [], swimlanes: [], dailyObservations: [],
  };
  const transfer = async () => {
    const response = await page.request.post('/_methods/scrum.importIntoBoard', {
      data: [boardId, file, { dryRun: false }],
    });
    const body = await response.json();
    expect(response.status(), JSON.stringify(body)).toBe(200);
    return body.result;
  };
  try {
    const applied = await transfer();
    expect(applied.losses).toEqual(expect.arrayContaining([expect.objectContaining({
      sourceId: 'unmatched-event-card', reason: 'not-transferred',
    })]));
    expect(applied).toMatchObject({ changed: true, cards: { updated: 1 }, events: { created: 1 },
      sprints: { created: ['Imported sprint'] }, releases: { created: ['Imported release'] } });
    const sprint = db.findOne('scrumSprints', { boardId });
    expect(sprint).toMatchObject({ state: 'planned', revision: 1, goal: 'Demo' });
    const release = db.findOne('scrumReleases', { boardId });
    expect(release).toMatchObject({ state: 'planned', revision: 1, notes: 'Release notes' });
    expect(db.findOne('scrumEvents', { boardId })).toMatchObject({
      sprintId: sprint._id, kind: 'review', followUpCardIds: [card._id], revision: 1,
    });
    const savedCard = db.findOne('cards', { _id: card._id });
    expect(savedCard).toMatchObject({ scrumRevision: 1, scrum: {
      sprintId: sprint._id, releaseId: release._id, backlogRank: 8,
    } });
    expect(await transfer()).toMatchObject({ changed: false, cards: { updated: 0, unchanged: 1 }, events: { created: 0, matched: 1 },
      sprints: { created: [], matched: ['Imported sprint'] },
      releases: { created: [], matched: ['Imported release'] } });
    expect(db.find('scrumSprints', { boardId })).toEqual([sprint]);
    expect(db.find('scrumReleases', { boardId })).toHaveLength(1);
    expect(db.find('scrumEvents', { boardId })).toHaveLength(1);
    expect(db.findOne('cards', { _id: card._id }).scrumRevision).toBe(1);
    const history = db.find('changeHistory', { boardId, entityType: 'scrum', entityId: boardId });
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ group: 'scrum', changeType: 'edited', integrityHash: expect.stringMatching(/^[0-9a-f]{64}$/) });
    expect(history[0].newContent.records).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'scrum-sprint', id: sprint._id }),
      expect.objectContaining({ type: 'scrum-release', id: release._id }),
      expect.objectContaining({ type: 'card', id: card._id }),
      expect.objectContaining({ type: 'scrum-event' }),
    ]));
  } finally {
    db.deleteMany('scrumSprints', { boardId });
    db.deleteMany('scrumReleases', { boardId });
    db.deleteMany('scrumEvents', { boardId });
  }
});

test('Scrum transfer restores sprint snapshots with destination card and list IDs', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const [card, otherCard] = db.find('cards', { boardId });
  const list = db.findOne('lists', { _id: card.listId, boardId });
  db.updateOne('cards', { _id: card._id }, { $set: { cardNumber: 41 } });
  const ambiguousList = 'ambiguous-list-' + boardId;
  db.insertOne('lists', { _id: ambiguousList, boardId, swimlaneId: card.swimlaneId, title: 'Duplicate source list', archived: false });
  const estimateField = 'estimate-' + boardId;
  db.insertOne('customFields', { _id: estimateField, boardIds: [boardId], name: 'Sprint estimate', type: 'number' });
  const startedAt = '2026-11-10T08:00:00.000Z';
  const completedAt = '2026-11-14T16:00:00.000Z';
  const snapshot = { unit: 'points', estimateSource: 'customField', estimateCustomFieldId: 'source-estimate', completionPolicy: 'dueComplete',
    totalEstimate: 14, missingEstimates: 0, workingDays: [1, 2, 3, 4, 5],
    cards: [
      { cardId: 'source-card', listId: 'source-list', estimate: 5, done: false, archived: false },
      { cardId: otherCard._id, listId: 'unmatched-list', estimate: 7, done: false, archived: false },
      { cardId: 'unmatched-snapshot-card', listId: 'source-list', estimate: 2, done: false, archived: false },
    ] };
  const capturedAt = '2026-11-11T12:00:00.000Z';
  const transfer = { _id: 'source-board',
    customFields: [{ _id: 'source-estimate', name: 'Sprint estimate', type: 'number' }],
    cards: [{ _id: 'source-card', title: card.title, cardNumber: 41 }],
    lists: [{ _id: 'source-list', title: list.title }, { _id: 'unmatched-list', title: 'Duplicate source list' }, { _id: 'other-source-list', title: 'Duplicate source list' }],
    scrumTransfer: { format: 'wekan-scrum-2', settings: {}, sprints: [
      { _id: 'source-sprint', name: 'Closed sprint from file', state: 'closed', startedAt, completedAt,
        startSnapshot: { ...snapshot, at: startedAt },
        closeSnapshot: { ...snapshot, at: completedAt, cards: snapshot.cards.map(row => ({ ...row, done: true })) } },
    ], releases: [], events: [], cards: [], lists: [], swimlanes: [], dailyObservations: [
      { sprintId: 'source-sprint', startedAt, capturedAt, day: '2026-11-11',
        consistency: 'observed', snapshot: { ...snapshot, at: capturedAt } },
    ] },
  };
  const skipped = structuredClone(transfer.scrumTransfer.sprints[0]);
  skipped._id = 'unavailable-estimate-sprint';
  skipped.name = 'Sprint with unavailable estimate field';
  skipped.startSnapshot.estimateCustomFieldId = 'missing-estimate';
  skipped.closeSnapshot.estimateCustomFieldId = 'missing-estimate';
  transfer.customFields.push({ _id: 'missing-estimate', name: 'No matching estimate', type: 'number' });
  transfer.scrumTransfer.sprints[0].rolloverSprintId = skipped._id;
  transfer.scrumTransfer.sprints.push(skipped);
  try {
    const incompatible = structuredClone(transfer);
    incompatible.scrumTransfer.dailyObservations[0].snapshot.unit = 'hours';
    for (const dryRun of [true, false]) {
      const rejected = await page.request.post('/_methods/scrum.importIntoBoard', {
        data: [boardId, incompatible, { dryRun }],
      });
      expect(await rejected.json()).toMatchObject({ error: 'invalid-scrum-transfer' });
      expect(db.find('scrumSprints', { boardId })).toEqual([]);
      expect(db.find('scrumDailySnapshots', { boardId })).toEqual([]);
    }
    const response = await page.request.post('/_methods/scrum.importIntoBoard', {
      data: [boardId, transfer, { dryRun: false }],
    });
    const body = await response.json();
    expect(response.status(), JSON.stringify(body)).toBe(200);
    expect(body.result).toMatchObject({ changed: true, dailyObservations: 1, sprints: { created: ['Closed sprint from file'], skipped: [skipped.name] } });
    expect(body.result.losses).toEqual(expect.arrayContaining([expect.objectContaining({
      path: 'sprints.' + skipped._id, sourceId: skipped._id, reason: 'record-not-imported',
    })]));
    expect(body.result.losses).toContainEqual(expect.objectContaining({
      path: 'sprints.source-sprint.rolloverSprintId', sourceId: skipped._id, reason: 'record-not-imported',
    }));
    const boardData = await page.request.post('/_methods/scrum.getBoardData', { data: [boardId] });
    const { result } = await boardData.json();
    expect(boardData.status()).toBe(200);
    expect(result.importLosses).toEqual(expect.arrayContaining([expect.objectContaining({
      path: 'sprints.source-sprint.startSnapshot', sourceId: otherCard._id, reason: 'card-not-matched',
    })]));
    expect(result.importLosses).toContainEqual(expect.objectContaining({
      path: 'sprints.source-sprint.startSnapshot.cards', sourceId: 'unmatched-snapshot-card', reason: 'not-transferred',
    }));
    const exported = await page.request.get('/api/boards/' + boardId + '/export', {
      headers: { Authorization: 'Bearer ' + user.token },
    });
    expect(exported.status(), await exported.text()).toBe(200);
    const { scrumTransfer } = await exported.json();
    expect(scrumTransfer.dailyObservations).toEqual([expect.objectContaining({
      sprintId: scrumTransfer.sprints[0]._id, day: '2026-11-11',
      snapshot: expect.objectContaining({ partial: true, estimateCustomFieldId: estimateField, totalEstimate: 5, cards: [expect.objectContaining({
        cardId: card._id, listId: list._id,
      })] }),
    })]);
    expect(scrumTransfer.sprints).toEqual([expect.objectContaining({ state: 'closed',
      startSnapshot: expect.objectContaining({ partial: true, estimateCustomFieldId: estimateField, totalEstimate: 5, cards: [expect.objectContaining({
        cardId: card._id, listId: list._id, done: false,
      })] }),
      closeSnapshot: expect.objectContaining({ partial: true, estimateCustomFieldId: estimateField, totalEstimate: 5, cards: [expect.objectContaining({
        cardId: card._id, listId: list._id, done: true,
      })] }),
    })]);
  } finally {
    db.deleteMany('lists', { _id: ambiguousList, boardId });
    db.deleteMany('customFields', { _id: estimateField });
    db.deleteMany('scrumSprints', { boardId });
    db.deleteMany('scrumSnapshotRows', { boardId });
    db.deleteMany('scrumDailySnapshots', { boardId });
  }
});

test('Scrum transfer rejects cyclic sprint rollover before writing', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const startedAt = '2026-11-10T08:00:00.000Z';
  const completedAt = '2026-11-14T16:00:00.000Z';
  const snapshot = { unit: 'points', estimateSource: 'poker', completionPolicy: 'dueComplete',
    totalEstimate: 0, missingEstimates: 0, workingDays: [1, 2, 3, 4, 5], cards: [] };
  const sprints = ['one', 'two'].map((id, index) => ({
    _id: id, name: 'Sprint ' + id, state: 'closed', startedAt, completedAt,
    startSnapshot: { ...snapshot, at: startedAt }, closeSnapshot: { ...snapshot, at: completedAt },
    rolloverSprintId: index === 0 ? 'two' : 'one',
  }));
  for (const dryRun of [true, false]) {
    const response = await page.request.post('/_methods/scrum.importIntoBoard', {
      data: [boardId, { format: 'wekan-scrum-2', settings: {}, sprints,
        releases: [], events: [], cards: [], lists: [], swimlanes: [], dailyObservations: [] }, { dryRun }],
    });
    expect(await response.json()).toMatchObject({ error: 'invalid-scrum-transfer' });
    expect(db.find('scrumSprints', { boardId })).toEqual([]);
    expect(db.find('changeHistory', { boardId, entityType: 'scrum' })).toEqual([]);
  }
});

test('Standalone swimlane move remaps Scrum planning and renames the swimlane', async ({ boardPage: page, board, user }) => {
  const { boardId, swimlaneId } = board;
  const destination = db.seedBoard({ ownerId: user.id, title: 'Standalone swimlane destination' });
  const plans = [['scrumSprints', 'sprint', 'Demo sprint'], ['scrumReleases', 'release', 'Demo release']];
  for (const [collection, id, name] of plans) {
    db.insertOne(collection, { _id: id + '-' + boardId, boardId, name, state: 'planned' });
    db.insertOne(collection, { _id: id + '-' + destination.boardId, boardId: destination.boardId, name, state: 'planned' });
  }
  db.updateOne('swimlanes', { _id: swimlaneId, boardId }, {
    $set: { scrum: { purpose: 'Plan the demo', sprintId: 'sprint-' + boardId,
      releaseId: 'release-' + boardId }, scrumRevision: 3 },
  });
  try {
    const response = await page.request.post('/_methods/moveSwimlane', {
      data: [swimlaneId, destination.boardId, null, null, 'Moved swimlane'],
    });
    const body = await response.json();
    expect(response.status(), JSON.stringify(body)).toBe(200);
    expect(body.result).toBe(true);
    expect(db.findOne('swimlanes', { _id: swimlaneId })).toMatchObject({
      boardId: destination.boardId, title: 'Moved swimlane', scrum: { purpose: 'Plan the demo',
        sprintId: 'sprint-' + destination.boardId, releaseId: 'release-' + destination.boardId }, scrumRevision: 4,
    });
  } finally {
    for (const [collection] of plans) {
      db.deleteMany(collection, { boardId });
      db.deleteMany(collection, { boardId: destination.boardId });
    }
    db.cleanup({ boardIds: [destination.boardId] });
  }
});

test('Standalone list copy retains its Scrum category and copies its cards', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const destination = db.seedBoard({ ownerId: user.id, title: 'Standalone list destination' });
  const card = db.findOne('cards', { boardId });
  const source = { _id: card.listId, boardId };
  db.updateOne('lists', source, { $set: { scrum: { category: 'doing' }, scrumRevision: 8 } });
  try {
    const response = await page.request.post('/_methods/copyList', {
      data: [card.listId, destination.boardId, destination.swimlaneId, 'Copied planning list'],
    });
    const body = await response.json();
    expect(response.status(), JSON.stringify(body)).toBe(200);
    expect(db.findOne('lists', { _id: body.result, boardId: destination.boardId })).toMatchObject({
      title: 'Copied planning list', swimlaneId: destination.swimlaneId,
      scrum: { category: 'doing' }, scrumRevision: 1,
    });
    expect(db.findOne('cards', { boardId: destination.boardId, listId: body.result, title: card.title }))
      .toMatchObject({ swimlaneId: destination.swimlaneId });
    expect(db.findOne('lists', source)).toMatchObject({ scrumRevision: 8 });
  } finally {
    db.cleanup({ boardIds: [destination.boardId] });
  }
});

test('Standalone swimlane copy remaps Scrum planning and copies its lists and cards', async ({ boardPage: page, board, user }) => {
  const { boardId, swimlaneId } = board;
  const destination = db.seedBoard({ ownerId: user.id, title: 'Swimlane copy destination' });
  const card = db.findOne('cards', { boardId, swimlaneId });
  db.updateOne('lists', { _id: card.listId, boardId }, {
    $set: { swimlaneId: '', scrum: { category: 'doing' }, scrumRevision: 5 },
  });
  db.insertOne('scrumSprints', { _id: 'source-sprint-' + boardId, boardId, name: 'Copy sprint', state: 'planned' });
  const targetSprint = 'target-sprint-' + destination.boardId;
  db.insertOne('scrumSprints', { _id: targetSprint, boardId: destination.boardId, name: 'Copy sprint', state: 'planned' });
  db.updateOne('swimlanes', { _id: swimlaneId, boardId }, {
    $set: { scrum: { sprintId: 'source-sprint-' + boardId, purpose: 'Copy planning' }, scrumRevision: 6 },
  });
  try {
    const response = await page.request.post('/_methods/copySwimlane', {
      data: [swimlaneId, destination.boardId, null, 'below', 'Copied planning swimlane'],
    });
    const body = await response.json();
    expect(response.status(), JSON.stringify(body)).toBe(200);
    expect(body.result).toBe(true);
    const copy = db.findOne('swimlanes', { boardId: destination.boardId, title: 'Copied planning swimlane' });
    expect(copy).toMatchObject({ scrum: { sprintId: targetSprint, purpose: 'Copy planning' }, scrumRevision: 1 });
    const copiedCard = db.findOne('cards', { boardId: destination.boardId, swimlaneId: copy._id, title: card.title });
    expect(copiedCard._id).not.toBe(card._id);
    expect(db.findOne('lists', { _id: copiedCard.listId, boardId: destination.boardId })).toMatchObject({
      swimlaneId: copy._id, scrum: { category: 'doing' }, scrumRevision: 1,
    });
    expect(db.findOne('swimlanes', { _id: swimlaneId, boardId })).toMatchObject({ scrumRevision: 6 });
  } finally {
    db.deleteMany('scrumSprints', { boardId });
    db.deleteMany('scrumSprints', { boardId: destination.boardId });
    db.cleanup({ boardIds: [destination.boardId] });
  }
});

test('Scrum transfer rejects a closed sprint with inconsistent snapshot dates', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const startedAt = '2026-11-10T08:00:00.000Z';
  const completedAt = '2026-11-14T16:00:00.000Z';
  const snapshot = { unit: 'points', estimateSource: 'poker', completionPolicy: 'dueComplete',
    totalEstimate: 0, missingEstimates: 0, cards: [] };
  const sprint = { _id: 'invalid-snapshot-sprint', name: 'Invalid snapshot', state: 'closed', startedAt, completedAt,
    startSnapshot: { ...snapshot, at: startedAt }, closeSnapshot: { ...snapshot, at: startedAt } };
  for (const dryRun of [true, false]) {
    const response = await page.request.post('/_methods/scrum.importIntoBoard', {
      data: [boardId, { format: 'wekan-scrum-2', settings: {}, sprints: [sprint],
        releases: [], events: [], cards: [], lists: [], swimlanes: [], dailyObservations: [] }, { dryRun }],
    });
    expect(await response.json()).toMatchObject({ error: 'invalid-scrum-transfer' });
  }
  expect(db.find('scrumSprints', { boardId })).toEqual([]);
  expect(db.find('changeHistory', { boardId, entityType: 'scrum' })).toEqual([]);
});

test('Scrum transfer History replays a standalone closed sprint and its snapshots', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const startedAt = '2026-11-10T08:00:00.000Z';
  const completedAt = '2026-11-14T16:00:00.000Z';
  const snapshot = { unit: 'points', estimateSource: 'poker', completionPolicy: 'dueComplete',
    totalEstimate: 0, missingEstimates: 0, workingDays: [1, 2, 3, 4, 5], cards: [] };
  const sprint = { _id: 'closed-replay-source', name: 'Closed replay', state: 'closed', startedAt, completedAt,
    startSnapshot: { ...snapshot, at: startedAt }, closeSnapshot: { ...snapshot, at: completedAt } };
  try {
    const applied = await page.request.post('/_methods/scrum.importIntoBoard', {
      data: [boardId, { format: 'wekan-scrum-2', settings: {}, sprints: [sprint],
        releases: [], events: [], cards: [], lists: [], swimlanes: [], dailyObservations: [] }, { dryRun: false }],
    });
    expect(applied.status(), await applied.text()).toBe(200);
    const saved = db.findOne('scrumSprints', { boardId });
    for (const [method, key, count] of [['undoLast', 'undone', 0], ['redoLast', 'redone', 1]]) {
      const response = await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] });
      const body = await response.json();
      expect(response.status(), JSON.stringify(body)).toBe(200);
      expect(body.result).toMatchObject({ [key]: true });
      expect(db.find('scrumSprints', { boardId, _id: saved._id })).toHaveLength(count);
    }
    const exported = await page.request.get('/api/boards/' + boardId + '/export', {
      headers: { Authorization: 'Bearer ' + user.token },
    });
    expect(exported.status(), await exported.text()).toBe(200);
    expect((await exported.json()).scrumTransfer.sprints).toEqual([expect.objectContaining({
      _id: saved._id, state: 'closed',
      startSnapshot: expect.objectContaining({ at: startedAt, cards: [] }),
      closeSnapshot: expect.objectContaining({ at: completedAt, cards: [] }),
    })]);
  } finally {
    db.deleteMany('scrumSprints', { boardId });
    db.deleteMany('scrumSnapshotRows', { boardId });
  }
});

test('Scrum transfer History replays planning, events and card assignments together', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId });
  try {
    const applied = await page.request.post('/_methods/scrum.importIntoBoard', {
      data: [boardId, { format: 'wekan-scrum-2', settings: {},
        sprints: [{ _id: 'batch-sprint', name: 'Batch sprint', state: 'planned' }],
        releases: [{ _id: 'batch-release', name: 'Batch release', state: 'planned' }],
        events: [{ _id: 'batch-event', sprintId: 'batch-sprint', kind: 'review', startsAt: '2026-11-20T12:00:00.000Z' }],
        cards: [{ _id: card._id, scrum: { sprintId: 'batch-sprint', releaseId: 'batch-release' } }], lists: [], swimlanes: [], dailyObservations: [],
      }, { dryRun: false }],
    });
    expect(applied.status(), await applied.text()).toBe(200);
    const ids = ['scrumSprints', 'scrumReleases', 'scrumEvents'].map(collection => [collection, db.findOne(collection, { boardId })._id]);
    const external = { _id: 'external-event-' + boardId, boardId };
    db.insertOne('scrumEvents', { ...external, kind: 'review', sprintId: ids[0][1], startsAt: new Date() });
    const refused = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    const refusal = await refused.json();
    expect(refusal.result?.undone).not.toBe(true);
    for (const [collection, _id] of ids) expect(db.find(collection, { boardId, _id })).toHaveLength(1);
    db.deleteMany('scrumEvents', external);
    for (const [method, key, count] of [['undoLast', 'undone', 0], ['redoLast', 'redone', 1]]) {
      const response = await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] });
      const body = await response.json();
      expect(response.status(), JSON.stringify(body)).toBe(200);
      expect(body.result).toMatchObject({ [key]: true });
      for (const [collection, _id] of ids) expect(db.find(collection, { boardId, _id })).toHaveLength(count);
      const restoredCard = db.findOne('cards', { _id: card._id, boardId });
      expect(restoredCard.scrumRevision).toBe(count === 0 ? 2 : 3);
      if (count === 0) expect(restoredCard.scrum).toEqual({});
      else expect(restoredCard.scrum).toMatchObject({ sprintId: ids[0][1], releaseId: ids[1][1] });
    }
  } finally {
    db.deleteMany('scrumSprints', { boardId });
    db.deleteMany('scrumReleases', { boardId });
    db.deleteMany('scrumEvents', { boardId });
  }
});

test('Scrum transfer History replays an import that only updates one card', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId });
  const applied = await page.request.post('/_methods/scrum.importIntoBoard', {
    data: [boardId, { format: 'wekan-scrum-2', settings: {},
      sprints: [], releases: [], events: [], lists: [], swimlanes: [], dailyObservations: [],
      cards: [{ _id: card._id, scrum: { backlogRank: 12 } }],
    }, { dryRun: false }],
  });
  expect(applied.status(), await applied.text()).toBe(200);
  expect(db.findOne('cards', { _id: card._id }).scrum).toMatchObject({ backlogRank: 12 });
  for (const [method, key, expected] of [['undoLast', 'undone', {}], ['redoLast', 'redone', { backlogRank: 12 }]]) {
    const response = await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] });
    const body = await response.json();
    expect(response.status(), JSON.stringify(body)).toBe(200);
    expect(body.result).toMatchObject({ [key]: true });
    expect(db.findOne('cards', { _id: card._id }).scrum).toEqual(expected);
  }
});
