'use strict';
const { putWithRevision, writeWithRevision } = require('../tests/playwright/helpers/restRevision');

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

for (const mode of ['HTML5', 'REST']) {
  test(mode + ' list and swimlane creation notify a board watcher', async ({ boardPage: page, board, user, user2, request }) => {
    const notifications = (id) => db.findOne('users', { _id: id }).profile.notifications || [];
    const beforeWatcher = new Set(notifications(user2.id).map(note => note.activity));
    const beforeAuthor = new Set(notifications(user.id).map(note => note.activity));
    db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } }, $set: {
      watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }],
    } });

    for (const [collection, kind] of [['lists', 'createList'], ['swimlanes', 'createSwimlane']]) {
      const title = 'Notify ' + collection;
      const response = mode === 'REST'
        ? await request.post('/api/boards/' + board.boardId + '/' + collection, {
          headers: { Authorization: 'Bearer ' + user.token }, data: { title },
        })
        : await page.request.post('/b/' + board.boardId + '/' + collection, { form: { title } });
      expect(response.status()).toBe(200);
      const created = db.findOne(collection, { boardId: board.boardId, title });
      const ref = collection === 'lists' ? 'listId' : 'swimlaneId';
      const activity = db.findOne('activities', { boardId: board.boardId, activityType: kind, [ref]: created._id });
      expect(activity).toBeTruthy();
      expect(beforeWatcher.has(activity._id)).toBe(false);
      expect(beforeAuthor.has(activity._id)).toBe(false);
      await expect.poll(() => notifications(user2.id).filter(note => note.activity === activity._id)).toHaveLength(1);
      expect(notifications(user.id).some(note => note.activity === activity._id)).toBe(false);
    }
  });
}

for (const preference of ['activity mute', 'board tray override', 'member tray override', 'site tray default', 'assigned-only membership', 'instance notification disable']) test('new list notifications respect ' + preference, async ({ boardPage: page, board, user2 }) => {
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [{ userId: user2.id, level: 'watching' }] },
  });
  const disabled = preference === 'instance notification disable';
  const setting = disabled ? 'disableNotifications' : 'notifyDefaultTray';
  const settings = disabled || preference === 'site tray default' ? db.findOne('settings', {}) : null;
  try {
    if (settings) {
      db.updateOne('settings', { _id: settings._id }, { $set: { [setting]: disabled } });
    } else if (preference === 'activity mute') {
      db.updateOne('users', { _id: user2.id }, { $set: { 'profile.notifyMutedActivities': ['created'] } });
    } else if (preference === 'board tray override') {
      db.updateOne('boards', { _id: board.boardId }, { $set: { notifyOverrideTray: false } });
    } else if (preference === 'assigned-only membership') {
      db.updateOne('boards', { _id: board.boardId, 'members.userId': user2.id }, { $set: { 'members.$.isReadAssignedOnly': true } });
    } else {
      db.updateOne('boards', { _id: board.boardId }, { $set: { notifyOverrideTray: true } });
      db.updateOne('users', { _id: user2.id }, { $set: { 'profile.notifyOverrideTray': false } });
    }

    const status = await page.evaluate(async boardId => {
      const response = await fetch('/b/' + encodeURIComponent(boardId) + '/lists', {
        method: 'POST', body: new URLSearchParams({ title: 'Muted new list' }),
      });
      return response.status;
    }, board.boardId);
    expect(status).toBe(200);
    const list = db.findOne('lists', { boardId: board.boardId, title: 'Muted new list' });
    const created = db.findOne('activities', { boardId: board.boardId, activityType: 'createList', listId: list._id });
    expect(created).toBeTruthy();
    const notes = () => db.findOne('users', { _id: user2.id }).profile.notifications ?? [];
    expect(notes().some(note => note.activity === created._id)).toBe(false);

    if (settings) {
      db.updateOne('settings', { _id: settings._id }, { $set: { [setting]: !disabled } });
    } else if (preference === 'activity mute') {
      db.updateOne('users', { _id: user2.id }, { $unset: { 'profile.notifyMutedActivities': 1 } });
    } else if (preference === 'assigned-only membership') {
      db.updateOne('boards', { _id: board.boardId, 'members.userId': user2.id }, { $set: { 'members.$.isReadAssignedOnly': false } });
    } else {
      db.updateOne('users', { _id: user2.id }, { $set: { 'profile.notifyOverrideTray': true } });
    }
    const secondStatus = await page.evaluate(async boardId => {
      const response = await fetch('/b/' + encodeURIComponent(boardId) + '/lists', {
        method: 'POST', body: new URLSearchParams({ title: 'Unmuted new list' }),
      });
      return response.status;
    }, board.boardId);
    expect(secondStatus).toBe(200);
    const second = db.findOne('lists', { boardId: board.boardId, title: 'Unmuted new list' });
    const delivered = db.findOne('activities', { boardId: board.boardId, activityType: 'createList', listId: second._id });
    await expect.poll(() => notes().filter(note => note.activity === delivered._id)).toHaveLength(1);
  } finally {
    if (settings) db.updateOne('settings', { _id: settings._id }, settings[setting] === undefined
      ? { $unset: { [setting]: 1 } } : { $set: { [setting]: settings[setting] } });
  }
});

for (const mode of ['HTML5', 'REST']) {
  test(mode + ' board, list and swimlane renames notify the board watcher once', async ({ boardPage: page, board, user, user2, request }) => {
    db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } }, $set: {
      watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }],
    } });

    const base = '/api/boards/' + board.boardId;
    const formBase = '/b/' + board.boardId;
    const headers = { Authorization: `Bearer ${user.token}` };
    for (const [path, formPath, formFields, kind, ref] of [
      ['/title', '/title', {}, 'changedBoardTitle', {}],
      ['/lists/' + board.listIds[0], '/lists/title', { list: board.listIds[0] }, 'changedListTitle', { listId: board.listIds[0] }],
      ['/swimlanes/' + board.swimlaneId, '/swimlanes/title', { lane: board.swimlaneId }, 'changedSwimlaneTitle', { swimlaneId: board.swimlaneId }],
    ]) {
      const route = base + path;
      const resource = kind === 'changedBoardTitle' ? base : route;
      const title = 'New ' + kind;
      for (let attempt = 0; attempt < 2; attempt++) {
        const response = mode === 'REST'
          ? await putWithRevision(request, route, { headers, data: { title } }, resource)
          : await page.request.post(formBase + formPath, { form: { ...formFields, title } });
        expect(response.status()).toBe(200);
      }
      const rows = db.find('activities', { boardId: board.boardId, activityType: kind, ...ref });
      expect(rows).toHaveLength(1);
      const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
        .filter(note => note.activity === rows[0]._id).length;
      await expect.poll(() => count(user2.id)).toBe(1);
      expect(count(user.id)).toBe(0);
    }
  });
}

test('list archiving and archive restores notify board watchers', async ({ boardPage: page, board, user, user2, request }) => {
  db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } }, $set: {
    watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }],
  } });
  const listId = board.listIds[0];
  const path = '/api/boards/' + board.boardId + '/lists/' + listId;
  const headers = { Authorization: `Bearer ${user.token}` };
  const check = async (activityType, ref) => {
    const rows = db.find('activities', { boardId: board.boardId, activityType, ...ref });
    expect(rows).toHaveLength(1);
    const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
      .filter(note => note.activity === rows[0]._id).length;
    await expect.poll(() => count(user2.id)).toBe(1);
    expect(count(user.id)).toBe(0);
  };
  const restore = (kind, id) => page.evaluate(async ({ boardId, kind, id }) => {
    const response = await fetch('/b/' + encodeURIComponent(boardId) + '/archive/restore', {
      method: 'POST', body: new URLSearchParams({ kind, id }),
    });
    return response.status;
  }, { boardId: board.boardId, kind, id });

  expect((await request.post(path + '/archive', { headers })).status()).toBe(200);
  await check('archivedList', { listId });
  expect(await restore('lists', listId)).toBe(200);
  await check('restoredList', { listId });
  const history = db.find('changeHistory', { boardId: board.boardId, entityType: 'list', entityId: listId, group: 'lifecycle' });
  expect(history.find(row => row.newContent?.value === false)).toMatchObject({
    previousContent: { field: 'archived', value: true },
    newContent: { field: 'archived', value: false },
  });

  const replay = name => page.evaluate(async ({ boardId, name }) => {
    const response = await fetch('/_methods/changeHistory.' + name, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([boardId]),
    });
    return response.json();
  }, { boardId: board.boardId, name });
  expect(await replay('undoLast')).toMatchObject({ result: { undone: true } });
  expect(db.findOne('lists', { _id: listId }).archived).toBe(true);
  expect(await replay('redoLast')).toMatchObject({ result: { redone: true } });
  expect(db.findOne('lists', { _id: listId }).archived).toBe(false);
});

test('deleting a list or swimlane notifies watchers with the deleted name', async ({ boardPage: page, board, user, user2, request }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const notes = id => db.findOne('users', { _id: id }).profile.notifications || [];
  db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } }, $set: {
    watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }],
  } });

  for (const [collection, ref, activityType, type] of [
    ['lists', 'listId', 'removeList', 'list'],
    ['swimlanes', 'swimlaneId', 'removeSwimlane', 'swimlane'],
  ]) {
    const id = db.uid(type);
    const title = 'Deleted test ' + type;
    db.insertOne(collection, { _id: id, boardId: board.boardId, title, sort: 10, type, archived: false });
    const headers = { Authorization: `Bearer ${user.token}` };
    const response = await request.delete('/api/boards/' + board.boardId + '/' + collection + '/' + id, { headers });
    expect(response.status()).toBe(200);
    const rows = db.find('activities', { boardId: board.boardId, activityType, [ref]: id });
    expect(rows).toHaveLength(1);
    await expect.poll(() => notes(user2.id).filter(note => note.activity === rows[0]._id)).toHaveLength(1);
    expect(notes(user.id).some(note => note.activity === rows[0]._id)).toBe(false);
  }

  await loginWithToken(page, user2.id, user2.token);
  await page.locator('.notifications-drawer-toggle').first().click();
  await expect(page.locator('#notifications-drawer')).toContainText('Deleted test list');
  await expect(page.locator('#notifications-drawer')).toContainText('Deleted test swimlane');
});

test('archive a swimlane from its menu and restore only cards archived with it', async ({ boardPage: page, board, user, user2 }) => {
  db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } }, $set: {
    watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }],
  } });
  const lane = { boardId: board.boardId, swimlaneId: board.swimlaneId };
  const [alreadyArchived, live] = db.find('cards', lane);
  db.updateOne('cards', { _id: alreadyArchived._id }, { $set: { archived: true, archivedAt: new Date('2024-01-01T00:00:00Z') } });
  await page.reload();
  await page.locator('.js-open-swimlane-menu[data-swimlane="' + board.swimlaneId + '"]').click();
  await page.locator('.js-pop-over .js-close-swimlane').click();
  await expect.poll(() => db.findOne('swimlanes', { _id: board.swimlaneId }).archived).toBe(true);
  expect(db.findOne('cards', { _id: live._id }).archived).toBe(true);
  const checkNotification = async activityType => {
    const rows = db.find('activities', { ...lane, activityType });
    expect(rows).toHaveLength(1);
    const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
      .filter(note => note.activity === rows[0]._id).length;
    await expect.poll(() => count(user2.id)).toBe(1);
    expect(count(user.id)).toBe(0);
  };
  await checkNotification('archivedSwimlane');

  const restored = await page.evaluate(async ({ boardId, swimlaneId }) => {
    const response = await fetch('/b/' + encodeURIComponent(boardId) + '/archive/restore', {
      method: 'POST', body: new URLSearchParams({ kind: 'swimlanes', id: swimlaneId }),
    });
    return response.status;
  }, lane);
  expect(restored).toBe(200);
  await checkNotification('restoredSwimlane');
  expect(db.findOne('cards', { _id: live._id }).archived).toBe(false);
  expect(db.findOne('cards', { _id: alreadyArchived._id }).archived).toBe(true);
});

test('History can undo and redo a swimlane archive with its original cards', async ({ boardPage: page, board }) => {
  const laneId = board.swimlaneId;
  const [separate, included] = db.find('cards', { boardId: board.boardId, swimlaneId: laneId });
  db.updateOne('cards', { _id: separate._id }, { $set: { archived: true, archivedAt: new Date('2024-01-01T00:00:00Z') } });
  await page.reload();
  await page.locator('.js-open-swimlane-menu[data-swimlane="' + laneId + '"]').click();
  await page.locator('.js-pop-over .js-close-swimlane').click();
  await expect.poll(() => db.findOne('swimlanes', { _id: laneId }).archived).toBe(true);
  const move = name => page.evaluate(async ({ boardId, name }) => {
    const result = await fetch('/_methods/changeHistory.' + name, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([boardId]),
    });
    return result.json();
  }, { boardId: board.boardId, name });
  expect(await move('undoLast')).toMatchObject({ result: { undone: true } });
  expect(db.findOne('swimlanes', { _id: laneId }).archived).toBe(false);
  expect(db.findOne('cards', { _id: included._id }).archived).toBe(false);
  expect(db.findOne('cards', { _id: separate._id }).archived).toBe(true);

  const later = db.uid('later');
  db.insertOne('cards', { _id: later, boardId: board.boardId, swimlaneId: laneId, listId: included.listId, title: 'Later card', archived: false });
  expect(await move('redoLast')).toMatchObject({ result: { redone: true } });
  expect(db.findOne('swimlanes', { _id: laneId }).archived).toBe(true);
  expect(db.findOne('cards', { _id: included._id }).archived).toBe(true);
  expect(db.findOne('cards', { _id: later }).archived).toBe(false);
});

test('board membership changes notify watchers and name the affected member', async ({ boardPage: page, board, user, user2, request }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const target = db.seedUser();
  const notes = id => db.findOne('users', { _id: id }).profile.notifications || [];
  try {
    db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } }, $set: {
      watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }],
    } });
    const path = '/api/boards/' + board.boardId + '/members/' + target.id + '/';
    const headers = { Authorization: `Bearer ${user.token}` };
    for (const action of ['add', 'add', 'remove']) {
      expect((await request.post(path + action, { headers, data: { action } })).status()).toBe(200);
    }
    for (const activityType of ['addBoardMember', 'removeBoardMember']) {
      const rows = db.find('activities', { boardId: board.boardId, activityType, memberId: target.id });
      expect(rows).toHaveLength(1);
      await expect.poll(() => notes(user2.id).filter(note => note.activity === rows[0]._id)).toHaveLength(1);
      expect(notes(user.id).some(note => note.activity === rows[0]._id)).toBe(false);
    }
    await loginWithToken(page, user2.id, user2.token);
    await page.locator('.notifications-drawer-toggle').first().click();
    await expect(page.locator('#notifications-drawer .notification-clear-item').filter({ hasText: target.username })).toHaveCount(2);
  } finally {
    db.cleanup({ userIds: [target.id] });
  }
});

test('creating a board records one activity for its creator', async ({ boardPage: page, user, request }) => {
  const boardIds = [];
  try {
    const rest = await request.post('/api/boards', {
      headers: { Authorization: `Bearer ${user.token}` }, data: { title: 'REST board activity' },
    });
    expect(rest.status()).toBe(200);
    boardIds.push((await rest.json())._id);

    const form = await page.evaluate(async () => {
      const response = await fetch('/boards', { method: 'POST', body: new URLSearchParams({ title: 'HTML5 board activity' }) });
      return { status: response.status, url: response.url };
    });
    expect(form.status).toBe(200);
    boardIds.push(new URL(form.url).pathname.split('/')[2]);
    for (const boardId of boardIds) {
      expect(boardId).toBeTruthy();
      const rows = db.find('activities', { boardId, activityType: 'createBoard' });
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ userId: user.id, type: 'board', activityTypeId: boardId });
      const notes = db.findOne('users', { _id: user.id }).profile.notifications || [];
      expect(notes.some(note => note.activity === rows[0]._id)).toBe(false);
    }
  } finally {
    db.cleanup({ boardIds });
  }
});

test('card label changes notify watchers and name the label', async ({ boardPage: page, board, user, user2 }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const card = db.findOne('cards', { boardId: board.boardId });
  const label = { _id: db.uid('label'), name: 'Watcher label', color: 'green' };
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true }, labels: label },
    $set: { watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }] },
  });
  db.updateOne('cards', { _id: card._id }, { $set: { watchers: [user2.id, user.id] } });
  const route = '/b/' + board.boardId + '/cards/' + card._id + '/labels/' + label._id;
  for (const activityType of ['addedLabel', 'removedLabel']) {
    const status = await page.evaluate(async url => (await fetch(url, { method: 'POST' })).status, route);
    expect(status).toBe(200);
    const rows = db.find('activities', { boardId: board.boardId, cardId: card._id, activityType, labelId: label._id });
    expect(rows).toHaveLength(1);
    expect(rows[0].labelName).toBe(label.name);
    const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
      .filter(note => note.activity === rows[0]._id).length;
    await expect.poll(() => count(user2.id)).toBe(1);
    expect(count(user.id)).toBe(0);
  }
  db.updateOne('boards', { _id: board.boardId }, { $set: { labels: [{ ...label, name: 'Renamed label' }] } });
  const watcherNotices = () => db.findOne('users', { _id: user2.id }).profile.notifications || [];
  const before = watcherNotices().map(note => note.activity).sort();
  const labelsBefore = db.findOne('cards', { _id: card._id }).labelIds || [];
  const rejected = await page.request.post('/b/' + board.boardId + '/cards/' + card._id + '/labels/' + db.uid('missing-label'));
  expect(rejected.status()).toBe(404);
  expect(db.find('activities', {
    boardId: board.boardId, cardId: card._id, activityType: { $in: ['addedLabel', 'removedLabel'] },
  })).toHaveLength(2);
  expect(watcherNotices().map(note => note.activity).sort()).toEqual(before);
  expect(db.findOne('cards', { _id: card._id }).labelIds || []).toEqual(labelsBefore);
  await loginWithToken(page, user2.id, user2.token);
  await page.locator('.notifications-drawer-toggle').first().click();
  await expect(page.locator('#notifications-drawer .notification-clear-item').filter({ hasText: label.name })).toHaveCount(2);
});

for (const mode of ['HTML5', 'REST']) {
  test(mode + ' card assignments notify watchers and name the assigned user', async ({ boardPage: page, board, user, user2, request }) => {
    const { loginWithToken } = require('../tests/playwright/helpers/auth');
    const card = db.findOne('cards', { boardId: board.boardId });
    db.updateOne('boards', { _id: board.boardId }, {
      $push: { members: { userId: user2.id, isActive: true } },
      $set: { watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }] },
    });
    const headers = { Authorization: `Bearer ${user.token}` };
    const base = '/api/boards/' + board.boardId + '/lists/' + card.listId + '/cards/' + card._id + '/';
    const assignments = [['members', 'Member']];
    if (mode === 'REST') assignments.push(['assignees', 'Assignee']);
    for (const [collection, noun] of assignments) {
      const route = base + collection + '/' + user2.id;
      for (const [method, kind] of [['post', 'join'], ['delete', 'unjoin']]) {
        if (mode === 'REST') {
          expect((await request[method](route, { headers })).status()).toBe(200);
          expect((await request[method](route, { headers })).status()).toBe(200);
        } else {
          const form = '/b/' + board.boardId + '/cards/' + card._id + '/members/' + user2.id;
          const status = await page.evaluate(async url => (await fetch(url, { method: 'POST' })).status, form);
          expect(status).toBe(200);
        }
        const rows = db.find('activities', {
          boardId: board.boardId, cardId: card._id, activityType: kind + noun,
          [noun.toLowerCase() + 'Id']: user2.id,
        });
        expect(rows).toHaveLength(1);
        const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
          .filter(note => note.activity === rows[0]._id).length;
        await expect.poll(() => count(user2.id)).toBe(1);
        expect(count(user.id)).toBe(0);
      }
    }
    await loginWithToken(page, user2.id, user2.token);
    await page.locator('.notifications-drawer-toggle').first().click();
    await expect(page.locator('#notifications-drawer .notification-clear-item').filter({ hasText: user2.username })).toHaveCount(assignments.length * 2);
  });
}

for (const mode of ['HTML5', 'REST']) {
  test(mode + ' checking and reopening a checklist notifies watchers', async ({ boardPage: page, board, user, user2, request }) => {
    const { loginWithToken } = require('../tests/playwright/helpers/auth');
    const card = db.findOne('cards', { boardId: board.boardId });
    db.updateOne('boards', { _id: board.boardId }, {
      $push: { members: { userId: user2.id, isActive: true } },
      $set: { watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }] },
    });
    const ids = { boardId: board.boardId, cardId: card._id, checklistId: db.uid('checklist') };
    db.insertOne('checklists', { _id: ids.checklistId, boardId: ids.boardId, cardId: ids.cardId, title: 'Watcher checklist', sort: 0 });
    const items = [db.uid('item'), db.uid('item')];
    for (const [sort, id] of items.entries()) {
      db.insertOne('checklistItems', { _id: id, ...ids, title: 'Watcher item ' + sort, sort, isFinished: false });
    }
    const change = async (id, isFinished) => {
      const suffix = ids.boardId + '/cards/' + ids.cardId + '/checklists/' + ids.checklistId + '/items/' + id;
      if (mode === 'REST') {
        const headers = { Authorization: `Bearer ${user.token}` };
        for (let attempt = 0; attempt < 2; attempt += 1) {
          expect((await request.put('/api/boards/' + suffix, { headers, data: { isFinished } })).status()).toBe(200);
        }
      } else {
        const status = await page.evaluate(async url => (await fetch(url, { method: 'POST' })).status, '/b/' + suffix + '/toggle');
        expect(status).toBe(200);
      }
    };
    const activities = kind => db.find('activities', { boardId: ids.boardId, cardId: ids.cardId, activityType: kind });
    await change(items[0], true);
    expect(activities('completeChecklist')).toHaveLength(0);
    await change(items[1], true);
    await change(items[1], false);
    for (const [kind, total] of [['checkedItem', 2], ['uncheckedItem', 1], ['completeChecklist', 1], ['uncompleteChecklist', 1]]) {
      const rows = activities(kind);
      expect(rows).toHaveLength(total);
      for (const row of rows) {
        const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
          .filter(note => note.activity === row._id).length;
        await expect.poll(() => count(user2.id)).toBe(1);
        expect(count(user.id)).toBe(0);
      }
    }
    await loginWithToken(page, user2.id, user2.token);
    await page.locator('.notifications-drawer-toggle').first().click();
    await expect(page.locator('#notifications-drawer .notification-clear-item').filter({ hasText: 'Watcher checklist' })).toHaveCount(5);
  });
}

test('checklist creation and removal notify watchers, retaining the deleted name', async ({ boardPage: page, board, user, user2 }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const card = db.findOne('cards', { boardId: board.boardId });
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }] },
  });
  const path = '/b/' + board.boardId + '/cards/' + card._id + '/checklists';
  const post = (url, title = '') => page.evaluate(async ({ url, title }) =>
    (await fetch(url, { method: 'POST', body: new URLSearchParams({ title }) })).status, { url, title });
  const title = 'Named checklist for watchers';
  expect(await post(path, title)).toBe(200);
  const checklist = db.findOne('checklists', { cardId: card._id, title });
  const itemTitle = 'Named checklist item';
  const itemsPath = path + '/' + checklist._id + '/items';
  expect(await post(itemsPath, itemTitle)).toBe(200);
  const item = db.findOne('checklistItems', { checklistId: checklist._id, title: itemTitle });
  expect(await post(itemsPath + '/' + item._id + '/delete')).toBe(200);
  expect(await post(path + '/' + checklist._id + '/delete')).toBe(200);
  for (const activityType of ['addChecklist', 'addChecklistItem', 'removeChecklist', 'removedChecklistItem']) {
    const rows = db.find('activities', { boardId: board.boardId, cardId: card._id, checklistId: checklist._id, activityType });
    expect(rows).toHaveLength(1);
    const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
      .filter(note => note.activity === rows[0]._id).length;
    await expect.poll(() => count(user2.id)).toBe(1);
    expect(count(user.id)).toBe(0);
  }
  await loginWithToken(page, user2.id, user2.token);
  await page.locator('.notifications-drawer-toggle').first().click();
  await expect(page.locator('#notifications-drawer .notification-clear-item').filter({ hasText: 'removed checklist "' })).toContainText(title);
  await expect(page.locator('#notifications-drawer .notification-clear-item').filter({ hasText: 'removed checklist item' })).toContainText(itemTitle);
});

test('REST checklist item deletion notifies watchers once', async ({ boardPage: page, board, user, user2, request }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const card = db.findOne('cards', { boardId: board.boardId });
  const checklistId = db.uid('checklist');
  const itemId = db.uid('item');
  const title = 'Deleted via REST';
  db.insertOne('checklists', { _id: checklistId, boardId: board.boardId, cardId: card._id, title: 'REST checklist', sort: 0 });
  db.insertOne('checklistItems', { _id: itemId, checklistId, boardId: board.boardId, cardId: card._id, title, sort: 0 });
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }] },
  });
  const route = '/api/boards/' + board.boardId + '/cards/' + card._id + '/checklists/' + checklistId + '/items/' + itemId;
  const headers = { Authorization: `Bearer ${user.token}` };
  expect((await request.delete(route, { headers })).status()).toBe(200);
  expect((await request.delete(route, { headers })).status()).toBe(404);
  const rows = db.find('activities', { boardId: board.boardId, cardId: card._id, activityType: 'removedChecklistItem', checklistItemId: itemId });
  expect(rows).toHaveLength(1);
  const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
    .filter(note => note.activity === rows[0]._id).length;
  await expect.poll(() => count(user2.id)).toBe(1);
  expect(count(user.id)).toBe(0);
  await loginWithToken(page, user2.id, user2.token);
  await page.locator('.notifications-drawer-toggle').first().click();
  await expect(page.locator('#notifications-drawer .notification-clear-item')).toContainText(title);
});

test('REST checklist creation and removal notify watchers, including initial items', async ({ boardPage: page, board, user, user2, request }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const card = db.findOne('cards', { boardId: board.boardId });
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }] },
  });
  const route = '/api/boards/' + board.boardId + '/cards/' + card._id + '/checklists';
  const headers = { Authorization: `Bearer ${user.token}` };
  const title = 'REST watcher checklist';
  const created = await request.post(route, { headers, data: { title, items: ['Initial item'] } });
  expect(created.status()).toBe(200);
  const id = (await created.json())._id;
  expect((await request.post(route + '/' + id + '/items', { headers, data: { title: 'Later item' } })).status()).toBe(200);
  expect((await request.delete(route + '/' + id, { headers })).status()).toBe(200);
  for (const [activityType, total] of [['addChecklist', 1], ['addChecklistItem', 2], ['removeChecklist', 1]]) {
    const rows = db.find('activities', { boardId: board.boardId, cardId: card._id, checklistId: id, activityType });
    expect(rows).toHaveLength(total);
    if (activityType === 'addChecklistItem') {
      expect(rows.map(row => row.checklistItemName).sort()).toEqual(['Initial item', 'Later item']);
    }
    for (const row of rows) {
      const count = userId => (db.findOne('users', { _id: userId }).profile.notifications || [])
        .filter(note => note.activity === row._id).length;
      await expect.poll(() => count(user2.id)).toBe(1);
      expect(count(user.id)).toBe(0);
    }
  }
  await loginWithToken(page, user2.id, user2.token);
  await page.locator('.notifications-drawer-toggle').first().click();
  await expect(page.locator('#notifications-drawer .notification-clear-item').filter({ hasText: 'removed checklist' })).toContainText(title);
});

for (const mode of ['HTML5', 'REST']) {
  test(mode + ' comment creation and edits retain the saved text after deletion', async ({ boardPage: page, board, user, user2, request }) => {
    const { loginWithToken } = require('../tests/playwright/helpers/auth');
    const card = db.findOne('cards', { boardId: board.boardId });
    db.updateOne('boards', { _id: board.boardId }, {
      $push: { members: { userId: user2.id, isActive: true } },
      $set: { watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }] },
    });
    const comments = '/api/boards/' + board.boardId + '/cards/' + card._id + '/comments';
    const headers = { Authorization: `Bearer ${user.token}` };
    const form = '/b/' + board.boardId + '/cards/' + card._id + '/comments';
    const post = (url, comment) => page.evaluate(async ({ url, comment }) =>
      (await fetch(url, { method: 'POST', body: new URLSearchParams({ comment }) })).status, { url, comment });
    let commentId;
    if (mode === 'REST') {
      const created = await request.post(comments, { headers, data: { comment: 'Original comment' } });
      expect(created.status()).toBe(200);
      commentId = (await created.json())._id;
    } else {
      expect(await post(form, 'Original comment')).toBe(200);
      commentId = db.findOne('card_comments', { cardId: card._id, text: 'Original comment' })._id;
    }
    const route = comments + '/' + commentId;
    for (const comment of ['First revision', 'Final revision', 'Final revision']) {
      if (mode === 'REST') {
        expect((await request.put(route, { headers, data: { comment } })).status()).toBe(200);
      } else {
        expect(await post(form + '/' + commentId + '/edit', comment)).toBe(200);
      }
    }
    if (mode === 'REST') {
      expect((await request.delete(route, { headers })).status()).toBe(200);
    } else {
      await page.goto('/b/' + board.boardId + '/' + board.slug + '/' + card._id);
      const control = page.locator('.comment[data-id="' + commentId + '"] .js-delete-comment');
      await control.locator('summary').click();
      await control.locator('button[type=submit]').click();
      await expect(control).toHaveCount(0);
    }
    for (const [activityType, texts] of [['addComment', ['Original comment']], ['editComment', ['First revision', 'Final revision']], ['deleteComment', ['Final revision']]]) {
      const rows = db.find('activities', { boardId: board.boardId, cardId: card._id, commentId, activityType });
      expect(rows.map(row => row.commentText).sort()).toEqual(texts.sort());
      for (const row of rows) {
        const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
          .filter(note => note.activity === row._id).length;
        await expect.poll(() => count(user2.id)).toBe(1);
        expect(count(user.id)).toBe(0);
      }
    }
    await loginWithToken(page, user2.id, user2.token);
    await page.locator('.notifications-drawer-toggle').first().click();
    const notices = page.locator('#notifications-drawer .notification-clear-item');
    await expect(notices.filter({ hasText: 'Original comment' })).toHaveCount(1);
    await expect(notices.filter({ hasText: 'First revision' })).toHaveCount(1);
    await expect(notices.filter({ hasText: 'Final revision' })).toHaveCount(2);
  });
}

test('uploading and deleting a card attachment notify watchers with its filename', async ({ boardPage: page, board, user, user2, request }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const card = db.findOne('cards', { boardId: board.boardId });
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }] },
  });
  const filename = 'watcher-attachment.txt';
  const route = '/b/' + board.boardId + '/cards/' + card._id + '/attachments';
  const status = await page.evaluate(async ({ route, filename }) => {
    const body = new FormData();
    body.append('file', new Blob(['attachment content'], { type: 'text/plain' }), filename);
    return (await fetch(route, { method: 'POST', body })).status;
  }, { route, filename });
  expect(status).toBe(200);
  const activities = kind => db.find('activities', { boardId: board.boardId, cardId: card._id, activityType: kind, attachmentName: filename });
  const added = activities('addAttachment');
  expect(added).toHaveLength(1);
  const headers = { Authorization: `Bearer ${user.token}` };
  expect((await request.delete('/api/attachment/delete/' + added[0].attachmentId, { headers })).status()).toBe(200);
  const removed = activities('deleteAttachment');
  expect(removed).toHaveLength(1);
  for (const row of [added[0], removed[0]]) {
    const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
      .filter(note => note.activity === row._id).length;
    await expect.poll(() => count(user2.id)).toBe(1);
    expect(count(user.id)).toBe(0);
  }
  await loginWithToken(page, user2.id, user2.token);
  await page.locator('.notifications-drawer-toggle').first().click();
  await expect(page.locator('#notifications-drawer .notification-clear-item').filter({ hasText: filename })).toHaveCount(2);
});

test('card archiving and restoration notify the destination list watcher', async ({ boardPage: page, board, user, user2, request }) => {
  const card = db.findOne('cards', { boardId: board.boardId });
  db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } } });
  db.updateOne('lists', { _id: card.listId }, { $set: { watchers: [user2.id, user.id] } });
  const headers = { Authorization: `Bearer ${user.token}` };
  const path = '/api/boards/' + board.boardId + '/lists/' + card.listId + '/cards/' + card._id;
  const check = async (activityType, total) => {
    const rows = db.find('activities', { boardId: board.boardId, cardId: card._id, activityType });
    expect(rows).toHaveLength(total);
    for (const row of rows) {
      expect(row.listId).toBe(card.listId);
      expect(row.swimlaneId).toBe(card.swimlaneId);
      const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
        .filter(note => note.activity === row._id).length;
      await expect.poll(() => count(user2.id)).toBe(1);
      expect(count(user.id)).toBe(0);
    }
  };
  expect((await request.post(path + '/archive', { headers })).status()).toBe(200);
  expect((await request.post(path + '/archive', { headers })).status()).toBe(404);
  await check('archivedCard', 1);
  expect((await request.post(path + '/unarchive', { headers })).status()).toBe(200);
  await check('restoredCard', 1);
  const archiveFromHTML5 = () => page.evaluate(async ({ boardId, id }) =>
    (await fetch('/b/' + boardId + '/cards/' + id + '/archive', { method: 'POST' })).status,
  { boardId: board.boardId, id: card._id });
  expect(await archiveFromHTML5()).toBe(200);
  const restored = await page.evaluate(async ({ boardId, id }) =>
    (await fetch('/b/' + boardId + '/archive/restore', {
      method: 'POST', body: new URLSearchParams({ kind: 'cards', id }),
    })).status, { boardId: board.boardId, id: card._id });
  expect(restored).toBe(200);
  await check('archivedCard', 2);
  await check('restoredCard', 2);
  expect(await archiveFromHTML5()).toBe(200);
  const restoreAll = await page.evaluate(async boardId =>
    (await fetch('/b/' + boardId + '/archive/restore-all-cards', { method: 'POST' })).status, board.boardId);
  expect(restoreAll).toBe(200);
  await check('archivedCard', 3);
  await check('restoredCard', 3);
});

test('HTML5 and REST card creation notify a list watcher once per card', async ({ boardPage: page, board, user, user2, request }) => {
  const listId = board.listIds[0];
  db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } } });
  db.updateOne('lists', { _id: listId }, { $set: { watchers: [user2.id, user.id] } });
  const fields = { title: 'Card via HTML5', listId, swimlaneId: board.swimlaneId };
  const response = await page.evaluate(async ({ boardId, fields }) =>
    (await fetch('/b/' + boardId + '/cards', { method: 'POST', body: new URLSearchParams(fields) })).status,
  { boardId: board.boardId, fields });
  expect(response).toBe(200);
  const rest = await request.post('/api/boards/' + board.boardId + '/lists/' + listId + '/cards', {
    headers: { Authorization: `Bearer ${user.token}` },
    data: { title: 'Card via REST', swimlaneId: board.swimlaneId },
  });
  expect(rest.status()).toBe(200);
  for (const title of ['Card via HTML5', 'Card via REST']) {
    const card = db.findOne('cards', { boardId: board.boardId, title });
    const rows = db.find('activities', { boardId: board.boardId, cardId: card._id, listId, activityType: 'createCard' });
    expect(rows).toHaveLength(1);
    const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
      .filter(note => note.activity === rows[0]._id).length;
    await expect.poll(() => count(user2.id)).toBe(1);
    expect(count(user.id)).toBe(0);
  }
});

test('REST card moves notify the destination list watcher once', async ({ boardPage: page, board, user, user2, request }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const [source, destination] = board.listIds;
  const card = db.findOne('cards', { boardId: board.boardId, listId: source });
  db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } } });
  db.updateOne('lists', { _id: destination }, { $set: { watchers: [user2.id, user.id] } });
  const route = list => '/api/boards/' + board.boardId + '/lists/' + list + '/cards/' + card._id;
  const headers = { Authorization: `Bearer ${user.token}` };
  const data = { listId: destination, moveReason: 'Ready for review' };
  expect((await putWithRevision(request, route(source), { headers, data })).status()).toBe(200);
  expect((await putWithRevision(request, route(destination), { headers, data })).status()).toBe(200);
  const rows = db.find('activities', { boardId: board.boardId, cardId: card._id, activityType: 'moveCard' });
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ oldListId: source, listId: destination, moveReason: data.moveReason });
  const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
    .filter(note => note.activity === rows[0]._id).length;
  await expect.poll(() => count(user2.id)).toBe(1);
  expect(count(user.id)).toBe(0);
  await loginWithToken(page, user2.id, user2.token);
  await page.locator('.notifications-drawer-toggle').first().click();
  await expect(page.locator('#notifications-drawer .notification-clear-item').filter({ hasText: card.title })).toHaveCount(1);
});

test('moving selected cards notifies destination list watchers only once per card', async ({ boardPage: page, board, user, user2 }) => {
  const [source, listId] = board.listIds;
  const first = db.findOne('cards', { boardId: board.boardId, listId: source });
  const second = db.uid('secondCard');
  db.insertOne('cards', { _id: second, boardId: board.boardId, listId: source, swimlaneId: board.swimlaneId,
    title: 'Second selected card', sort: 9, archived: false });
  db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } } });
  db.updateOne('lists', { _id: listId }, { $set: { watchers: [user2.id, user.id] } });
  const ids = [first._id, second];
  const args = [board.boardId, ids.map(id => ({ id, kind: 'card' })),
    { boardId: board.boardId, listId, swimlaneId: board.swimlaneId }];
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const reply = await page.evaluate(async args => {
      const response = await fetch('/_methods/moveBoardObjects', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(args),
      });
      return { status: response.status, body: await response.json() };
    }, args);
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
  }
  for (const cardId of ids) {
    expect(db.findOne('cards', { _id: cardId }).listId).toBe(listId);
    const rows = db.find('activities', { boardId: board.boardId, cardId, activityType: 'moveCard' });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ oldListId: source, listId });
    const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
      .filter(note => note.activity === rows[0]._id).length;
    await expect.poll(() => count(user2.id)).toBe(1);
    expect(count(user.id)).toBe(0);
  }
});

for (const mode of ['HTML5', 'REST']) {
  test(mode + ' cross-board card moves notify the destination watcher', async ({ boardPage: page, board, user, user2, request }) => {
    const target = db.seedBoard({ ownerId: user.id, title: 'Move notification destination', listCount: 1 });
    try {
      db.updateOne('boards', { _id: target.boardId }, { $push: { members: { userId: user2.id, isActive: true } } });
      const listId = target.listIds[0];
      db.updateOne('lists', { _id: listId }, { $set: { watchers: [user2.id, user.id] } });
      const card = db.findOne('cards', { boardId: board.boardId });
      const cards = [card];
      if (mode === 'REST') {
        const route = '/api/boards/' + board.boardId + '/lists/' + card.listId + '/cards/' + card._id;
        const headers = { Authorization: `Bearer ${user.token}` };
        const response = await putWithRevision(request, route, { headers, data: {
          newBoardId: target.boardId, newListId: listId, newSwimlaneId: target.swimlaneId, moveReason: 'Handoff',
        } });
        expect(response.status()).toBe(200);
        expect((await response.json())._id).toBe(card._id);
      } else {
        const second = { _id: db.uid('crossBoardCard'), boardId: board.boardId,
          listId: card.listId, swimlaneId: card.swimlaneId, title: 'Second cross-board card', sort: 9, archived: false };
        db.insertOne('cards', second);
        cards.push(second);
        const args = [board.boardId, cards.map(({ _id }) => ({ id: _id, kind: 'card' })),
          { boardId: target.boardId, listId, swimlaneId: target.swimlaneId }];
        const status = await page.evaluate(async args => (await fetch('/_methods/moveBoardObjects', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(args),
        })).status, args);
        expect(status).toBe(200);
      }
      for (const card of cards) {
        expect(db.findOne('cards', { _id: card._id }).boardId).toBe(target.boardId);
        const rows = db.find('activities', { boardId: target.boardId, cardId: card._id, activityType: 'moveCard' });
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({ oldBoardId: board.boardId, oldListId: card.listId, listId });
        if (mode === 'REST') expect(rows[0].moveReason).toBe('Handoff');
        const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
          .filter(note => note.activity === rows[0]._id).length;
        await expect.poll(() => count(user2.id)).toBe(1);
        expect(count(user.id)).toBe(0);
      }
    } finally {
      db.cleanup({ boardIds: [target.boardId] });
    }
  });
}

for (const crossBoard of [false, true]) {
  const scope = crossBoard ? 'across boards' : 'within a board';
  test('REST bulk card moves ' + scope + ' notify once per card', async ({ board, user, user2, request }) => {
    const target = crossBoard
      ? db.seedBoard({ ownerId: user.id, title: 'Bulk REST move destination', listCount: 1 })
      : board;
    const listId = crossBoard ? target.listIds[0] : board.listIds[1];
    try {
      const cards = db.find('cards', { boardId: board.boardId, listId: board.listIds[0] });
      const second = { _id: db.uid('bulkMoveCard'), boardId: board.boardId, listId: board.listIds[0],
        swimlaneId: board.swimlaneId, title: 'Second bulk move card', sort: 9, archived: false };
      db.insertOne('cards', second);
      const moving = [cards[0], second];
      db.updateOne('boards', { _id: target.boardId }, { $push: { members: { userId: user2.id, isActive: true } } });
      db.updateOne('lists', { _id: listId }, { $set: { watchers: [user2.id, user.id] } });
      const headers = { Authorization: 'Bearer ' + user.token };
      const fields = crossBoard
        ? { newBoardId: target.boardId, newListId: listId, newSwimlaneId: target.swimlaneId }
        : { listId };
      const updates = [];
      for (const card of moving) {
        const response = await request.get('/api/boards/' + board.boardId + '/lists/' + card.listId + '/cards/' + card._id, { headers });
        expect(response.status()).toBe(200);
        const etag = response.headers().etag;
        expect(etag).toBeTruthy();
        updates.push({ cardId: card._id, fields, revision: JSON.parse(etag) });
      }
      const rejected = { ...updates[0], revision: updates[0].revision === '1' ? '2' : '1' };
      const route = '/api/boards/' + board.boardId + '/cards/bulk';
      const mixed = await request.put(route, { headers, data: { cards: [rejected, updates[1]] } });
      expect(mixed.status()).toBe(200);
      expect(await mixed.json()).toMatchObject({
        results: [
          { cardId: rejected.cardId, status: 412, updated: false },
          { cardId: updates[1].cardId, status: 200, updated: true },
        ],
      });
      expect(db.find('activities', { cardId: rejected.cardId, activityType: 'moveCard' })).toHaveLength(0);

      const response = await request.put(route, { headers, data: { cards: [updates[0]] } });
      expect(response.status(), await response.text()).toBe(200);
      expect(await response.json()).toMatchObject({
        results: [{ cardId: updates[0].cardId, status: 200, updated: true }],
      });
      for (const card of moving) {
        expect(db.findOne('cards', { _id: card._id })).toMatchObject({ boardId: target.boardId, listId });
        const rows = db.find('activities', { boardId: target.boardId, cardId: card._id, activityType: 'moveCard' });
        expect(rows).toHaveLength(1);
        const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
          .filter(note => note.activity === rows[0]._id).length;
        await expect.poll(() => count(user2.id)).toBe(1);
        expect(count(user.id)).toBe(0);
      }
    } finally {
      if (crossBoard) db.cleanup({ boardIds: [target.boardId] });
    }
  });
}

for (const scope of ['card', 'list']) {
  test('deleted card notifications for a ' + scope + ' watcher retain its title without a card link', async ({ boardPage: page, board, user, user2, request }) => {
    const { loginWithToken } = require('../tests/playwright/helpers/auth');
    const card = db.findOne('cards', { boardId: board.boardId });
    db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } } });
    const watchedId = scope === 'list' ? card.listId : card._id;
    db.updateOne(scope + 's', { _id: watchedId }, { $set: { watchers: [user2.id, user.id] } });
    const route = '/api/boards/' + board.boardId + '/lists/' + card.listId + '/cards/' + card._id;
    const headers = { Authorization: `Bearer ${user.token}` };
    expect((await request.delete(route, { headers })).status()).toBe(200);
    expect((await request.delete(route, { headers })).status()).toBe(404);
    const rows = db.find('activities', { boardId: board.boardId, cardId: card._id, activityType: 'deleteCard' });
    expect(rows).toHaveLength(1);
    expect(rows[0].cardTitle).toBe(card.title);
    const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
      .filter(note => note.activity === rows[0]._id).length;
    await expect.poll(() => count(user2.id)).toBe(1);
    expect(count(user.id)).toBe(0);
    await loginWithToken(page, user2.id, user2.token);
    await page.locator('.notifications-drawer-toggle').first().click();
    const notice = page.locator('#notifications-drawer .notification-clear-item').filter({ hasText: card.title });
    await expect(notice).toHaveCount(1);
    await expect(notice.getByRole('link')).toHaveCount(0);
  });
}

for (const mode of ['HTML5', 'REST']) {
  test(mode + ' custom field creation notifies board watchers', async ({ boardPage: page, board, user, user2, request }) => {
    const { loginWithToken } = require('../tests/playwright/helpers/auth');
    db.updateOne('boards', { _id: board.boardId }, {
      $push: { members: { userId: user2.id, isActive: true } },
      $set: { watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }] },
    });
    const name = 'Field for watcher notification';
    let customFieldId;
    if (mode === 'REST') {
      const response = await request.post('/api/boards/' + board.boardId + '/custom-fields', {
        headers: { Authorization: `Bearer ${user.token}` }, data: { name, type: 'text' },
      });
      expect(response.status()).toBe(200);
      customFieldId = (await response.json())._id;
    } else {
      const status = await page.evaluate(async ({ boardId, name }) =>
        (await fetch('/b/' + boardId + '/custom-fields', {
          method: 'POST', body: new URLSearchParams({ name, type: 'text' }),
        })).status, { boardId: board.boardId, name });
      expect(status).toBe(200);
      customFieldId = db.findOne('customFields', { boardIds: board.boardId, name })._id;
    }
    const rows = db.find('activities', { boardId: board.boardId, customFieldId, activityType: 'createCustomField' });
    expect(rows).toHaveLength(1);
    expect(rows[0].customFieldName).toBe(name);
    const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
      .filter(note => note.activity === rows[0]._id).length;
    await expect.poll(() => count(user2.id)).toBe(1);
    expect(count(user.id)).toBe(0);
    db.updateOne('customFields', { _id: customFieldId }, { $set: { name: 'Renamed after creation' } });
    await loginWithToken(page, user2.id, user2.token);
    await page.locator('.notifications-drawer-toggle').first().click();
    await expect(page.locator('#notifications-drawer .notification-clear-item').filter({ hasText: name })).toHaveCount(1);
  });
}

test('REST custom field deletion retains the name in the watcher notification', async ({ boardPage: page, board, user, user2, request }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const name = 'Deleted watcher field';
  const base = '/api/boards/' + board.boardId + '/custom-fields';
  const headers = { Authorization: `Bearer ${user.token}` };
  const created = await request.post(base, { headers, data: { name, type: 'text' } });
  expect(created.status()).toBe(200);
  const customFieldId = (await created.json())._id;
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }] },
  });
  const route = base + '/' + customFieldId;
  expect((await request.delete(route, { headers })).status()).toBe(200);
  expect((await request.delete(route, { headers })).status()).toBe(404);
  const rows = db.find('activities', { boardId: board.boardId, customFieldId, activityType: 'deleteCustomField' });
  expect(rows).toHaveLength(1);
  expect(rows[0].customFieldName).toBe(name);
  const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
    .filter(note => note.activity === rows[0]._id).length;
  await expect.poll(() => count(user2.id)).toBe(1);
  expect(count(user.id)).toBe(0);
  await loginWithToken(page, user2.id, user2.token);
  await page.locator('.notifications-drawer-toggle').first().click();
  await expect(page.locator('#notifications-drawer .notification-clear-item').filter({ hasText: name })).toHaveCount(1);
});

for (const mode of ['HTML5', 'REST']) {
  test(mode + ' custom field value changes and clearing notify a card watcher once', async ({ boardPage: page, board, user, user2, request }) => {
    const { loginWithToken } = require('../tests/playwright/helpers/auth');
    const card = db.findOne('cards', { boardId: board.boardId });
    const fieldId = db.uid('customField');
    const name = 'Watcher field value';
    db.insertOne('customFields', { _id: fieldId, boardIds: [board.boardId], name, type: 'text' });
    db.updateOne('cards', { _id: card._id }, { $set: { customFields: [{ _id: fieldId, value: null }], watchers: [user2.id, user.id] } });
    db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } } });
    const route = '/api/boards/' + board.boardId + '/lists/' + card.listId + '/cards/' + card._id + '/customFields/' + fieldId;
    const headers = { Authorization: `Bearer ${user.token}` };
    const value = 'Reviewed by the team';
    if (mode === 'REST') {
      db.updateOne('customFields', { _id: fieldId }, { $set: { adminOnly: true } });
      const denied = await request.post(route, {
        headers: { Authorization: `Bearer ${user2.token}` }, data: { value },
      });
      expect(denied.status()).toBe(403);
      expect(db.find('activities', { boardId: board.boardId, customFieldId: fieldId })).toHaveLength(0);
      db.updateOne('customFields', { _id: fieldId }, { $set: { adminOnly: false } });
    }
    const form = '/b/' + board.boardId + '/cards/' + card._id + '/custom-fields/' + fieldId;
    for (const input of [value, value, null, null]) {
      if (mode === 'REST') {
        expect((await writeWithRevision(request, 'POST', route, { headers, data: { value: input } }, '/api/cards/' + card._id)).status()).toBe(200);
      } else {
        const status = await page.evaluate(async ({ form, input }) =>
          (await fetch(form, { method: 'POST', body: new URLSearchParams({ value: input ?? '' }) })).status, { form, input });
        expect(status).toBe(200);
      }
    }
    for (const activityType of ['setCustomField', 'unsetCustomField']) {
      const rows = db.find('activities', { boardId: board.boardId, cardId: card._id, customFieldId: fieldId, activityType });
      expect(rows).toHaveLength(1);
      expect(rows[0].value ?? null).toBe(activityType === 'setCustomField' ? value : null);
      const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
        .filter(note => note.activity === rows[0]._id).length;
      await expect.poll(() => count(user2.id)).toBe(1);
      expect(count(user.id)).toBe(0);
    }
    await loginWithToken(page, user2.id, user2.token);
    await page.locator('.notifications-drawer-toggle').first().click();
    const notices = page.locator('#notifications-drawer .notification-clear-item').filter({ hasText: name });
    await expect(notices.filter({ hasText: value })).toHaveCount(1);
    const cleared = notices.filter({ hasText: 'unset custom field' });
    await expect(cleared).toHaveCount(1);
    await expect(cleared.getByRole('link')).toContainText(card.title);
  });
}

test('REST board import records one import activity for the importer', async ({ user, request }) => {
  const headers = { Authorization: `Bearer ${user.token}` };
  let boardId;
  try {
    const response = await request.post('/api/boards/import', {
      headers, data: { board: { _format: 'wekan-board-1.0.0', title: 'Activity import', swimlanes: [], lists: [], cards: [] } },
    });
    expect(response.status(), await response.text()).toBe(200);
    boardId = (await response.json())._id;
    expect(boardId).toBeTruthy();
    const rows = db.find('activities', { boardId, activityType: 'importBoard' });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ userId: user.id, activityTypeId: boardId, type: 'board' });
    const notifications = db.findOne('users', { _id: user.id }).profile.notifications || [];
    expect(notifications.some(note => note.activity === rows[0]._id)).toBe(false);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
  }
});

test('ZIP import into an existing board notifies its watcher', async ({ boardPage: page, board, user, user2, request }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const headers = { Authorization: `Bearer ${user.token}` };
  const archive = await request.get('/api/boards/' + board.boardId + '/exportZip', { headers });
  expect(archive.status()).toBe(200);
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }] },
  });
  const response = await request.post('/api/import/zip?boardId=' + board.boardId, {
    headers: { ...headers, 'Content-Type': 'application/zip' }, data: await archive.body(),
  });
  expect(response.status(), await response.text()).toBe(200);
  const rows = db.find('activities', { boardId: board.boardId, activityType: 'importBoard' });
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ userId: user.id, activityTypeId: board.boardId });
  const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
    .filter(note => note.activity === rows[0]._id).length;
  await expect.poll(() => count(user2.id)).toBe(1);
  expect(count(user.id)).toBe(0);
  await loginWithToken(page, user2.id, user2.token);
  await page.locator('.notifications-drawer-toggle').first().click();
  await expect(page.locator('#notifications-drawer .notification-clear-item').filter({ hasText: 'imported board' })).toHaveCount(1);
});

for (const [mode, field] of [['HTML5', 'title'], ['REST', 'title'], ['HTML5', 'description'], ['REST', 'description']]) {
  test(mode + ' card ' + field + ' changes notify card watchers', async ({ boardPage: page, board, user, user2, request }) => {
    const { loginWithToken } = require('../tests/playwright/helpers/auth');
    const card = db.findOne('cards', { boardId: board.boardId });
    db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } } });
    db.updateOne('cards', { _id: card._id }, { $set: { watchers: [user2.id, user.id] } });
    const value = 'Revised card ' + field;
    const url = '/b/' + board.boardId + '/cards/' + card._id + '/' + field;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (mode === 'REST') {
        const route = '/api/boards/' + board.boardId + '/lists/' + card.listId + '/cards/' + card._id;
        const response = await putWithRevision(request, route, { headers: { Authorization: `Bearer ${user.token}` }, data: { [field]: value } });
        expect(response.status()).toBe(200);
      } else {
        const status = await page.evaluate(async ({ url, field, value }) =>
          (await fetch(url, { method: 'POST', body: new URLSearchParams({ [field]: value }) })).status, { url, field, value });
        expect(status).toBe(200);
      }
    }
    const rows = db.find('activities', { boardId: board.boardId, cardId: card._id, activityType: field === 'title' ? 'a-changedTitle' : 'a-changedDescription' });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ oldValue: card[field] || '', value });
    const count = id => (db.findOne('users', { _id: id }).profile.notifications || [])
      .filter(note => note.activity === rows[0]._id).length;
    await expect.poll(() => count(user2.id)).toBe(1);
    expect(count(user.id)).toBe(0);
    await loginWithToken(page, user2.id, user2.token);
    await page.locator('.notifications-drawer-toggle').first().click();
    const notice = page.locator('#notifications-drawer .notification-clear-item').filter({ hasText: field === 'title' ? value : 'changed description' });
    await expect(notice).toHaveCount(1);
    await expect(notice.getByRole('link')).toContainText(card.title);
  });
}

test('restoring a card into a swimlane-specific list uses the destination swimlane', async ({ boardPage: page, board, user, user2 }) => {
  const [source, listId] = board.listIds;
  const card = db.findOne('cards', { boardId: board.boardId, listId: source });
  const swimlaneId = db.uid('restoreLane');
  db.insertOne('swimlanes', { _id: swimlaneId, title: 'Restore destination', boardId: board.boardId, type: 'swimlane', archived: false });
  db.updateOne('lists', { _id: listId }, { $set: { swimlaneId, watchers: [user2.id] } });
  db.updateOne('cards', { _id: card._id }, { $set: { archived: true } });
  db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } } });
  const restore = () => page.evaluate(async ({ boardId, id, toList }) =>
    (await fetch('/b/' + boardId + '/archive/restore', {
      method: 'POST', body: new URLSearchParams({ kind: 'cards', id, toList }),
    })).status, { boardId: board.boardId, id: card._id, toList: listId });
  const filler = db.uid('fullListCard');
  db.insertOne('cards', { _id: filler, boardId: board.boardId, listId, swimlaneId, title: 'List at capacity', archived: false });
  db.updateOne('lists', { _id: listId }, { $set: { wipLimit: { enabled: true, soft: false, value: 1 } } });
  expect(await restore()).toBe(409);
  expect(db.findOne('cards', { _id: card._id })).toMatchObject({ archived: true, listId: source });
  expect(db.find('activities', { boardId: board.boardId, cardId: card._id, activityType: 'restoredCard' })).toHaveLength(0);
  expect(db.find('changeHistory', { boardId: board.boardId, entityId: card._id })).toHaveLength(0);
  db.updateOne('lists', { _id: listId }, { $set: { 'wipLimit.enabled': false } });
  expect(await restore()).toBe(200);
  expect(db.findOne('cards', { _id: card._id })).toMatchObject({ archived: false, listId, swimlaneId });
  const history = db.find('changeHistory', { boardId: board.boardId, entityType: 'card', entityId: card._id });
  expect(history.find(row => row.group === 'position')).toMatchObject({
    previousContent: { listId: source, swimlaneId: card.swimlaneId },
    newContent: { listId, swimlaneId },
  });
  expect(history.find(row => row.group === 'lifecycle')).toBeTruthy();
  const rows = db.find('activities', { boardId: board.boardId, cardId: card._id, activityType: 'restoredCard' });
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ listId, swimlaneId, userId: user.id });
  await expect.poll(() => (db.findOne('users', { _id: user2.id }).profile.notifications || [])
    .filter(note => note.activity === rows[0]._id).length).toBe(1);
  const replay = name => page.evaluate(async ({ boardId, name }) => {
    const response = await fetch('/_methods/changeHistory.' + name, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([boardId]),
    });
    return response.json();
  }, { boardId: board.boardId, name });
  for (let step = 0; step < 2; step += 1) {
    expect(await replay('undoLast')).toMatchObject({ result: { undone: true } });
  }
  expect(db.findOne('cards', { _id: card._id })).toMatchObject({
    archived: true, listId: source, swimlaneId: card.swimlaneId,
  });
  for (let step = 0; step < 2; step += 1) {
    expect(await replay('redoLast')).toMatchObject({ result: { redone: true } });
  }
  expect(db.findOne('cards', { _id: card._id })).toMatchObject({ archived: false, listId, swimlaneId });
});

for (const source of ['HTML5', 'REST']) {
  for (const kind of ['received', 'start', 'due', 'end']) {
    test(`card date notifications for ${kind} from ${source}`, async ({ boardPage: page, board, user, user2 }) => {
      const boardId = board.boardId;
      const { _id: cardId, listId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
      db.updateOne('boards', { _id: boardId }, {
        $push: { members: { userId: user2.id, isActive: true } },
        $set: { watchers: [{ userId: user2.id, level: 'watching' }, { userId: user.id, level: 'watching' }] },
      });
      const notes = userId => db.findOne('users', { _id: userId }).profile.notifications || [];
      const field = kind + 'At';
      const scope = { boardId, cardId, activityType: 'a-' + field };
      const seen = new Set(db.find('activities', scope).map(row => row._id));
      const initialNotes = new Set(notes(user2.id).map(note => note.activity));
      const date = '2026-12-07T12:00:00.000Z';
      async function change(at) {
        const response = source === 'REST'
          ? await putWithRevision(page.request, `/api/boards/${boardId}/lists/${listId}/cards/${cardId}`, {
              headers: { Authorization: `Bearer ${user.token}` },
              data: { [field]: at },
            })
          : await page.request.post(`/b/${boardId}/cards/${cardId}/dates/${kind}`, {
              form: at === null ? { delete: '1' } : { at },
            });
        expect(response.status()).toBe(200);
      }

      for (const at of [date, null]) {
        await change(at);
        const rows = db.find('activities', scope).filter(row => !seen.has(row._id));
        expect(rows).toHaveLength(1);
        const activity = rows[0];
        expect(activity.timeKey).toBe(field);
        if (at === null) {
          expect(activity.timeValue).toBeUndefined();
          expect(new Date(activity.timeOldValue).toISOString()).toBe(date);
        } else {
          expect(new Date(activity.timeValue).toISOString()).toBe(date);
        }
        seen.add(activity._id);
        await expect.poll(() => notes(user2.id).filter(note => note.activity === activity._id)).toHaveLength(1);
        expect(notes(user.id).some(note => note.activity === activity._id)).toBe(false);
      }

      await change(null);
      expect(db.find('activities', scope).filter(row => !seen.has(row._id))).toHaveLength(0);
      expect(notes(user2.id).filter(note => !initialNotes.has(note.activity))).toHaveLength(2);
    });
  }
}

test('REST bulk labels update cards without emitting toggle notifications', async ({ board, user, user2, request }) => {
  const { boardId } = board;
  const cardIds = db.find('cards', { boardId }).map(card => card._id);
  expect(cardIds.length).toBeGreaterThan(1);
  const label = { _id: db.uid('label'), name: 'Bulk label', color: 'green' };
  const existing = { _id: db.uid('label'), name: 'Existing label', color: 'blue' };
  db.updateOne('boards', { _id: boardId }, {
    $push: { members: { userId: user2.id, isActive: true }, labels: { $each: [existing, label] } },
    $set: { watchers: [{ userId: user2.id, level: 'watching' }] },
  });
  for (const cardId of cardIds) {
    db.updateOne('cards', { _id: cardId }, { $set: { labelIds: [existing._id] } });
  }
  const notifications = () => db.findOne('users', { _id: user2.id }).profile.notifications || [];
  const before = notifications();
  const missing = db.uid('missing-card');
  for (const [labels, present] of [
    [{ addLabelIds: [label._id] }, true],
    [{ addLabelIds: [label._id], removeLabelIds: [label._id] }, true],
    [{ removeLabelIds: [label._id] }, false],
  ]) {
    const response = await request.post('/api/boards/' + boardId + '/cards/labels', {
      headers: { Authorization: 'Bearer ' + user.token },
      data: { cardIds: [missing, ...cardIds], ...labels },
    });
    expect(response.status(), await response.text()).toBe(200);
    const expected = present ? [existing._id, label._id] : [existing._id];
    expect(await response.json()).toMatchObject({
      updated: cardIds.map(_id => ({ _id, labelIds: expected })), notFound: [missing],
    });
    for (const cardId of cardIds) {
      expect(db.findOne('cards', { _id: cardId }).labelIds).toEqual(expected);
    }
    expect(db.find('activities', { boardId, labelId: label._id })).toHaveLength(0);
    expect(notifications()).toEqual(before);
  }

  const missingIds = [missing, db.uid('missing-card')];
  const response = await request.post('/api/boards/' + boardId + '/cards/labels', {
    headers: { Authorization: 'Bearer ' + user.token },
    data: { cardIds: missingIds, addLabelIds: [label._id] },
  });
  expect(response.status(), await response.text()).toBe(200);
  expect(await response.json()).toMatchObject({ updated: [], notFound: missingIds });
  expect(db.find('activities', { boardId, labelId: label._id })).toHaveLength(0);
  expect(notifications()).toEqual(before);
});

test('bulk members retain a user listed for both addition and removal', async ({ boardPage: page, board, user2 }) => {
  const { boardId } = board;
  const cardIds = db.find('cards', { boardId }).map(card => card._id);
  expect(cardIds.length).toBeGreaterThan(1);
  db.addBoardMember({ boardId, userId: user2.id });
  for (const [members, present] of [
    [{ addMemberIds: [user2.id] }, true],
    [{ addMemberIds: [user2.id], removeMemberIds: [user2.id] }, true],
    [{ removeMemberIds: [user2.id] }, false],
  ]) {
    const response = await page.request.post('/b/' + boardId + '/selection/members', {
      data: { cardIds, ...members },
    });
    expect(response.status(), await response.text()).toBe(200);
    for (const cardId of cardIds) {
      expect((db.findOne('cards', { _id: cardId }).members || []).includes(user2.id)).toBe(present);
    }
  }
});

for (const mode of ['HTML5', 'REST']) test(mode + ' live card edits notify assigned-only watchers for assigned cards', async ({ boardPage: page, board, user, user2, request }) => {
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true, isReadAssignedOnly: true } },
    $set: { watchers: [{ userId: user2.id, level: 'watching' }] },
  });
  const [unassigned, assigned] = board.listIds.slice(0, 2).map(listId =>
    db.findOne('cards', { boardId: board.boardId, listId }));
  db.updateOne('cards', { _id: assigned._id }, { $set: { assignees: [user2.id] } });
  const notes = () => db.findOne('users', { _id: user2.id }).profile.notifications ?? [];

  for (const [card, expectedCount] of [[unassigned, 0], [assigned, 1]]) {
    let status;
    if (mode === 'REST') {
      const route = '/api/boards/' + board.boardId + '/lists/' + card.listId + '/cards/' + card._id;
      status = (await putWithRevision(request, route, {
        headers: { Authorization: 'Bearer ' + user.token }, data: { title: 'Edited title' },
      })).status();
    } else {
      const url = '/b/' + board.boardId + '/cards/' + card._id + '/title';
      status = await page.evaluate(async url =>
        (await fetch(url, { method: 'POST', body: new URLSearchParams({ title: 'Edited title' }) })).status, url);
    }
    expect(status).toBe(200);
    const activity = db.findOne('activities', { boardId: board.boardId, cardId: card._id, activityType: 'a-changedTitle' });
    expect(activity).toBeTruthy();
    if (expectedCount === 1) {
      await expect.poll(() => notes().filter(note => note.activity === activity._id)).toHaveLength(1);
    } else {
      expect(notes().filter(note => note.activity === activity._id)).toHaveLength(0);
    }
  }
});
