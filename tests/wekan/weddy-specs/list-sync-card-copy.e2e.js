'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('A REST card copy leaves source synchronization state on the original', async ({ request, board, user }) => {
  const { boardId, swimlaneId, listIds } = board;
  const source = db.findOne('cards', { boardId, listId: listIds[0] });
  const syncState = {
    syncExternalId: 'DEMO-123',
    syncSourceType: 'jira',
    syncSourceKey: 'example-jira-source',
    syncLastSource: { title: 'Source title' },
    syncClosedByWeKan: true,
    jiraLabelBaseline: ['review'],
    jiraRemoteLinks: [{ title: 'Source link' }],
    jiraSyncedMemberIds: [user.id],
  };
  db.updateOne('cards', { _id: source._id }, { $set: { ...syncState, description: 'Keep local description' } });
  const other = db.seedBoard({ ownerId: user.id });
  try {
    for (const [toBoardId, toSwimlaneId, toListId] of [
      [boardId, swimlaneId, listIds[1]],
      [other.boardId, other.swimlaneId, other.listIds[0]],
    ]) {
      const response = await request.post(`/api/boards/${boardId}/lists/${source.listId}/cards/${source._id}/copy`, {
        headers: { Authorization: `Bearer ${user.token}` },
        data: { toBoardId, toSwimlaneId, toListId },
      });
      expect(response.status()).toBe(200);
      const copies = db.find('cards', { boardId: toBoardId, listId: toListId, title: source.title });
      expect(copies).toHaveLength(1);
      expect(copies[0].description).toBe('Keep local description');
      for (const field of Object.keys(syncState)) expect(copies[0]).not.toHaveProperty(field);
    }
  } finally {
    db.cleanup({ boardIds: [other.boardId] });
  }
  const sourceList = db.findOne('lists', { _id: source.listId });
  const incarnation = db.uid('sync-incarnation');
  const credentialId = db.uid('sync-credential');
  const sourceSettings = {
    syncCredentialIncarnation: incarnation, syncRevision: credentialId,
    syncSource: { type: 'jira', projectKey: 'DEMO' },
    syncCredentialGeneration: 7, syncCredentialFence: 'source-fence',
    syncWriteBackError: 'Previous write-back failed',
  };
  db.updateOne('lists', { _id: sourceList._id }, { $set: sourceSettings });
  db.insertOne('listSyncCredentials', {
    _id: credentialId, listId: sourceList._id, sourceKey: syncState.syncSourceKey, incarnation,
  });
  const boardCopy = await request.post(`/api/boards/${boardId}/copy`, {
    headers: { Authorization: `Bearer ${user.token}` },
    data: { title: 'Detached copy' },
  });
  expect(boardCopy.status()).toBe(200);
  const copiedBoardId = await boardCopy.json();
  try {
    const copiedList = db.findOne('lists', { boardId: copiedBoardId, title: sourceList.title });
    expect(copiedList).not.toHaveProperty('syncSource');
    expect(copiedList).not.toHaveProperty('syncRevision');
    expect(copiedList).not.toHaveProperty('syncCredentialGeneration');
    expect(copiedList).not.toHaveProperty('syncCredentialFence');
    expect(copiedList).not.toHaveProperty('syncWriteBackError');
    expect(db.findOne('lists', { _id: sourceList._id })).toMatchObject(sourceSettings);
    expect(copiedList.syncCredentialIncarnation).toBeTruthy();
    expect(copiedList.syncCredentialIncarnation).not.toBe(incarnation);
    expect(db.find('listSyncCredentials', { listId: copiedList._id })).toHaveLength(0);
    expect(db.findOne('listSyncCredentials', { _id: credentialId }).listId).toBe(sourceList._id);
    const copies = db.find('cards', { boardId: copiedBoardId, title: source.title });
    expect(copies).toHaveLength(2);
    for (const card of copies) {
      expect(card.description).toBe('Keep local description');
      for (const field of Object.keys(syncState)) expect(card).not.toHaveProperty(field);
    }
  } finally {
    db.cleanup({ boardIds: [copiedBoardId] });
    db.deleteMany('listSyncCredentials', { _id: credentialId });
  }
  expect(db.findOne('cards', { _id: source._id })).toMatchObject(syncState);
});

test('Standalone list copy gives the new list its own credential identity', async ({ boardPage: page, board }) => {
  const { boardId, swimlaneId, listIds } = board;
  const listId = listIds[0];
  const sourceCard = db.findOne('cards', { boardId, listId });
  const syncState = { syncExternalId: 'DEMO-456', syncSourceType: 'jira', syncSourceKey: 'example-jira-source' };
  const incarnation = db.uid('sync-incarnation');
  const credentialId = db.uid('sync-credential');
  const sourceSettings = {
    syncCredentialIncarnation: incarnation, syncRevision: credentialId,
    syncSource: { type: 'jira', projectKey: 'DEMO' },
    importSyncStatus: { sourceKey: 'example-jira-source', statusId: '42' },
    syncCredentialGeneration: 7, syncCredentialFence: 'source-fence',
    syncWriteBackError: 'Previous write-back failed',
  };
  db.updateOne('lists', { _id: listId }, { $set: sourceSettings });
  db.updateOne('cards', { _id: sourceCard._id }, { $set: { ...syncState, description: 'List copy content' } });
  db.insertOne('listSyncCredentials', { _id: credentialId, listId, sourceKey: syncState.syncSourceKey, incarnation });
  try {
    const response = await page.request.post('/_methods/copyList', {
      data: [listId, boardId, swimlaneId, 'Copied sync list'],
    });
    const body = await response.json();
    expect(response.status(), JSON.stringify(body)).toBe(200);
    const copy = db.findOne('lists', { _id: body.result, boardId });
    expect(copy).toMatchObject({ title: 'Copied sync list', swimlaneId });
    expect(copy).not.toHaveProperty('syncSource');
    expect(copy).not.toHaveProperty('importSyncStatus');
    expect(copy).not.toHaveProperty('syncRevision');
    expect(copy).not.toHaveProperty('syncCredentialGeneration');
    expect(copy).not.toHaveProperty('syncCredentialFence');
    expect(copy).not.toHaveProperty('syncWriteBackError');
    expect(db.findOne('lists', { _id: listId })).toMatchObject(sourceSettings);
    expect(copy.syncCredentialIncarnation).toBeTruthy();
    expect(copy.syncCredentialIncarnation).not.toBe(incarnation);
    expect(db.find('listSyncCredentials', { listId: copy._id })).toHaveLength(0);
    expect(db.findOne('listSyncCredentials', { _id: credentialId })).toMatchObject({ listId, incarnation });
    expect(db.findOne('lists', { _id: listId }).syncCredentialIncarnation).toBe(incarnation);
    const cardCopy = db.findOne('cards', { boardId, listId: copy._id, title: sourceCard.title });
    expect(cardCopy.description).toBe('List copy content');
    for (const field of Object.keys(syncState)) expect(cardCopy).not.toHaveProperty(field);
    expect(db.findOne('cards', { _id: sourceCard._id })).toMatchObject(syncState);
  } finally {
    db.deleteMany('listSyncCredentials', { _id: credentialId });
  }
});

test('REST list copy gives the new list its own credential identity', async ({ request, board, user }) => {
  const { boardId, swimlaneId, listIds } = board;
  const listId = listIds[0];
  const sourceCard = db.findOne('cards', { boardId, listId });
  const otherLaneId = db.uid('copy-lane');
  db.insertOne('swimlanes', { _id: otherLaneId, boardId, title: 'Second lane', archived: false, sort: 10 });
  const otherCard = db.findOne('cards', { boardId, listId: listIds[1] });
  db.updateOne('cards', { _id: otherCard._id }, { $set: { listId, swimlaneId: otherLaneId } });
  db.insertOne('cards', { ...sourceCard, _id: db.uid('archived-copy-card'), archived: true, title: 'Archived source card' });
  const syncState = { syncExternalId: 'DEMO-456', syncSourceType: 'jira', syncSourceKey: 'example-jira-source' };
  const incarnation = db.uid('sync-incarnation');
  const credentialId = db.uid('sync-credential');
  const sourceSettings = {
    syncCredentialIncarnation: incarnation, syncRevision: credentialId,
    syncSource: { type: 'jira', projectKey: 'DEMO' },
    importSyncStatus: { sourceKey: 'example-jira-source', statusId: '42' },
    syncCredentialGeneration: 7, syncCredentialFence: 'source-fence',
    syncWriteBackError: 'Previous write-back failed',
  };
  db.updateOne('lists', { _id: listId }, { $set: sourceSettings });
  db.updateOne('cards', { _id: sourceCard._id }, { $set: { ...syncState, description: 'List copy content' } });
  db.insertOne('listSyncCredentials', { _id: credentialId, listId, sourceKey: syncState.syncSourceKey, incarnation });
  try {
    const rest = await request.post(`/api/boards/${boardId}/lists/${listId}/copy`, {
      headers: { Authorization: `Bearer ${user.token}` },
      data: { toBoardId: boardId, position: 0 },
    });
    expect(rest.status()).toBe(200);
    const { _id: restListId } = await rest.json();
    const restCopy = db.findOne('lists', { _id: restListId, boardId });
    expect(restCopy.sort).toBeLessThan(db.findOne('lists', { _id: listId }).sort);
    expect(restCopy).not.toHaveProperty('syncSource');
    expect(restCopy).not.toHaveProperty('importSyncStatus');
    expect(restCopy).not.toHaveProperty('syncRevision');
    expect(restCopy).not.toHaveProperty('syncCredentialGeneration');
    expect(restCopy).not.toHaveProperty('syncCredentialFence');
    expect(restCopy).not.toHaveProperty('syncWriteBackError');
    expect(db.findOne('lists', { _id: listId })).toMatchObject(sourceSettings);
    expect(restCopy.syncCredentialIncarnation).toBeTruthy();
    expect(restCopy.syncCredentialIncarnation).not.toBe(incarnation);
    expect(db.find('listSyncCredentials', { listId: restListId })).toHaveLength(0);
    const restCard = db.findOne('cards', { boardId, listId: restListId, title: sourceCard.title });
    expect(restCard.swimlaneId).toBe(swimlaneId);
    expect(db.findOne('cards', { boardId, listId: restListId, title: otherCard.title }).swimlaneId).toBe(otherLaneId);
    expect(db.find('cards', { boardId, listId: restListId, title: 'Archived source card' })).toHaveLength(0);
    expect(restCard.description).toBe('List copy content');
    for (const field of Object.keys(syncState)) expect(restCard).not.toHaveProperty(field);
    expect(db.findOne('listSyncCredentials', { _id: credentialId })).toMatchObject({ listId, incarnation });
    expect(db.findOne('cards', { _id: sourceCard._id })).toMatchObject(syncState);
  } finally {
    db.deleteMany('listSyncCredentials', { _id: credentialId });
  }
});

test('REST list copy accepts an empty body and rejects invalid JSON options', async ({ request, board, user }) => {
  const { boardId, listIds } = board;
  const url = `/api/boards/${boardId}/lists/${listIds[0]}/copy`;
  const headers = { Authorization: `Bearer ${user.token}`, 'Content-Type': 'application/json' };
  const initialLists = db.find('lists', { boardId }).length;
  for (const data of ['{', '{"position":"0"}', '{"toBoardId":42}']) {
    const response = await request.post(url, { headers, data });
    expect(response.status(), await response.text()).toBe(400);
  }
  expect(db.find('lists', { boardId })).toHaveLength(initialLists);
  const response = await request.post(url, { headers });
  expect(response.status(), await response.text()).toBe(200);
  expect(db.find('lists', { boardId })).toHaveLength(initialLists + 1);
});

test('Cross-board REST list copy reuses and repositions a matching list', async ({ request, board, user }) => {
  const { boardId, listIds } = board;
  const source = db.findOne('lists', { _id: listIds[0] });
  const card = db.findOne('cards', { boardId, listId: source._id });
  const destination = db.seedBoard({ ownerId: user.id, cardTitlesPerList: [[], ['Existing destination card']] });
  const [first, matching] = destination.listIds;
  const existing = db.findOne('cards', { boardId: destination.boardId, listId: matching });
  const retained = {
    description: 'Existing destination content', syncExternalId: 'DEMO-DEST',
    syncSourceKey: 'destination-source', syncSourceType: 'jira',
    syncLastSource: { title: 'Destination title' }, syncClosedByWeKan: true,
  };
  const sourceBinding = {
    syncExternalId: 'DEMO-789', syncSourceKey: 'original-source', syncSourceType: 'jira',
    syncLastSource: { title: 'Source title' }, syncClosedByWeKan: true,
  };
  const destinationSettings = {
    syncSource: { type: 'jira', projectKey: 'DEST' },
    importSyncStatus: { sourceKey: 'destination-source', statusId: '42' },
    syncCredentialGeneration: 3, syncCredentialFence: 'destination-fence',
    syncWriteBackError: 'Destination write-back failed',
  };
  const credential = {
    _id: db.uid('sync-credential'), listId: matching, sourceKey: 'destination-source',
    incarnation: 'keep-existing', runAsUserId: user.id,
  };
  try {
    db.insertOne('listSyncCredentials', credential);
    db.updateOne('lists', { _id: source._id }, { $set: {
      importSyncStatus: { sourceKey: 'original-source', statusId: '11' },
    } });
    db.updateOne('lists', { _id: first }, { $set: { title: 'Unrelated list', sort: 0 } });
    db.updateOne('lists', { _id: matching }, { $set: { title: source.title, sort: 1, syncCredentialIncarnation: 'keep-existing', syncRevision: credential._id, ...destinationSettings } });
    db.updateOne('cards', { _id: card._id }, { $set: { ...sourceBinding, description: 'Local content', sort: 12.5 } });
    db.updateOne('cards', { _id: existing._id }, { $set: retained });
    const response = await request.post(`/api/boards/${boardId}/lists/${source._id}/copy`, {
      headers: { Authorization: `Bearer ${user.token}` },
      data: { toBoardId: destination.boardId, toSwimlaneId: destination.swimlaneId, position: 0 },
    });
    expect(response.status(), await response.text()).toBe(200);
    expect(await response.json()).toEqual({ _id: matching });
    const list = db.findOne('lists', { _id: matching });
    expect(list.sort).toBeLessThan(0);
    expect(list.syncCredentialIncarnation).toBe('keep-existing');
    expect(list.syncRevision).toBe(credential._id);
    expect(list).toMatchObject(destinationSettings);
    expect(db.find('listSyncCredentials', { listId: matching })).toEqual([expect.objectContaining(credential)]);
    expect(db.find('lists', { boardId: destination.boardId, title: source.title })).toHaveLength(1);
    const copied = db.findOne('cards', { boardId: destination.boardId, listId: matching, description: 'Local content' });
    expect(copied.swimlaneId).toBe(destination.swimlaneId);
    expect(copied.sort).toBe(12.5);
    expect(db.findOne('cards', { _id: existing._id })).toMatchObject({ ...retained, listId: matching });
    for (const field of Object.keys(sourceBinding)) expect(copied).not.toHaveProperty(field);
    expect(db.findOne('cards', { _id: card._id })).toMatchObject(sourceBinding);
  } finally {
    db.deleteMany('listSyncCredentials', { _id: credential._id });
    db.cleanup({ boardIds: [destination.boardId] });
  }
});

for (const transport of ['method', 'REST']) test(`Cross-board swimlane copy over ${transport} isolates List Sync credentials and card bindings`, async ({ boardPage: page, board, user }) => {
  const { boardId, swimlaneId, listIds } = board;
  const listId = listIds[0];
  const sourceCard = db.findOne('cards', { boardId, listId, swimlaneId });
  const syncState = { syncExternalId: 'DEMO-789', syncSourceType: 'jira', syncSourceKey: 'example-jira-source' };
  const incarnation = db.uid('sync-incarnation');
  const credentialId = db.uid('sync-credential');
  const syncFields = {
    syncCredentialIncarnation: incarnation, syncRevision: credentialId,
    syncSource: { type: 'jira', projectKey: 'DEMO' },
    importSyncStatus: { sourceKey: syncState.syncSourceKey, statusId: '42' },
    syncCredentialGeneration: 7, syncCredentialFence: 'source-fence',
    syncWriteBackError: 'Previous write-back failed',
  };
  const destination = db.seedBoard({ ownerId: user.id });
  try {
    db.updateOne('lists', { _id: listId }, { $set: syncFields });
    db.updateOne('cards', { _id: sourceCard._id }, { $set: { ...syncState, description: 'Swimlane copy content' } });
    db.insertOne('listSyncCredentials', { _id: credentialId, listId, sourceKey: syncState.syncSourceKey, incarnation });
    if (transport === 'REST') {
      db.updateOne('lists', { _id: listId }, { $set: { sort: 11 } });
      db.updateOne('lists', { _id: listIds[1] }, { $set: { sort: 3 } });
      db.updateOne('cards', { _id: sourceCard._id }, { $set: { sort: 11 } });
      const otherLaneId = db.uid('other-swimlane');
      db.insertOne('swimlanes', { _id: otherLaneId, boardId, title: 'Other lane', archived: false, sort: 10 });
      const otherListId = db.uid('other-swimlane-list');
      db.insertOne('lists', { _id: otherListId, boardId, swimlaneId: otherLaneId, title: 'Other lane list', archived: false });
      db.insertOne('cards', { ...sourceCard, _id: db.uid('other-lane-card'), swimlaneId: otherLaneId, listId: otherListId, parentId: sourceCard._id, title: 'Other lane card' });
      const unrelated = { ...sourceCard, _id: db.uid('unrelated-lane-card'), swimlaneId: otherLaneId, title: 'Unrelated lane card' };
      delete unrelated.parentId;
      db.insertOne('cards', unrelated);
      db.insertOne('cards', { ...sourceCard, _id: db.uid('legacy-lane-card'), swimlaneId: '', sort: 3, title: 'Legacy lane card' });
    }
    const title = 'Copied sync swimlane';
    const response = transport === 'REST'
      ? await page.request.post(`/api/boards/${boardId}/swimlanes/${swimlaneId}/copy`, {
          headers: { Authorization: `Bearer ${user.token}` },
          data: { toBoardId: destination.boardId, title, position: 0 },
        })
      : await page.request.post('/_methods/copySwimlane', {
          data: [swimlaneId, destination.boardId, null, 'below', title],
        });
    const body = await response.json();
    expect(response.status(), JSON.stringify(body)).toBe(200);
    const lane = db.findOne('swimlanes', { boardId: destination.boardId, title });
    if (transport === 'REST') {
      expect(body._id).toBe(lane._id);
      expect(db.find('cards', { boardId: destination.boardId, title: 'Unrelated lane card' })).toHaveLength(0);
      expect(db.find('cards', { boardId: destination.boardId, swimlaneId: lane._id, title: 'Other lane card' })).toHaveLength(1);
      expect(db.findOne('cards', { boardId: destination.boardId, swimlaneId: lane._id, title: 'Legacy lane card' }).sort).toBe(3);
      expect(lane.sort).toBeLessThan(db.findOne('swimlanes', { _id: destination.swimlaneId }).sort);
    } else expect(body.result).toBe(true);
    const copiedCard = db.findOne('cards', { boardId: destination.boardId, swimlaneId: lane._id, title: sourceCard.title });
    if (transport === 'REST') {
      const subtask = db.findOne('cards', { boardId: destination.boardId, title: 'Other lane card' });
      expect(copiedCard.sort).toBe(11);
      expect(subtask.parentId).toBe(copiedCard._id);
      expect(subtask.listId).toBe(copiedCard.listId);
    }
    expect(copiedCard.description).toBe('Swimlane copy content');
    for (const field of Object.keys(syncState)) expect(copiedCard).not.toHaveProperty(field);

    const copiedList = db.findOne('lists', { _id: copiedCard.listId, boardId: destination.boardId });
    expect(copiedList.swimlaneId).toBe(lane._id);
    if (transport === 'REST') {
      const earlier = db.findOne('lists', { _id: listIds[1] });
      const earlierCopy = db.findOne('lists', { boardId: destination.boardId, swimlaneId: lane._id, title: earlier.title });
      expect(earlierCopy.sort).toBe(3);
      expect(copiedList.sort).toBe(11);
    }
    expect(copiedList).not.toHaveProperty('syncRevision');
    expect(copiedList).not.toHaveProperty('syncCredentialGeneration');
    expect(copiedList).not.toHaveProperty('syncCredentialFence');
    expect(copiedList).not.toHaveProperty('syncWriteBackError');
    expect(copiedList).not.toHaveProperty('syncSource');
    expect(copiedList).not.toHaveProperty('importSyncStatus');
    expect(db.findOne('lists', { _id: listId })).toMatchObject(syncFields);
    expect(copiedList.syncCredentialIncarnation).toBeTruthy();
    expect(copiedList.syncCredentialIncarnation).not.toBe(incarnation);
    expect(db.find('listSyncCredentials', { listId: copiedList._id })).toHaveLength(0);
    expect(db.findOne('listSyncCredentials', { _id: credentialId })).toMatchObject({ listId, incarnation });
    expect(db.findOne('cards', { _id: sourceCard._id })).toMatchObject(syncState);
  } finally {
    db.deleteMany('listSyncCredentials', { _id: credentialId });
    db.cleanup({ boardIds: [destination.boardId] });
  }
});

test('REST board import leaves incoming lists detached from List Sync', async ({ request, user }) => {
  const listId = db.uid('import-list');
  const revision = db.uid('import-revision');
  const cardId = db.uid('import-card');
  const binding = {
    syncExternalId: 'DEMO-123', syncSourceType: 'jira', syncSourceKey: 'import-source',
    syncLastSource: { title: 'Remote title' }, syncClosedByWeKan: true,
  };
  const importedIds = [];
  const listIds = new Set([listId]);
  const cardIds = new Set([cardId]);
  const incarnations = new Set(['original-incarnation']);
  const submit = () => request.post('/api/boards/import', {
    headers: { Authorization: 'Bearer ' + user.token },
    data: { board: {
      _format: 'wekan-board-1.0.0', title: 'Detached List Sync import', swimlanes: [],
      cards: [{ _id: cardId, listId, title: 'Imported card', description: 'Local description', ...binding }],
      lists: [{
        _id: listId, title: 'Imported list', sort: 0,
        syncSource: { type: 'jira', projectKey: 'DEMO' },
        importSyncStatus: { sourceKey: 'import-source', statusId: '42' },
        syncCredentialGeneration: 7, syncCredentialFence: 'source-fence',
        syncWriteBackError: 'Previous write-back failed',
        syncRevision: revision, syncCredentialIncarnation: 'original-incarnation',
      }],
    } },
  });
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await submit();
      expect(response.status(), await response.text()).toBe(200);
      const importedId = (await response.json())._id;
      expect(importedId).toBeTruthy();
      expect(importedIds).not.toContain(importedId);
      importedIds.push(importedId);
      const imported = db.findOne('lists', { boardId: importedId, title: 'Imported list' });
      expect(imported?._id).toBeTruthy();
      expect(listIds.has(imported._id)).toBe(false);
      listIds.add(imported._id);
      expect(imported).not.toHaveProperty('syncSource');
      expect(imported).not.toHaveProperty('importSyncStatus');
      expect(imported).not.toHaveProperty('syncRevision');
      expect(imported).not.toHaveProperty('syncCredentialGeneration');
      expect(imported).not.toHaveProperty('syncCredentialFence');
      expect(imported).not.toHaveProperty('syncWriteBackError');
      expect(imported.syncCredentialIncarnation).toEqual(expect.any(String));
      expect(imported.syncCredentialIncarnation).not.toBe('');
      expect(incarnations.has(imported.syncCredentialIncarnation)).toBe(false);
      incarnations.add(imported.syncCredentialIncarnation);
      expect(db.find('listSyncCredentials', { listId: imported._id })).toHaveLength(0);
      const card = db.findOne('cards', { boardId: importedId, listId: imported._id, title: 'Imported card' });
      expect(card).toMatchObject({ description: 'Local description' });
      expect(cardIds.has(card._id)).toBe(false);
      cardIds.add(card._id);
      for (const field of Object.keys(binding)) expect(card).not.toHaveProperty(field);
    }
  } finally {
    if (importedIds.length) db.cleanup({ boardIds: importedIds });
  }
});

for (const transport of ['REST', 'method']) test(`Full board copy over ${transport} detaches copied lists from List Sync`, async ({ boardPage: page, board, user }) => {
  const { boardId, listIds } = board;
  const source = db.findOne('lists', { _id: listIds[0] });
  const card = db.findOne('cards', { boardId, listId: source._id });
  const sourceState = {
    syncCredentialIncarnation: 'source-incarnation',
    syncRevision: db.uid('source-revision'),
    syncCredentialGeneration: 7,
    syncCredentialFence: 'source-fence',
    syncWriteBackError: 'Previous write-back failed',
    syncSource: { type: 'jira', projectKey: 'DEMO' },
    importSyncStatus: { sourceKey: 'original-source', statusId: '42' },
  };
  const binding = { syncExternalId: 'DEMO-123', syncSourceKey: 'original-source', syncSourceType: 'jira' };
  const credential = {
    _id: sourceState.syncRevision, listId: source._id, sourceKey: binding.syncSourceKey,
    incarnation: sourceState.syncCredentialIncarnation, runAsUserId: user.id,
  };
  const copiedBoardIds = [];
  const incarnations = new Set([sourceState.syncCredentialIncarnation]);
  try {
    db.insertOne('listSyncCredentials', credential);
    db.updateOne('lists', { _id: source._id }, { $set: sourceState });
    db.updateOne('cards', { _id: card._id }, { $set: binding });
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const properties = { title: 'Detached List Sync board copy' };
      const response = transport === 'REST'
        ? await page.request.post(`/api/boards/${boardId}/copy`, {
            headers: { Authorization: 'Bearer ' + user.token }, data: properties,
          })
        : await page.request.post('/_methods/copyBoard', { data: [boardId, properties] });
      expect(response.status(), await response.text()).toBe(200);
      const result = await response.json();
      const copiedBoardId = transport === 'REST' ? result : result.result;
      expect(typeof copiedBoardId).toBe('string');
      expect(copiedBoardId).not.toBe(boardId);
      expect(copiedBoardIds).not.toContain(copiedBoardId);
      copiedBoardIds.push(copiedBoardId);
      const copiedList = db.findOne('lists', { boardId: copiedBoardId, title: source.title });
      expect(copiedList.syncCredentialIncarnation).toEqual(expect.any(String));
      expect(copiedList.syncCredentialIncarnation).not.toBe('');
      expect(incarnations.has(copiedList.syncCredentialIncarnation)).toBe(false);
      incarnations.add(copiedList.syncCredentialIncarnation);
      for (const field of Object.keys(sourceState).filter(key => key !== 'syncCredentialIncarnation')) {
        expect(copiedList).not.toHaveProperty(field);
      }
      expect(db.find('listSyncCredentials', { listId: copiedList._id })).toHaveLength(0);
      expect(db.find('listSyncCredentials', { listId: source._id }))
        .toEqual([expect.objectContaining(credential)]);
      const copiedCard = db.findOne('cards', { boardId: copiedBoardId, listId: copiedList._id, title: card.title });
      expect(copiedCard?._id).toBeTruthy();
      for (const field of Object.keys(binding)) expect(copiedCard).not.toHaveProperty(field);
    }
    expect(db.findOne('lists', { _id: source._id })).toMatchObject(sourceState);
    expect(db.findOne('cards', { _id: card._id })).toMatchObject(binding);
  } finally {
    db.deleteMany('listSyncCredentials', { _id: credential._id });
    if (copiedBoardIds.length) db.cleanup({ boardIds: copiedBoardIds });
  }
});

test('Board import assigns distinct List Sync identities to fallback import lists', async ({ request, user }) => {
  const boardIds = [];
  const identities = new Set();
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await request.post('/api/boards/import', {
        headers: { Authorization: 'Bearer ' + user.token },
        data: { board: {
          _format: 'wekan-board-1.0.0', title: 'Fallback list import', lists: [],
          cards: [{ _id: 'source-card', title: 'Card without a list' }],
        } },
      });
      expect(response.status(), await response.text()).toBe(200);
      const { _id: boardId } = await response.json();
      expect(boardId).toBeTruthy();
      boardIds.push(boardId);
      const lists = db.find('lists', { boardId });
      expect(lists).toHaveLength(1);
      const [list] = lists;
      expect(list.syncCredentialIncarnation).toEqual(expect.any(String));
      expect(list.syncCredentialIncarnation).not.toBe('');
      expect(identities.has(list.syncCredentialIncarnation)).toBe(false);
      identities.add(list.syncCredentialIncarnation);
      const card = db.findOne('cards', { boardId, title: 'Card without a list' });
      expect(card?.listId).toBe(list._id);
    }
  } finally {
    if (boardIds.length) db.cleanup({ boardIds });
  }
});

test('New REST lists receive distinct List Sync credential lifetimes', async ({ request, board, user }) => {
  const lifetimes = new Set();
  for (const title of ['First connection', 'Second connection']) {
    const response = await request.post(`/api/boards/${board.boardId}/lists`, {
      headers: { Authorization: `Bearer ${user.token}` },
      data: { title, swimlaneId: board.swimlaneId },
    });
    expect(response.status()).toBe(200);
    const { _id } = await response.json();
    const list = db.findOne('lists', { _id, boardId: board.boardId });
    expect(list.syncCredentialIncarnation).toEqual(expect.any(String));
    expect(list.syncCredentialIncarnation).toBeTruthy();
    expect(list.syncCredentialIncarnation).not.toBe(_id);
    lifetimes.add(list.syncCredentialIncarnation);
  }
  expect(lifetimes.size).toBe(2);
});

test('Moving a swimlane detaches its copy of a board-wide list from List Sync', async ({ boardPage: page, board, user }) => {
  const { boardId, swimlaneId } = board;
  const destination = db.seedBoard({ ownerId: user.id });
  const card = db.findOne('cards', { boardId, swimlaneId });
  const original = { _id: card.listId, boardId };
  const settings = {
    syncCredentialIncarnation: db.uid('lifetime'), syncRevision: db.uid('revision'),
    syncSource: { type: 'jira', projectKey: 'TEAM' }, syncCredentialGeneration: 3,
    syncCredentialFence: 'old-fence', syncWriteBackError: 'old error',
    importSyncStatus: { statusId: '42', sourceKey: 'old-source' },
  };
  try {
    db.updateOne('lists', original, { $set: { swimlaneId: '', ...settings } });
    const result = await page.request.post('/_methods/moveBoardObjects', {
      data: [boardId, [{ kind: 'swimlane', id: swimlaneId }], { boardId: destination.boardId }],
    });
    expect(await result.json()).toMatchObject({ result: { moved: 1 } });
    const moved = db.findOne('cards', { _id: card._id, boardId: destination.boardId });
    const copy = db.findOne('lists', { _id: moved.listId, boardId: destination.boardId });
    expect(copy.syncCredentialIncarnation).toBeTruthy();
    expect(copy.syncCredentialIncarnation).not.toBe(settings.syncCredentialIncarnation);
    for (const field of Object.keys(settings)) {
      if (field !== 'syncCredentialIncarnation') expect(copy).not.toHaveProperty(field);
    }
    expect(db.findOne('lists', original)).toMatchObject(settings);
  } finally {
    db.cleanup({ boardIds: [destination.boardId] });
  }
});

test('Retrospective lists receive distinct List Sync identities', async ({ boardPage: page, board }) => {
  const response = await page.request.post(`/b/${board.boardId}/retrospective`, { maxRedirects: 0 });
  expect(response.status()).toBe(303);
  const boardId = new URL(response.headers().location, page.url()).pathname.split('/')[2];
  expect(boardId).toBeTruthy();
  expect(boardId).not.toBe(board.boardId);
  try {
    const lists = db.find('lists', { boardId });
    expect(lists).toHaveLength(4);
    const identities = lists.map(list => list.syncCredentialIncarnation);
    for (const identity of identities) expect(identity).toMatch(/^.+$/);
    expect(new Set(identities).size).toBe(4);
  } finally {
    db.cleanup({ boardIds: [boardId] });
  }
});

test('List Sync popup shows only the selected list’s public settings', async ({ boardPage: page, board }) => {
  const [first, second] = board.listIds;
  const projectKey = 'Demo <b> & "quotes"';
  for (const enabled of [false, true]) {
    db.updateOne('lists', { _id: first }, { $set: {
      syncSource: { type: 'jira', projectKey, enabled, token: 'private-sync-value' },
    } });
    await page.reload();
    expect(await page.content()).not.toContain('private-sync-value');
    await page.locator('#js-list-' + first + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await expect(page.locator('.js-list-sync-type')).toHaveText('jira');
    await expect(page.locator('.js-list-sync-project-key')).toHaveText(projectKey);
    await expect(page.locator('.js-list-sync-enabled')).toBeChecked({ checked: enabled });
    await expect(page.locator('.js-list-sync-none')).toBeHidden();
  }
  await page.reload();
  await page.locator('#js-list-' + second + ' .js-open-list-menu').click();
  await page.locator('.js-pop-over .js-list-sync').click();
  await expect(page.locator('.js-list-sync-none')).toBeVisible();
  await expect(page.locator('.js-list-sync-summary')).toBeHidden();
});

test('List Sync popup disconnects only the displayed revision', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const source = { type: 'jira', projectKey: 'DEMO', enabled: true };
  const save = revision => db.updateOne('lists', { _id: list }, {
    $set: { syncSource: source, syncRevision: revision, syncCredentialIncarnation: 'original-life' },
  });
  const read = () => db.findOne('lists', { _id: list });
  const cards = () => db.find('cards', { listId: list }).map(card => card._id).sort();
  const original = cards();
  expect(original.length).toBeGreaterThan(0);
  async function open() {
    await page.reload();
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    page.once('dialog', dialog => dialog.accept());
  }
  save('old-version');
  await open();
  save('new-version');
  await page.locator('.js-list-sync-clear').click();
  await expect(page.locator('.js-list-sync-error')).toBeVisible();
  expect(read().syncSource).toEqual(source);
  await open();
  await page.locator('.js-list-sync-clear').click();
  await expect.poll(() => read().syncSource).toBeUndefined();
  expect(read().syncRevision).toBeTruthy();
  expect(read().syncRevision).not.toBe('new-version');
  expect(read().syncCredentialIncarnation).toBe('original-life');
  expect(cards()).toEqual(original);
});

test('List Sync popup rechecks board admin rights before disconnecting', async ({ boardPage: page, board, user }) => {
  const [list] = board.listIds;
  const revision = 'protected-version';
  db.updateOne('lists', { _id: list }, { $set: {
    syncSource: { type: 'jira', projectKey: 'DEMO' }, syncRevision: revision,
  } });
  db.updateOne('boards', { _id: board.boardId }, { $set: {
    members: [{ userId: user.id, isActive: true, isAdmin: false }],
  } });
  const result = await page.evaluate(async ({ boardId, list, revision }) => {
    const response = await fetch('/b/' + boardId + '/lists/stop-sync', {
      method: 'POST', body: new URLSearchParams({ list, revision }),
    });
    return response.status;
  }, { boardId: board.boardId, list, revision });
  expect(result).toBe(403);
  expect(db.findOne('lists', { _id: list }).syncSource.type).toBe('jira');
});

test('List Sync popup saves public GitHub repositories with a versioned owner', async ({ boardPage: page, board, user }) => {
  const [list] = board.listIds;
  const read = () => db.findOne('lists', { _id: list });
  const form = page.locator('.js-github-sync');
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await expect(form).toBeVisible();
  }
  await open();
  const project = form.locator('[name=project]');
  await project.fill('invalid/..');
  await form.locator('button').click();
  await expect(form.locator('[role=alert]')).toBeVisible();
  expect(read().syncSource).toBeUndefined();
  try {
    let previous;
    for (const repo of ['Example/Project', 'Example/Another']) {
      if (previous) {
        await open();
        await expect(project).toHaveValue('example/project');
        await form.locator('[name=enabled]').uncheck();
      }
      await project.fill(repo);
      await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
      const saved = read();
      expect(saved.syncSource).toMatchObject({ type: 'github', url: 'https://api.github.com',
        projectKey: repo.toLowerCase(), enabled: !previous, fields: ['title', 'description'] });
      expect(saved.syncRevision).toBeTruthy();
      expect(saved.syncCredentialIncarnation).toBeTruthy();
      if (previous) {
        expect(saved.syncRevision).not.toBe(previous.syncRevision);
        expect(saved.syncCredentialIncarnation).toBe(previous.syncCredentialIncarnation);
      }
      const credential = db.findOne('listSyncCredentials', { _id: saved.syncRevision });
      expect(credential).toMatchObject({ configurationId: saved.syncRevision, listId: list,
        runAsUserId: user.id, incarnation: saved.syncCredentialIncarnation, generation: 0,
        sourceKey: JSON.stringify(['github', 'https://api.github.com', repo.toLowerCase()]) });
      expect(credential).not.toHaveProperty('token');
      previous = saved;
    }
    const stale = await page.evaluate(async ({ boardId, list }) => {
      const response = await fetch('/b/' + boardId + '/lists/github-sync', {
        method: 'POST', body: new URLSearchParams({ list, revision: '', project: 'old/target', enabled: 'true' }),
      });
      return response.status;
    }, { boardId: board.boardId, list });
    expect(stale).toBe(409);
    expect(read().syncRevision).toBe(previous.syncRevision);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup sets, changes and clears a GitHub milestone without changing repository identity', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const read = () => db.findOne('lists', { _id: list });
  const form = page.locator('.js-github-sync');
  const project = form.locator('[name=project]');
  const filter = form.locator('.js-list-sync-filter-id');
  try {
    let previous = '';
    for (const milestone of ['17', '9999999999999999', '']) {
      await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
      await page.locator('.js-pop-over .js-list-sync').click();
      await expect(filter).toHaveValue(previous);
      if (!previous) {
        await project.fill('Example/Project/17');
        await filter.fill('18');
        await form.locator('button').click();
        await expect(form.locator('[role=alert]')).toBeVisible();
        expect(read().syncSource).toBeUndefined();
        await filter.fill('');
      } else {
        await expect(project).toHaveValue('example/project');
        await filter.fill(milestone);
      }
      await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
      const saved = read();
      expect(saved.syncSource.projectKey).toBe('example/project');
      expect(saved.syncSource.filterId).toBe(milestone || undefined);
      const credential = db.findOne('listSyncCredentials', { _id: saved.syncRevision });
      expect(credential.sourceKey).toBe(JSON.stringify(['github', 'https://api.github.com', 'example/project']));
      previous = milestone;
    }
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup previews public issues across pages and rejects unrelated milestones', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const calls = [];
  let wrong = false;
  await page.route('https://api.github.com/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = await request.allHeaders();
    calls.push({ path: url.pathname + url.search, cookie: headers.cookie, referrer: headers.referer });
    const issue = { number: 7, title: '<b>literal</b>', milestone: { number: 12 } };
    let json;
    if (url.pathname.endsWith('/milestones/12')) json = { number: 12 };
    else if (url.searchParams.get('page') === '1') {
      json = [issue, ...Array.from({ length: 99 }, (_, i) => ({ ...issue, number: 100 + i, pull_request: {} }))];
    } else json = [issue, { number: 8, title: 'Second page', milestone: { number: wrong ? 13 : 12 } }];
    await route.fulfill({ json, headers: { 'Access-Control-Allow-Origin': '*' } });
  });
  await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
  await page.locator('.js-pop-over .js-list-sync').click();
  const form = page.locator('.js-github-sync');
  await form.locator('[name=project]').fill('Example/Project/12');
  const preview = form.locator('.js-github-preview');
  await preview.click();
  const rows = form.locator('.js-github-results p');
  await expect(rows).toHaveText(['#7 <b>literal</b>', '#8 Second page']);
  expect(calls.map(call => call.path)).toEqual([
    '/repos/example/project/milestones/12',
    '/repos/example/project/issues?state=all&per_page=100&page=1&milestone=12',
    '/repos/example/project/issues?state=all&per_page=100&page=2&milestone=12',
  ]);
  expect(calls.every(call => !call.cookie && !call.referrer)).toBe(true);
  wrong = true;
  await preview.click();
  await expect(form.locator('[role=alert]')).toBeVisible();
  await expect(rows).toHaveCount(0);
  expect(db.findOne('lists', { _id: list }).syncSource).toBeUndefined();
});

test('List Sync popup imports an open GitHub issue once and preserves local edits', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const form = page.locator('.js-github-sync');
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
  }
  await page.route('https://api.github.com/**', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': '*' },
    json: [{ number: 42, title: 'Review', body: 'Details', state: 'open' },
      { number: 41, title: 'Resolved', state: 'closed' }],
  }));
  try {
    await open();
    await form.locator('[name=project]').fill('example/project');
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    for (const title of ['Review', 'Edited locally']) {
      await open();
      await form.locator('.js-github-preview').click();
      const add = form.locator('.js-import-github-issue');
      await expect(add).toHaveCount(1);
      await Promise.all([page.waitForEvent('load'), add.click()]);
      const cards = db.find('cards', { listId: list, syncExternalId: '42' });
      expect(cards).toHaveLength(1);
      const description = 'Details\n\nSource: #42 https://github.com/example/project/issues/42';
      expect(cards[0]).toMatchObject({ title, description, syncSourceType: 'github',
        syncSourceKey: JSON.stringify(['github', 'https://api.github.com', 'example/project']),
        syncLastSource: { title: 'Review', description } });
      db.updateOne('cards', { _id: cards[0]._id }, { $set: { title: 'Edited locally' } });
    }
    await open();
    await form.locator('.js-github-preview').click();
    const add = form.locator('.js-import-github-issue');
    await expect(add).toBeVisible();
    db.updateOne('lists', { _id: list }, { $set: { syncRevision: 'changed-since-preview' } });
    const [response] = await Promise.all([
      page.waitForResponse(r => r.url().endsWith('/lists/github-issue')), add.click(),
    ]);
    expect(response.status()).toBe(409);
    await expect(form.locator('[role=alert]')).toBeVisible();
    expect(db.find('cards', { listId: list, syncExternalId: '42' })).toHaveLength(1);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup resumes a public GitHub batch after a lost response', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const form = page.locator('.js-github-sync');
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
  }
  await page.route('https://api.github.com/**', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': '*' },
    json: [1, 2, 3, 4].map(number => ({ number, title: 'Issue ' + number, state: number === 4 ? 'closed' : 'open' })),
  }));
  const requests = [];
  await page.route('**/lists/github-issue', async route => {
    requests.push(new URLSearchParams(route.request().postData()).get('number'));
    if (requests.length === 2) {
      await route.fetch();
      await route.abort();
    } else await route.continue();
  });
  const cards = () => db.find('cards', { listId: list }).filter(card => card.syncSourceType === 'github');
  try {
    await open();
    await form.locator('[name=project]').fill('example/project');
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    await open();
    await form.locator('.js-github-preview').click();
    const bulk = form.locator('.js-import-github-all');
    await expect(bulk).toHaveValue(/\(3\)$/);
    await bulk.click();
    await expect(form.locator('[role=alert]')).toContainText('#2');
    expect(cards()).toHaveLength(2);
    const second = cards().find(card => card.syncExternalId === '2');
    db.updateOne('cards', { _id: second._id }, { $set: { title: 'Edited locally' } });
    await expect(bulk).toHaveValue(/\(2\)$/);
    await Promise.all([page.waitForEvent('load'), bulk.click()]);
    expect(requests).toEqual(['1', '2', '2', '3']);
    expect(cards().map(card => card.syncExternalId).sort()).toEqual(['1', '2', '3']);
    expect(db.findOne('cards', { _id: second._id }).title).toBe('Edited locally');
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup merges GitHub edits and rejects competing changes atomically', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const form = page.locator('.js-github-sync');
  const issue = { number: 73, title: 'Initial', body: 'Original', state: 'open' };
  const footer = '\n\nSource: #73 https://github.com/example/project/issues/73';
  const read = () => db.findOne('cards', { listId: list, syncExternalId: '73' });
  await page.route('https://api.github.com/**', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': '*' }, json: [issue],
  }));
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
  }
  async function apply() {
    await open();
    await form.locator('.js-github-preview').click();
    await Promise.all([page.waitForEvent('load'), form.locator('.js-import-github-issue').click()]);
  }
  try {
    await open();
    await form.locator('[name=project]').fill('example/project');
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    await apply();
    const id = read()._id;
    issue.title = 'Revised';
    await apply();
    expect(read()).toMatchObject({ _id: id, title: 'Revised', syncLastSource: { title: 'Revised' } });
    db.updateOne('cards', { _id: id }, { $set: { title: 'Local' } });
    issue.body = 'Updated';
    await apply();
    const merged = read();
    expect(merged).toMatchObject({ _id: id, title: 'Local', description: 'Updated' + footer,
      syncLastSource: { title: 'Revised', description: 'Updated' + footer } });
    issue.title = 'Competing';
    issue.body = 'Must not apply';
    await open();
    await form.locator('.js-github-preview').click();
    const [response] = await Promise.all([
      page.waitForResponse(r => r.url().endsWith('/lists/github-issue')),
      form.locator('.js-import-github-issue').click(),
    ]);
    expect(response.status()).toBe(409);
    await expect(form.locator('[role=alert]')).toBeVisible();
    expect(read()).toEqual(merged);
    const conflict = form.locator('.js-github-conflict');
    await expect(conflict).toContainText('Competing');
    await conflict.locator('[name=titleChoice][value=source]').check();
    db.updateOne('cards', { _id: id }, { $set: { title: 'Newer', description: 'Local body' } });
    const [stale] = await Promise.all([
      page.waitForResponse(r => r.url().endsWith('/lists/github-issue')),
      conflict.locator('[type=button]').click(),
    ]);
    expect(stale.status()).toBe(409);
    expect(read().title).toBe('Newer');
    await form.locator('.js-import-github-issue').click();
    await expect(conflict).toContainText('Newer');
    await conflict.locator('[name=titleChoice][value=local]').check();
    await expect(conflict.locator('[type=button]')).toBeDisabled();
    await conflict.locator('[name=descriptionChoice][value=source]').check();
    await Promise.all([page.waitForEvent('load'), conflict.locator('[type=button]').click()]);
    expect(read()).toMatchObject({ title: 'Newer', description: 'Must not apply' + footer,
      syncLastSource: { title: 'Competing', description: 'Must not apply' + footer } });
    await apply();
    expect(read().title).toBe('Newer');
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup detaches only the reviewed GitHub duplicate', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const form = page.locator('.js-github-sync');
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
  }
  await page.route('https://api.github.com/**', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': '*' },
    json: [{ number: 31, title: 'Linked', body: 'Source', state: 'open' }],
  }));
  try {
    await open();
    await form.locator('[name=project]').fill('example/project');
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    await open();
    await form.locator('.js-github-preview').click();
    const add = form.locator('.js-import-github-issue');
    await Promise.all([page.waitForEvent('load'), add.click()]);
    const original = db.findOne('cards', { listId: list, syncExternalId: '31' });
    const id = db.uid('duplicate');
    db.insertOne('cards', { ...original, _id: id, title: 'Local copy', description: 'Preserve me', cardNumber: 998 });
    await open();
    await form.locator('.js-github-preview').click();
    await add.click();
    const panel = form.locator('.js-github-conflict');
    const select = panel.locator('[name=detach][value="' + id + '"]');
    const apply = panel.locator('[type=button]');
    await expect(panel).toContainText('Linked');
    await expect(apply).toBeDisabled();
    await select.check();
    db.updateOne('cards', { _id: id }, { $set: { title: 'Renamed' } });
    const [stale] = await Promise.all([
      page.waitForResponse(r => r.url().endsWith('/lists/github-issue')), apply.click(),
    ]);
    expect(stale.status()).toBe(409);
    expect(db.find('cards', { listId: list, syncExternalId: '31' })).toHaveLength(2);
    await add.click();
    await expect(panel).toContainText('Renamed');
    await select.check();
    await Promise.all([page.waitForEvent('load'), apply.click()]);
    const local = db.findOne('cards', { _id: id });
    expect(local).toMatchObject({ title: 'Renamed', description: 'Preserve me', listId: list });
    for (const field of ['syncExternalId', 'syncSourceKey', 'syncSourceType', 'syncLastSource']) {
      expect(local).not.toHaveProperty(field);
    }
    expect(db.find('cards', { listId: list, syncExternalId: '31' })).toEqual([original]);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup maps optional GitHub milestones to Scrum releases and preserves local planning', async ({ boardPage: page, board }) => {
  const { boardId, listIds: [list] } = board;
  const form = page.locator('.js-github-sync');
  const issue = { number: 91, title: 'Ship', state: 'open', milestone: { id: 123, title: 'Launch', state: 'open',
    description: 'First release – Suomi', due_on: '2027-03-10T12:30:00+02:00', closed_at: '2027-03-01T10:00:00Z' } };
  const read = () => db.findOne('cards', { listId: list, syncExternalId: '91' });
  await page.route('https://api.github.com/**', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': '*' }, json: [issue],
  }));
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
  }
  async function sync() {
    await open();
    await expect(form.locator('[name=releases]')).toBeChecked();
    await form.locator('.js-github-preview').click();
    await Promise.all([page.waitForEvent('load'), form.locator('.js-import-github-issue').click()]);
  }
  try {
    await open();
    await form.locator('[name=project]').fill('example/project');
    await expect(form.locator('[name=releases]')).not.toBeChecked();
    await form.locator('[name=releases]').check();
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    await sync();
    expect(read().scrum?.releaseId).toBeFalsy();
    db.updateOne('boards', { _id: boardId }, { $set: { scrum: { enabled: true } } });
    await page.reload();
    await sync();
    const id = 'sync-release-' + require('node:crypto').createHash('sha256')
      .update(JSON.stringify([boardId, 'release', 'github', 'https://api.github.com', '123'])).digest('hex').slice(0, 24);
    expect(read().scrum.releaseIds).toEqual([id]);
    const release = db.findOne('scrumReleases', { _id: id });
    expect(release).toMatchObject({ boardId, name: 'Launch', state: 'planned', notes: 'First release – Suomi' });
    expect(new Date(release.plannedEnd).toISOString()).toBe('2027-03-10T10:30:00.000Z');
    expect(release.releasedAt).toBeUndefined();
    db.updateOne('scrumReleases', { _id: id }, { $set: { notes: 'Local notes' } });
    db.insertOne('scrumReleases', { _id: 'local-' + boardId, boardId, name: 'Local', state: 'planned' });
    db.updateOne('cards', { _id: read()._id }, { $set: { 'scrum.releaseIds': [id, 'local-' + boardId] } });
    await sync();
    expect(db.find('scrumReleases', { boardId })).toHaveLength(2);
    issue.milestone = null;
    await sync();
    expect(read().scrum.releaseIds).toEqual(['local-' + boardId]);
    expect(read().syncLastSource.releases).toEqual([]);
    issue.number = 92;
    issue.milestone = { id: 123, title: 'Launch', state: 'open' };
    await sync();
    const second = db.findOne('cards', { listId: list, syncExternalId: '92' });
    expect(second.scrum.releaseIds).toEqual([id]);
    expect(second.syncLastSource.releases).toEqual([id]);
    expect(db.find('scrumReleases', { boardId })).toHaveLength(2);
    expect(db.findOne('scrumReleases', { _id: id }).notes).toBe('Local notes');
    issue.milestone = { id: 124, title: 'Closed', state: 'closed', due_on: '2027-02-30', closed_at: '2027-03-04T11:00:00.123Z' };
    await sync();
    const closed = db.findOne('scrumReleases', { boardId, name: 'Closed' });
    expect(closed.state).toBe('released');
    expect(closed.plannedEnd).toBeUndefined();
    expect(new Date(closed.releasedAt).toISOString()).toBe('2027-03-04T11:00:00.123Z');
    issue.milestone = { id: 125, title: 'Fallback', state: 'closed', due_on: '2027-04-03', closed_at: 'invalid' };
    await sync();
    const fallback = db.findOne('scrumReleases', { boardId, name: 'Fallback' });
    expect(new Date(fallback.releasedAt).toISOString()).toBe('2027-04-03T00:00:00.000Z');
    expect(fallback.plannedEnd).toEqual(fallback.releasedAt);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
    db.deleteMany('scrumReleases', { boardId });
  }
});

test('List Sync popup maps public GitHub assignees to unique verified board members', async ({ boardPage: page, board, user, user2 }) => {
  const { boardId, listIds: [list] } = board;
  const form = page.locator('.js-github-sync');
  const issue = { number: 44, title: 'Review', state: 'open', assignees: [{ id: 21 }] };
  const profile = { id: 21, email: 'Review@Example.org' };
  const read = () => db.findOne('cards', { listId: list, syncExternalId: '44' });
  await page.route('https://api.github.com/**', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': '*' },
    json: route.request().url().endsWith('/user/21') ? profile : [issue],
  }));
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
  }
  async function sync() {
    await open();
    await expect(form.locator('[name=people]')).toBeChecked();
    await form.locator('.js-github-preview').click();
    await Promise.all([page.waitForEvent('load'), form.locator('.js-import-github-issue').click()]);
  }
  try {
    db.updateOne('boards', { _id: boardId }, { $push: { members: { userId: user2.id, isActive: true, isAdmin: false } } });
    db.updateOne('users', { _id: user.id }, { $set: { emails: [{ address: 'review@example.org', verified: true }] } });
    await open();
    await form.locator('[name=project]').fill('example/project');
    await expect(form.locator('[name=people]')).not.toBeChecked();
    await form.locator('[name=people]').check();
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    await sync();
    expect(read()).toMatchObject({ members: [user.id], repositorySyncedMemberIds: [user.id] });
    db.updateOne('cards', { _id: read()._id }, { $push: { members: user2.id } });
    profile.email = null;
    await sync();
    expect(read().members).toEqual([user.id, user2.id]);
    issue.assignees = [];
    await sync();
    expect(read()).toMatchObject({ members: [user2.id], repositorySyncedMemberIds: [] });
    issue.assignees = [{ id: 21 }];
    profile.email = 'review@example.org';
    db.updateOne('users', { _id: user2.id }, { $set: { emails: [{ address: profile.email, verified: true }] } });
    await sync();
    expect(read().members).toEqual([user2.id]);
    db.updateOne('users', { _id: user2.id }, { $set: { emails: [{ address: profile.email, verified: false }] } });
    await sync();
    expect(read()).toMatchObject({ members: [user2.id, user.id], repositorySyncedMemberIds: [user.id] });
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup imports public GitLab milestones by nested project path and issue IID', async ({ boardPage: page, board, user }) => {
  const { boardId, listIds: [list] } = board;
  const form = page.locator('.js-github-sync');
  const issue = { id: 501, iid: 17, state: 'opened', title: 'Review', description: 'Public',
    confidential: false, milestone: { id: 81, title: 'First', state: 'active', due_date: '2027-01-03' },
    assignees: [{ id: 22 }] };
  await page.route('https://gitlab.com/**', route => {
    const path = new URL(route.request().url()).pathname;
    const json = path === '/api/v4/projects/42/issues' ? [{ ...issue, milestone: null, iid: 29 }]
      : path === '/api/v4/users/22' ? { id: 22, public_email: 'gitlab@example.org' }
      : path === '/api/v4/projects/group%2Fteam%2Fproject/milestones/81/issues'
        ? [issue, { ...issue, iid: 18, confidential: true, title: 'Private' }] : [];
    return route.fulfill({ json, headers: { 'Access-Control-Allow-Origin': '*' } });
  });
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
  }
  try {
    db.updateOne('boards', { _id: boardId }, { $set: { scrum: { enabled: true } } });
    db.updateOne('users', { _id: user.id }, { $set: { emails: [{ address: 'gitlab@example.org', verified: true }] } });
    await open();
    await form.locator('[name=provider]').selectOption('gitlab');
    const project = form.locator('[name=project]');
    await project.fill('group/../project');
    await form.locator('button').click();
    await expect(form.locator('[role=alert]')).toBeVisible();
    await project.fill('group/team/project@81');
    await form.locator('[name=people]').check();
    await form.locator('[name=releases]').check();
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    expect(db.findOne('lists', { _id: list }).syncSource).toMatchObject({
      type: 'gitlab', projectKey: 'group/team/project', url: 'https://gitlab.com', filterId: '81',
    });
    await open();
    await expect(form.locator('[name=provider]')).toHaveValue('gitlab');
    await form.locator('.js-github-preview').click();
    await expect(form.locator('.js-github-results p')).toHaveText(['#17 Review']);
    await Promise.all([page.waitForEvent('load'), form.locator('.js-import-github-issue').click()]);
    const card = db.findOne('cards', { listId: list, syncExternalId: '17' });
    expect(card).toMatchObject({ title: 'Review', syncSourceType: 'gitlab', members: [user.id],
      description: 'Public\n\nSource: #17 https://gitlab.com/group/team/project/-/issues/17',
      syncSourceKey: JSON.stringify(['gitlab', 'https://gitlab.com', 'group/team/project']) });
    expect(db.findOne('scrumReleases', { _id: card.scrum.releaseId })).toMatchObject({
      provenance: { system: 'gitlab', projectId: 'https://gitlab.com', recordId: '81' },
    });
    await open();
    await project.fill('42');
    await form.locator('[name=filterId]').fill('');
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    await open();
    await form.locator('.js-github-preview').click();
    await Promise.all([page.waitForEvent('load'), form.locator('.js-import-github-issue').click()]);
    expect(db.findOne('cards', { listId: list, syncExternalId: '29' })).toMatchObject({
      description: 'Public\n\nSource: #29 https://gitlab.com/api/v4/projects/42/issues/29',
      syncSourceKey: JSON.stringify(['gitlab', 'https://gitlab.com', '42']),
    });
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
    db.deleteMany('scrumReleases', { boardId });
  }
});

for (const [provider, origin] of [['forgejo', 'https://codeberg.org'], ['gitea', 'https://gitea.com']]) {
  test('List Sync popup imports public issues by milestone ID from ' + provider, async ({ boardPage: page, board, user }) => {
    const { boardId, listIds: [list] } = board;
    const form = page.locator('.js-github-sync');
    const issue = { id: 501, number: 17, state: 'open', title: 'Review', body: 'Public',
      milestone: { id: 81, title: 'First', state: 'open', due_on: '2027-01-03' },
      assignees: [{ id: 22, login: 'alex' }] };
    await page.route(origin + '/**', route => {
      const path = new URL(route.request().url()).pathname;
      const json = path === '/api/v1/users/alex' ? { id: 22, email: 'alex@example.org' }
        : path === '/api/v1/repos/team/project/milestones/81' ? issue.milestone
        : path === '/api/v1/repos/team/project/issues' ? [issue,
          { ...issue, number: 18, milestone: { id: 82, title: 'First' } },
          { ...issue, number: 19, pull_request: {} }] : [];
      return route.fulfill({ json, headers: { 'Access-Control-Allow-Origin': '*' } });
    });
    async function open() {
      await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
      await page.locator('.js-pop-over .js-list-sync').click();
    }
    try {
      db.updateOne('boards', { _id: boardId }, { $set: { scrum: { enabled: true } } });
      db.updateOne('users', { _id: user.id }, { $set: { emails: [{ address: 'alex@example.org', verified: true }] } });
      await open();
      await form.locator('[name=provider]').selectOption(provider);
      const project = form.locator('[name=project]');
      await project.fill('group/../project');
      await form.locator('button').click();
      await expect(form.locator('[role=alert]')).toBeVisible();
      await project.fill(provider === 'forgejo' ? 'team/project@81' : 'team/project/81');
      await form.locator('.js-github-preview').click();
      await expect(form.locator('.js-github-results p')).toHaveText(['#17 Review']);
      await form.locator('[name=people]').check();
      await form.locator('[name=releases]').check();
      await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
      expect(db.findOne('lists', { _id: list }).syncSource).toMatchObject({
        type: provider, projectKey: 'team/project', url: origin, filterId: '81',
      });
      await open();
      await expect(form.locator('[name=provider]')).toHaveValue(provider);
      await form.locator('.js-github-preview').click();
      await expect(form.locator('.js-github-results p')).toHaveText(['#17 Review']);
      await Promise.all([page.waitForEvent('load'), form.locator('.js-import-github-issue').click()]);
      const card = db.findOne('cards', { listId: list, syncExternalId: '17' });
      expect(card).toMatchObject({ title: 'Review', syncSourceType: provider, members: [user.id],
        description: 'Public\n\nSource: #17 ' + origin + '/team/project/issues/17',
        syncSourceKey: JSON.stringify([provider, origin, 'team/project']) });
      expect(db.findOne('scrumReleases', { _id: card.scrum.releaseId })).toMatchObject({
        provenance: { system: provider, projectId: origin, recordId: '81' },
      });
    } finally {
      db.deleteMany('listSyncCredentials', { listId: list });
      db.deleteMany('scrumReleases', { boardId });
    }
  });
}

test('List Sync popup and setListSyncSource share a revision-safe disconnect', async ({ boardPage: page, board, user }) => {
  const [list] = board.listIds;
  const read = () => db.findOne('lists', { _id: list });
  const call = async (...args) => (await page.request.post('/_methods/setListSyncSource', { data: [list, ...args] })).json();
  const source = { type: 'github', projectKey: 'owner/project' };
  const save = () => db.updateOne('lists', { _id: list }, {
    $set: { syncSource: source, syncRevision: 'version-one' },
  });
  const cards = () => db.find('cards', { listId: list }).map(card => card._id).sort();
  const before = cards();
  save();
  expect(await call()).toMatchObject({ error: 'Match.Error' });
  expect(await call(false)).toMatchObject({ error: 'Match.Error' });
  expect(read().syncSource).toEqual(source);
  expect(await call(null)).toEqual({ result: { cleared: true } });
  expect(read().syncSource).toBeUndefined();
  const revision = read().syncRevision;
  expect(revision).toBeTruthy();
  expect(revision).not.toBe('version-one');
  expect(await call(null)).toEqual({ result: { cleared: true } });
  expect(read().syncRevision).toBe(revision);
  expect(cards()).toEqual(before);
  save();
  db.updateOne('boards', { _id: board.boardId }, { $set: {
    members: [{ userId: user.id, isActive: true, isAdmin: false }],
  } });
  expect(await call(null)).toMatchObject({ error: 'not-authorized' });
  expect(read().syncSource).toEqual(source);
});

test('List Sync popup edits setListSyncSource public repository settings', async ({ boardPage: page, board, user }) => {
  const [list] = board.listIds;
  const read = () => db.findOne('lists', { _id: list });
  const call = async config => (await page.request.post('/_methods/setListSyncSource', { data: [list, config] })).json();
  const form = page.locator('.js-github-sync');
  try {
    for (const [type, url] of [['github', 'https://api.github.com'], ['gitlab', 'https://gitlab.com'],
      ['forgejo', 'https://codeberg.org'], ['gitea', 'https://gitea.com']]) {
      const config = { type, url, projectKey: 'team/project', filterId: '23', enabled: false,
        fields: ['title', 'description', 'releases', 'repositoryPeople'] };
      expect(await call(config)).toEqual({ result: { ok: true } });
      const { syncSource, syncRevision } = read();
      expect(syncSource).toMatchObject({ ...config, publicRepository: true });
      expect(db.findOne('listSyncCredentials', { _id: syncRevision })).toMatchObject({
        runAsUserId: user.id, listId: list, sourceKey: JSON.stringify([type, url, 'team/project']),
      });
      for (const patch of [{ token: 'invalid\nheader' }, { url: 'https://example.org' }, { fields: ['description'] },
        { writeBack: true }, { enabled: 'true' }, { projectKey: '../repo' }]) {
        expect(await call({ ...config, ...patch })).toMatchObject({ error: 'invalid-sync-source' });
      }
      expect(read().syncRevision).toBe(syncRevision);
      expect(await call({ ...config, enabled: true })).toEqual({ result: { ok: true } });
      expect(read().syncRevision).not.toBe(syncRevision);
      await page.reload();
      await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
      await page.locator('.js-pop-over .js-list-sync').click();
      await expect(form.locator('[name=provider]')).toHaveValue(type);
      await expect(form.locator('[name=enabled]')).toBeChecked();
      await expect(form.locator('[name=people]')).toBeChecked();
      await expect(form.locator('[name=releases]')).toBeChecked();
      await form.locator('[name=filterId]').fill('32');
      await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
      expect(read().syncSource.filterId).toBe('32');
      expect(await call(null)).toEqual({ result: { cleared: true } });
    }
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup can update linked cards while skipping new issues', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const form = page.locator('.js-github-sync');
  const create = form.locator('[name=createCards]');
  const config = { type: 'github', projectKey: 'example/project' };
  const issues = [{ number: 31, title: 'Original', state: 'open' }];
  await page.route('https://api.github.com/**', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': '*' }, json: issues,
  }));
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
  }
  async function save(button) {
    await Promise.all([page.waitForEvent('load'), button.click()]);
  }
  try {
    await open();
    await expect(create).toBeChecked();
    await form.locator('[name=project]').fill(config.projectKey);
    await save(form.locator('button'));
    await open();
    await form.locator('.js-github-preview').click();
    await save(form.locator('.js-import-github-issue'));
    const card = db.findOne('cards', { listId: list, syncExternalId: '31' });
    issues[0].title = 'Revised';
    issues.unshift({ number: 32, title: 'New issue', state: 'open' });
    const result = await page.request.post('/_methods/setListSyncSource', { data: [list, { ...config, createCards: false }] });
    expect(await result.json()).toEqual({ result: { ok: true } });
    await page.reload();
    await open();
    await expect(create).not.toBeChecked();
    await form.locator('.js-github-preview').click();
    await save(form.locator('.js-import-github-all'));
    expect(db.find('cards', { listId: list, syncExternalId: '32' })).toHaveLength(0);
    expect(db.findOne('cards', { _id: card._id }).title).toBe('Revised');
    await open();
    await create.check();
    await save(form.locator('button'));
    expect(db.findOne('lists', { _id: list }).syncSource.createCards).toBe(true);
    await open();
    await form.locator('.js-github-preview').click();
    await save(form.locator('.js-import-github-all'));
    expect(db.find('cards', { listId: list, syncExternalId: '32' })).toHaveLength(1);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup archives closed issues only when enabled and protects active subcards', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const form = page.locator('.js-github-sync');
  const archive = form.locator('[name=archiveCards]');
  const issue = { number: 31, title: 'Linked', state: 'open' };
  const child = db.findOne('cards', { listId: list });
  await page.route('https://api.github.com/**', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': '*' }, json: [issue],
  }));
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
  }
  async function save(button) {
    await Promise.all([page.waitForEvent('load'), button.click()]);
  }
  try {
    await open();
    await expect(archive).not.toBeChecked();
    await form.locator('[name=project]').fill('example/project');
    await save(form.locator('button'));
    await open();
    const preview = form.locator('.js-github-preview');
    const action = form.locator('.js-import-github-issue');
    await preview.click();
    await save(action);
    const read = () => db.findOne('cards', { listId: list, syncExternalId: '31' });
    issue.state = 'closed';
    await open();
    await preview.click();
    await expect(form.locator('.js-github-results p')).toHaveText('#31 Linked');
    await expect(action).toHaveCount(0);
    expect(read()).not.toHaveProperty('syncIssueState');
    const status = form.locator('[name=syncState]');
    await expect(status).not.toBeChecked();
    await status.check();
    await save(form.locator('button'));
    await open();
    await expect(status).toBeChecked();
    await preview.click();
    await expect(form.locator('.js-github-results p')).toContainText('#31 Linked (Closed)');
    await save(action);
    expect(read().syncIssueState).toBe('closed');
    expect(read().archived).not.toBe(true);
    issue.state = 'open';
    await open();
    await preview.click();
    await save(action);
    expect(read().syncIssueState).toBe('open');
    issue.state = 'closed';
    await open();
    await archive.check();
    await save(form.locator('button'));
    await open();
    await expect(archive).toBeChecked();
    await preview.click();
    await expect(action).toHaveValue(/Archive #31$/);
    db.updateOne('cards', { _id: child._id }, { $set: { parentId: read()._id } });
    await action.click();
    await expect(form.locator('[role=alert]')).toBeVisible();
    expect(read().archived).not.toBe(true);
    db.updateOne('cards', { _id: child._id }, { $unset: { parentId: '' } });
    await save(action);
    expect(read().archived).toBe(true);
    expect(read().syncIssueState).toBe('closed');
    const stamp = read().archivedAt;
    expect(stamp).toBeTruthy();
    await open();
    await preview.click();
    await save(action);
    expect(read().archivedAt).toEqual(stamp);
    expect(db.find('activities', { cardId: read()._id, activityType: 'archivedCard' })).toHaveLength(1);
    const id = read()._id;
    expect(read().syncArchivedFromSourceAt).toEqual(stamp);
    issue.state = 'open';
    issue.title = 'Reopened';
    await open();
    await preview.click();
    await save(action);
    expect(read()).toMatchObject({ _id: id, archived: false, title: 'Reopened', syncIssueState: 'open' });
    expect(read()).not.toHaveProperty('archivedAt');
    expect(read()).not.toHaveProperty('syncArchivedFromSourceAt');
    db.updateOne('cards', { _id: id }, { $set: { archived: true, archivedAt: new Date(1700000000000),
      syncArchivedFromSourceAt: new Date(1600000000000) } });
    issue.title = 'Do not overwrite';
    await open();
    await preview.click();
    await save(action);
    expect(read()).toMatchObject({ _id: id, archived: true, title: 'Reopened' });
    expect(db.find('activities', { cardId: id, activityType: 'restoredCard' })).toHaveLength(1);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup repository credential status follows source, revision and incarnation', async ({ boardPage: page, board, user }) => {
  const [list] = board.listIds;
  const call = async (name, ...args) => (await page.request.post('/_methods/' + name, { data: [list, ...args] })).json();
  const status = () => call('hasListSyncCredential');
  const sourceKey = JSON.stringify(['forgejo', 'https://codeberg.org', 'team.name/project']);
  try {
    expect(await status()).toEqual({ result: false });
    expect(await call('setListSyncSource', { type: 'forgejo', projectKey: '../project@5' })).toHaveProperty('error');
    expect(await call('setListSyncSource', { type: 'forgejo', projectKey: 'team.name/project@5' })).toEqual({ result: { ok: true } });
    const { syncSource, syncRevision } = db.findOne('lists', { _id: list });
    expect(syncSource).toMatchObject({ projectKey: 'team.name/project', filterId: '5' });
    expect(await status()).toEqual({ result: false });
    const set = patch => db.updateOne('listSyncCredentials', { _id: syncRevision }, { $set: patch });
    set({ token: 'test-only' });
    expect(await status()).toEqual({ result: true });
    set({ sourceKey: 'other' });
    expect(await status()).toEqual({ result: false });
    set({ sourceKey, configurationId: 'stale' });
    expect(await status()).toEqual({ result: false });
    set({ configurationId: syncRevision, incarnation: 'other' });
    expect(await status()).toEqual({ result: false });
    db.updateOne('lists', { _id: list }, { $unset: { syncRevision: '', syncCredentialIncarnation: '' } });
    expect(await status()).toEqual({ result: false });
    db.updateOne('listSyncCredentials', { _id: syncRevision }, { $unset: { configurationId: '', incarnation: '' } });
    expect(await status()).toEqual({ result: true });
    db.updateOne('boards', { _id: board.boardId }, { $set: {
      members: [{ userId: user.id, isActive: true, isAdmin: false, isReadOnly: true }],
    } });
    expect(await status()).toMatchObject({ error: 'not-authorized' });
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup keeps repository tokens private and scoped across revisions', async ({ boardPage: page, board, user }) => {
  const [list] = board.listIds;
  const call = async (name, ...args) => (await page.request.post('/_methods/' + name, { data: [list, ...args] })).json();
  const save = patch => call('setListSyncSource', { type: 'github', projectKey: 'example/project', ...patch });
  const read = () => db.findOne('lists', { _id: list });
  const active = () => db.findOne('listSyncCredentials', { _id: read().syncRevision });
  const token = 'synthetic-only-token';
  try {
    expect(await save({ token, username: 'test-account' })).toEqual({ result: { ok: true } });
    expect(await call('hasListSyncCredential')).toEqual({ result: true });
    const first = read();
    expect(first.syncSource.publicRepository).toBe(false);
    expect(JSON.stringify(first)).not.toContain(token);
    expect(active()).toMatchObject({ token, username: 'test-account', runAsUserId: user.id });
    await page.reload();
    expect(await page.content()).not.toContain(token);
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await expect(page.locator('.js-github-sync')).toBeHidden();
    expect(await save({ token: null, filterId: '4' })).toEqual({ result: { ok: true } });
    expect(read().syncRevision).not.toBe(first.syncRevision);
    expect(active()).toMatchObject({ token, username: 'test-account' });
    expect(await save({ token: 'replacement' })).toEqual({ result: { ok: true } });
    expect(active().token).toBe('replacement');
    db.updateOne('listSyncCredentials', { _id: read().syncRevision }, { $set: { incarnation: 'other' } });
    expect(await save({})).toMatchObject({ error: 'sync-config-changed' });
    expect(await save({ projectKey: 'example/other' })).toEqual({ result: { ok: true } });
    expect(active()).not.toHaveProperty('token');
    expect(await call('hasListSyncCredential')).toEqual({ result: false });
    expect(await save({})).toEqual({ result: { ok: true } });
    expect(active()).not.toHaveProperty('token');
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup removes only the outgoing credential on save and disconnect', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const revision = () => db.findOne('lists', { _id: list }).syncRevision;
  const credential = id => db.find('listSyncCredentials', { _id: id });
  const call = async config => (await page.request.post('/_methods/setListSyncSource', { data: [list, config] })).json();
  const source = { type: 'github', projectKey: 'example/project', token: 'synthetic-only' };
  try {
    expect(await call(source)).toEqual({ result: { ok: true } });
    const first = revision();
    const staged = db.uid('staged');
    db.insertOne('listSyncCredentials', { ...credential(first)[0], _id: staged, configurationId: staged });
    expect(await call({ ...source, token: null, filterId: '4' })).toEqual({ result: { ok: true } });
    const second = revision();
    expect(credential(first)).toHaveLength(0);
    expect(credential(second)[0].token).toBe(source.token);
    const stale = await page.evaluate(async ({ boardId, list, first }) => (await fetch('/b/' + boardId + '/lists/stop-sync', {
      method: 'POST', body: new URLSearchParams({ list, revision: first }),
    })).status, { boardId: board.boardId, list, first });
    expect(stale).toBe(409);
    expect(credential(second)).toHaveLength(1);
    expect(await call(null)).toEqual({ result: { cleared: true } });
    expect(credential(second)).toHaveLength(0);
    // A scheduled sweep can retire an abandoned version only after fencing saves.
    if (!credential(staged).length) expect(db.findOne('lists', { _id: list }).syncCredentialFence).toBeTruthy();
    expect(await call(source)).toEqual({ result: { ok: true } });
    const third = revision();
    const fence = db.findOne('lists', { _id: list }).syncCredentialFence;
    db.updateOne('listSyncCredentials', { _id: third }, { $set: { incarnation: 'different-life' } });
    expect(await call(null)).toEqual({ result: { cleared: true } });
    if (!credential(third).length) expect(db.findOne('lists', { _id: list }).syncCredentialFence).not.toBe(fence);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync maintenance removes abandoned and orphaned versions while retaining current and legacy credentials', async ({ boardPage: page, board }) => {
  test.setTimeout(155000);
  const [list, legacy] = board.listIds;
  const orphan = db.uid('missing-list');
  const current = db.uid('current');
  const old = db.uid('old');
  const gone = db.uid('gone');
  const original = db.uid('legacy');
  const source = { type: 'github', projectKey: 'example/project' };
  const lookup = id => db.find('listSyncCredentials', { _id: id });
  try {
    db.updateOne('lists', { _id: list }, { $set: { syncSource: source, syncRevision: current, syncCredentialGeneration: 7 } });
    db.updateOne('lists', { _id: legacy }, { $set: { syncSource: source }, $unset: { syncRevision: '' } });
    for (const [id, listId] of [[current, list], [old, list], [gone, orphan], [original, legacy]]) {
      db.insertOne('listSyncCredentials', { _id: id, listId, token: 'synthetic-only',
        ...(id === original ? {} : { configurationId: id }) });
    }
    await expect.poll(() => lookup(old).length + lookup(gone).length, { timeout: 140000, intervals: [2000] }).toBe(0);
    expect(lookup(current)).toHaveLength(1);
    expect(lookup(original)).toHaveLength(1);
    const saved = db.findOne('lists', { _id: list });
    expect(saved.syncCredentialGeneration).toBeGreaterThan(7);
    expect(saved.syncCredentialFence).toBeTruthy();
    expect(saved.syncRevision).toBe(current);
    expect((await page.request.post('/_methods/setListSyncSource', { data: [list, null] })).ok()).toBe(true);
  } finally {
    for (const id of [current, old, gone, original]) db.deleteMany('listSyncCredentials', { _id: id });
  }
});

test('List Sync popup previews saved repository pages without browser credentials', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const token = 'synthetic-only-token';
  try {
    const saved = await page.request.post('/_methods/setListSyncSource', { data: [list, {
      type: 'github', projectKey: 'example/project', token,
    }] });
    expect(saved.ok()).toBe(true);
    const revision = db.findOne('lists', { _id: list }).syncRevision;
    db.updateOne('listSyncCredentials', { _id: revision }, { $set: { runAsUserId: 'different-user' } });
    for (const data of [[list, revision, 1], [list, 'stale', 1], [list, revision, 11]]) {
      const denied = await page.request.post('/_methods/repositoryIssuePage', { data });
      expect(denied.status()).toBe(400);
      expect(await denied.text()).not.toContain(token);
    }
    const calls = [];
    await page.route('**/_methods/repositoryIssuePage', route => {
      calls.push(route.request().postDataJSON());
      return route.fulfill({ json: { result: [{ number: 42, title: '<Private>' }, { number: 43, title: 'PR', pull_request: {} }] } });
    });
    await page.reload();
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await page.locator('.js-private-preview').click();
    await expect(page.locator('.js-private-results p')).toHaveText(['#42 <Private>']);
    expect(calls).toEqual([[list, revision, 1]]);
    expect(await page.content()).not.toContain(token);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup imports authenticated preview results only for the credential owner', async ({ boardPage: page, board, user }) => {
  const [list] = board.listIds;
  const token = 'synthetic-import-token';
  const issues = [{ number: 41, title: 'Review', body: 'From repository', state: 'open', assignees: [{ id: 21 }], syncAssigneeEmails: ['Review@Example.org'] },
    { number: 42, title: 'Follow up', state: 'open' }];
  const output = page.locator('.js-private-results');
  const read = () => db.find('cards', { listId: list, syncSourceType: 'github' });
  async function preview() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await page.locator('.js-private-preview').click();
    await expect(output.locator('p')).toHaveCount(2);
  }
  try {
    db.updateOne('users', { _id: user.id }, { $set: { emails: [{ address: 'review@example.org', verified: true }] } });
    const saved = await page.request.post('/_methods/setListSyncSource', { data: [list, {
      type: 'github', projectKey: 'example/project', token, syncComments: true, fields: ['title', 'description', 'repositoryPeople'],
    }] });
    expect(saved.ok()).toBe(true);
    const revision = db.findOne('lists', { _id: list }).syncRevision;
    const owner = runAsUserId => db.updateOne('listSyncCredentials', { _id: revision }, { $set: { runAsUserId } });
    const calls = [];
    async function deniedPage(rev, number) {
      const result = await page.request.post('/_methods/repositoryIssuePage', { data: [list, rev, 1, number] });
      expect(result.status()).toBe(400);
      expect(await result.text()).not.toContain(token);
    }
    await deniedPage(revision, '../41');
    await deniedPage('stale', '41');
    await page.route('**/_methods/repositoryIssuePage', route => {
      const args = route.request().postDataJSON();
      if (args.length === 3) return route.fulfill({ json: { result: issues } });
      calls.push(args);
      const result = args[3] === '41' ? [{ id: 33, user: { login: 'jo' }, body: 'Private discussion' }] : [];
      return route.fulfill({ json: { result } });
    });
    await page.reload();
    await preview();
    expect(read()).toHaveLength(0);
    owner('another-admin');
    await deniedPage(revision, '41');
    const reuse = await page.request.post('/_methods/setListSyncSource', { data: [list, {
      type: 'github', projectKey: 'example/project', token: null,
    }] });
    expect(await reuse.json()).toMatchObject({ error: 'sync-config-changed' });
    expect(db.findOne('lists', { _id: list }).syncRevision).toBe(revision);
    const bulk = output.locator('.js-import-github-all');
    const response = () => page.waitForResponse(r => r.url().endsWith('/lists/github-issue'));
    const [denied] = await Promise.all([response(), bulk.click()]);
    expect(denied.status()).toBe(403);
    expect(read()).toHaveLength(0);
    owner(user.id);
    const [accepted] = await Promise.all([response(), bulk.click()]);
    expect(accepted.status()).toBe(204);
    await expect.poll(() => read().length).toBe(2);
    expect(JSON.stringify(read())).not.toContain(token);
    const card = read().find(row => row.syncExternalId === '41');
    expect(card.description).toBe('From repository\n\nSource: #41 https://github.com/example/project/issues/41');
    expect(card.members).toEqual([user.id]);
    expect(calls).toContainEqual([list, revision, 1, '41']);
    expect(calls).toContainEqual([list, revision, 1, '42']);
    expect(db.findOne('card_comments', { cardId: card._id, syncCommentId: '33' }).text).toBe('jo: Private discussion');
    issues[0].syncAssigneeEmails = [''];
    issues[0].title = 'Revised';
    await page.reload();
    await preview();
    await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-issue').first().click()]);
    expect(read()).toHaveLength(2);
    expect(db.findOne('cards', { _id: card._id })).toMatchObject({ title: 'Revised', members: [user.id] });
    issues[0].assignees = [];
    issues[0].syncAssigneeEmails = [];
    await preview();
    await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-issue').first().click()]);
    expect(db.findOne('cards', { _id: card._id }).members).toEqual([]);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup reviews missing cards separately after an unfiltered complete snapshot', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const form = page.locator('.js-github-sync');
  const missing = form.locator('.js-archive-missing-issue');
  const issues = [{ number: 31, title: 'Review', state: 'open' }, { number: 32, title: 'Keep', state: 'open' }];
  let next = [];
  await page.route('https://api.github.com/**', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': '*' },
    json: route.request().url().endsWith('/milestones/5') ? { number: 5 } :
      new URL(route.request().url()).searchParams.get('page') === '2' ? next : issues,
  }));
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
  }
  async function preview() {
    await form.locator('.js-github-preview').click();
    await expect(form.locator('.js-github-preview')).toBeEnabled();
  }
  const read = number => db.findOne('cards', { listId: list, syncExternalId: number });
  try {
    await open();
    await form.locator('[name=project]').fill('example/project');
    await form.locator('[name=archiveCards]').check();
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    await open();
    await preview();
    await Promise.all([page.waitForEvent('load'), form.locator('.js-import-github-all').click()]);
    next = [issues.shift()];
    await open();
    await preview();
    await expect(missing).toHaveCount(0);
    next = [];
    await preview();
    await expect(missing).toHaveValue(/#31 · Review/);
    await expect(form.locator('.js-import-github-all')).toHaveCount(0);
    db.updateOne('cards', { _id: read('31')._id }, { $set: { title: 'Edited' } });
    await missing.click();
    await expect(form.locator('[role=alert]')).toBeVisible();
    expect(read('31').archived).not.toBe(true);
    await preview();
    await expect(missing).toHaveValue(/#31 · Edited/);
    await Promise.all([page.waitForEvent('load'), missing.click()]);
    expect(read('31').archived).toBe(true);
    expect(read('32').archived).not.toBe(true);
    await open();
    await form.locator('[name=filterId]').fill('5');
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    issues.length = 0;
    await open();
    await preview();
    await expect(missing).toHaveCount(0);
    await expect(form.locator('[role=alert]')).toBeHidden();
    expect(read('32').archived).not.toBe(true);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup preserves local labels when issue labels change', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const form = page.locator('.js-github-sync');
  const enabled = form.locator('[name=syncLabels]');
  const issue = { number: 39, title: 'Triage', state: 'open', labels: [{ name: 'Bug' }, { name: 'Bug' }] };
  const labels = () => db.findOne('boards', { _id: board.boardId }).labels;
  const read = () => db.findOne('cards', { listId: list, syncExternalId: '39' });
  await page.route('https://api.github.com/**', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': '*' }, json: [issue],
  }));
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
  }
  async function apply() {
    await open();
    await expect(enabled).toBeChecked();
    await form.locator('.js-github-preview').click();
    await Promise.all([page.waitForEvent('load'), form.locator('.js-import-github-issue').click()]);
  }
  await open();
  await expect(enabled).not.toBeChecked();
  await enabled.check();
  await form.locator('[name=project]').fill('example/project');
  await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
  await apply();
  const bug = labels().find(label => label.name === 'Bug')._id;
  expect(read()).toMatchObject({ labelIds: [bug], syncLabelIds: [bug] });
  db.updateOne('boards', { _id: board.boardId }, { $push: { labels: { _id: 'local', name: 'Local', color: 'green' } } });
  db.updateOne('cards', { _id: read()._id }, { $set: { labelIds: [bug, 'local'] } });
  issue.labels = ['Local', 'New'];
  await apply();
  const next = labels().find(label => label.name === 'New')._id;
  expect(read()).toMatchObject({ labelIds: ['local', next], syncLabelIds: [next] });
  issue.reviewedLabels = [];
  delete issue.labels;
  await apply();
  expect(read().labelIds).toEqual(['local', next]);
  issue.labels = [null];
  await apply();
  expect(read().labelIds).toEqual(['local', next]);
  issue.labels = [];
  await apply();
  expect(read()).toMatchObject({ labelIds: ['local'], syncLabelIds: [] });
  expect(labels().filter(label => label.name === 'Bug')).toHaveLength(1);
});

for (const provider of ['github', 'gitlab']) {
  test('List Sync popup imports issue comments once and preserves local discussion on ' + provider, async ({ boardPage: page, board }) => {
    const gitlab = provider === 'gitlab';
    const [list] = board.listIds;
    const form = page.locator('.js-github-sync');
    const enabled = form.locator('[name=syncComments]');
    const note = { id: 700, user: { login: 'alex' }, body: 'Initial', created_at: '2025-03-01T10:00:00Z' };
    const path = gitlab ? '/api/v4/projects/example%2Fproject/issues/42/notes' : '/repos/example/project/issues/42/comments';
    const issue = { number: 42, iid: 42, confidential: false, title: 'Discuss', state: 'open' };
    await page.route(gitlab ? 'https://gitlab.com/**' : 'https://api.github.com/**', route => {
      const notes = gitlab ? [
        { ...note, author: { username: 'alex' } },
        { ...note, id: 701, internal: true },
        { ...note, id: 702, confidential: true },
        { ...note, id: 703, system: true },
      ] : [note];
      return route.fulfill({
        headers: { 'Access-Control-Allow-Origin': '*' },
        json: new URL(route.request().url()).pathname === path ? notes : [issue],
      });
    });
    async function open() {
      await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
      await page.locator('.js-pop-over .js-list-sync').click();
    }
    async function apply() {
      await open();
      await expect(enabled).toBeChecked();
      await form.locator('.js-github-preview').click();
      await Promise.all([page.waitForEvent('load'), form.locator('.js-import-github-issue').click()]);
    }
    await open();
    await expect(enabled).not.toBeChecked();
    await form.locator('[name=provider]').selectOption(provider);
    await enabled.check();
    await form.locator('[name=project]').fill('example/project');
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    await apply();
    const cardId = db.findOne('cards', { listId: list, syncExternalId: '42' })._id;
    const read = () => db.find('card_comments', { cardId, syncCommentId: '700' });
    expect(read()).toHaveLength(1);
    expect(db.find('card_comments', { cardId })).toHaveLength(1);
    const original = read()[0];
    expect(original.text).toBe('alex: Initial');
    expect(new Date(original.createdAt).toISOString()).toBe('2025-03-01T10:00:00.000Z');
    db.insertOne('card_comments', { _id: cardId, boardId: board.boardId, cardId, userId: original.userId,
      text: 'Local note', createdAt: new Date() });
    note.body = 'Edited';
    await apply();
    const stamp = db.findOne('cards', { _id: cardId }).modifiedAt;
    await apply();
    expect(db.findOne('cards', { _id: cardId }).modifiedAt).toEqual(stamp);
    expect(read()[0].createdAt).toEqual(original.createdAt);
    expect(read()).toHaveLength(1);
    expect(read()[0]).toMatchObject({ _id: original._id, text: 'alex: Edited' });
    expect(db.findOne('card_comments', { _id: cardId }).text).toBe('Local note');
  });
}

test('List Sync popup keeps descriptions local when only titles are selected', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const form = page.locator('.js-github-sync');
  const description = form.locator('[name=syncDescription]');
  const issue = { number: 87, title: 'Initial', body: 'Remote notes', state: 'open' };
  const config = { type: 'github', projectKey: 'example/project', fields: ['title'] };
  await page.route('https://api.github.com/**', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': '*' }, json: [issue],
  }));
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
  }
  async function importIssue() {
    await open();
    await expect(description).not.toBeChecked();
    await form.locator('.js-github-preview').click();
    await Promise.all([page.waitForEvent('load'), form.locator('.js-import-github-issue').click()]);
  }
  try {
    await open();
    await expect(description).toBeChecked();
    await form.locator('[name=project]').fill(config.projectKey);
    await description.uncheck();
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    expect(db.findOne('lists', { _id: list }).syncSource.fields).toEqual(['title']);
    await importIssue();
    const card = db.findOne('cards', { listId: list, syncExternalId: '87' });
    expect(card).toMatchObject({ title: 'Initial', description: '' });
    expect(card.syncLastSource.description).toBe('');
    db.updateOne('cards', { _id: card._id }, { $set: { description: 'Local notes' } });
    issue.title = 'Revised';
    issue.body = 'Changed remotely';
    const result = await page.request.post('/_methods/setListSyncSource', { data: [list, config] });
    expect(await result.json()).toEqual({ result: { ok: true } });
    await page.reload();
    await importIssue();
    expect(db.findOne('cards', { _id: card._id })).toMatchObject({
      title: 'Revised', description: 'Local notes', syncLastSource: { title: 'Revised', description: '' },
    });
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup maps GitLab iterations to sprints alongside milestones', async ({ boardPage: page, board }) => {
  const { boardId, listIds: [list] } = board;
  const form = page.locator('.js-github-sync');
  const issue = { iid: 42, state: 'opened', confidential: false, title: 'Plan',
    iteration: { id: 21, start_date: '2027-01-01', due_date: '2027-01-14', description: 'First goal' },
    milestone: { id: 9, title: 'Ship' } };
  await page.route('https://gitlab.com/**', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': '*' }, json: [issue],
  }));
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
  }
  async function sync() {
    await open();
    await expect(form.locator('[name=sprint]')).toBeChecked();
    await form.locator('.js-github-preview').click();
    await Promise.all([page.waitForEvent('load'), form.locator('.js-import-github-issue').click()]);
    return db.findOne('cards', { listId: list, syncExternalId: '42' });
  }
  try {
    db.updateOne('boards', { _id: boardId }, { $set: { scrum: { enabled: true } } });
    const save = type => page.request.post('/_methods/setListSyncSource', { data: [list,
      { type, projectKey: 'example/team', fields: ['title', 'description', 'sprint', 'releases'] }] });
    expect(await (await save('github')).json()).toMatchObject({ error: 'invalid-sync-source' });
    await open();
    await expect(form.locator('[name=sprint]')).toBeHidden();
    await form.locator('[name=provider]').selectOption('gitlab');
    await form.locator('[name=project]').fill('example/team');
    await form.locator('[name=sprint]').check();
    await form.locator('[name=releases]').check();
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    const first = await sync();
    const id = first.scrum.sprintId;
    expect(first.scrum.releaseId).toBeTruthy();
    expect(first.syncLastSource.sprint).toBe(id);
    expect(db.findOne('scrumSprints', { _id: id, boardId })).toMatchObject({
      name: 'Iteration 2027-01-01 - 2027-01-14', state: 'planned', goal: 'First goal',
      provenance: { system: 'gitlab', recordId: '21' },
    });
    expect(await (await save('gitlab')).json()).toEqual({ result: { ok: true } });
    await page.reload();
    issue.iteration = { id: 22, title: 'Next', state: 3 };
    expect((await sync()).scrum.sprintId).toBe(id);
    issue.iteration.state = 2;
    const second = await sync();
    const next = second.scrum.sprintId;
    expect(next).toBeTruthy();
    expect(next).not.toBe(id);
    expect(second.scrum.pastSprintIds).toEqual([id]);
    expect(second.scrum.releaseId).toBe(first.scrum.releaseId);
    db.updateOne('cards', { _id: first._id }, { $set: { 'scrum.sprintId': id } });
    expect((await sync()).scrum.sprintId).toBe(id);
    issue.iteration = null;
    const cleared = await sync();
    expect(cleared.scrum.sprintId).toBeFalsy();
    expect(cleared.scrum.pastSprintIds).toEqual([id]);
    expect(cleared.syncLastSource.sprint).toBe('');
    expect(db.find('scrumSprints', { boardId })).toHaveLength(2);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
    for (const collection of ['scrumSprints', 'scrumReleases']) db.deleteMany(collection, { boardId });
  }
});

test('List Sync popup maps GitLab estimates and reviews competing numeric changes', async ({ boardPage: page, board, user }) => {
  const { boardId, listIds: [list] } = board;
  const form = page.locator('.js-github-sync');
  const issue = { iid: 42, state: 'opened', confidential: false, title: 'Estimate', weight: 0 };
  await page.route('https://gitlab.com/**', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': '*' }, json: [issue],
  }));
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
  }
  async function sync(choice) {
    await open();
    await form.locator('.js-github-preview').click();
    const button = form.locator('.js-import-github-issue');
    if (choice) {
      await button.click();
      await form.locator('[name=estimateChoice][value=' + choice + ']').check();
    }
    await Promise.all([page.waitForEvent('load'), (choice ? form.locator('.js-github-conflict input[type=button]') : button).click()]);
    return db.findOne('cards', { listId: list, syncExternalId: '42' });
  }
  const field = await page.request.post('/api/boards/' + boardId + '/custom-fields', {
    headers: { Authorization: 'Bearer ' + user.token }, data: { name: 'Points', type: 'number' },
  });
  const { _id: id } = await field.json();
  expect(id).toBeTruthy();
  const config = { type: 'gitlab', projectKey: 'example/team', fields: ['title', 'description', 'estimate'],
    estimateSourceField: 'time_estimate', estimateCustomFieldId: id };
  const save = async patch => (await page.request.post('/_methods/setListSyncSource', { data: [list, { ...config, ...patch }] })).json();
  try {
    for (const patch of [{ type: 'github' }, { estimateCustomFieldId: 'missing' }, { estimateSourceField: 'other' }]) {
      expect(await save(patch)).toMatchObject({ error: 'invalid-sync-source' });
    }
    await page.reload();
    await open();
    await form.locator('[name=provider]').selectOption('gitlab');
    await form.locator('[name=project]').fill(config.projectKey);
    await form.locator('[name=estimateSourceField]').selectOption('weight');
    await form.locator('[name=estimateCustomFieldId]').selectOption(id);
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    const first = await sync();
    expect(first.customFields).toEqual([{ _id: id, value: 0 }]);
    const other = { _id: 'unrelated', value: 'keep' };
    db.updateOne('cards', { _id: first._id }, { $set: { customFields: [other, { _id: id, value: 5 }] } });
    expect((await sync()).customFields[1].value).toBe(5);
    issue.weight = 7;
    expect((await sync('local')).customFields[1].value).toBe(5);
    issue.weight = 8;
    expect((await sync('source')).customFields[1].value).toBe(8);
    delete issue.weight;
    expect((await sync()).customFields[1].value).toBe(8);
    issue.weight = null;
    expect((await sync()).customFields).toEqual([other]);
    expect(await save({})).toEqual({ result: { ok: true } });
    await page.reload();
    issue.time_stats = { time_estimate: 5401 };
    const hours = await sync('source');
    expect(hours.customFields).toEqual([other, { _id: id, value: 1.5 }]);
    expect(hours.syncLastSource.estimateMapping).toBe(JSON.stringify([id, 'gitlab:time_estimate', 'hours']));
  } finally {
    db.deleteMany('customFields', { _id: id });
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup stores linked issue files once and rejects stale uploads', async ({ boardPage: page, board }) => {
  const { boardId, listIds: [list] } = board;
  const form = page.locator('.js-github-sync');
  const url = 'https://github.com/user-attachments/files/42/sample.txt';
  const link = '[sample](' + url + ')';
  const headers = { 'Access-Control-Allow-Origin': '*' };
  let downloads = 0;
  await page.route('https://api.github.com/**', route => route.fulfill({ headers,
    json: route.request().url().includes('/comments?') ? [{ id: 700, body: link }] :
      [{ number: 42, state: 'open', title: 'Files', body: link + ' [ignore](https://example.org/file)', labels: [] }],
  }));
  await page.route('https://github.com/**', route => {
    expect(route.request().url()).toBe(url);
    expect(route.request().headers().authorization).toBeUndefined();
    downloads++;
    return route.fulfill({ headers, body: 'sample content' });
  });
  async function open() {
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
  }
  async function sync() {
    await open();
    await expect(form.locator('[name=issueDetails]')).toBeChecked();
    await form.locator('.js-github-preview').click();
    await Promise.all([page.waitForEvent('load'), form.locator('.js-import-github-issue').click()]);
  }
  try {
    await open();
    await form.locator('[name=project]').fill('example/team');
    await form.locator('[name=issueDetails]').check();
    await form.locator('[name=createCards]').uncheck();
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    await sync();
    expect(downloads).toBe(0);
    expect(db.find('cards', { listId: list, syncExternalId: '42' })).toHaveLength(0);
    await open();
    await form.locator('[name=createCards]').check();
    await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
    const revision = db.findOne('lists', { _id: list }).syncRevision;
    await sync();
    const card = db.findOne('cards', { listId: list, syncExternalId: '42' });
    expect(card.syncIssueState).toBe('open');
    const files = () => db.find('attachments', { 'meta.cardId': card._id });
    expect(files()).toHaveLength(1);
    const file = files()[0];
    expect(file).toMatchObject({ name: 'sample.txt', meta: { syncUrl: url, source: 'import' } });
    const download = await page.request.get('/cdn/storage/attachments/' + file._id + '/original/sample.txt');
    expect(await download.text()).toBe('sample content');
    for (const blocked of ['https://example.org/uploads/file', 'https://github.com/login',
      'https://github.com@127.0.0.1/user-attachments/files/42/sample.txt']) {
      const denied = await page.request.post('/b/' + boardId + '/lists/github-file', {
        params: { list, revision, number: '42', url: blocked, download: 'sample.txt' },
      });
      expect(denied.status()).toBe(502);
    }
    expect(files()).toHaveLength(1);
    const save = await page.request.post('/_methods/setListSyncSource', {
      data: [list, { type: 'github', projectKey: 'example/team', issueDetails: true }],
    });
    expect(await save.json()).toEqual({ result: { ok: true } });
    const stale = await page.request.post('/b/' + boardId + '/lists/github-file', {
      params: { list, revision, number: '42', url }, multipart: { file: { name: 'sample.txt', mimeType: 'text/plain', buffer: Buffer.from('other') } },
    });
    expect(stale.status()).toBe(409);
    await page.reload();
    await sync();
    expect(downloads).toBe(1);
    expect(files()).toHaveLength(1);
    const redirected = url.replace('sample.txt', 'redirected.txt');
    await page.route('https://api.github.com/**', route => route.fulfill({ headers,
      json: route.request().url().includes('/comments?') ? [] :
        [{ number: 42, state: 'open', title: 'Files', body: '[file](' + redirected + ')', labels: [] }],
    }));
    await page.route(redirected, route => route.abort());
    let fallback = 0;
    await page.route('**/lists/github-file?**', route => {
      const query = new URL(route.request().url()).searchParams;
      if (!query.has('download')) return route.continue();
      expect(query.get('url')).toBe(redirected);
      expect(query.get('download')).toBe('redirected.txt');
      expect(route.request().method()).toBe('POST');
      fallback++;
      return route.fulfill({ status: 204 });
    });
    await sync();
    expect(fallback).toBe(1);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup imports a TickTick column and preserves task identity across columns', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const config = { type: 'ticktickapi', projectKey: 'Project_X/First', token: 'synthetic-ticktick-token',
    fields: ['title', 'description', 'startDate', 'dueDate', 'dueComplete'] };
  const save = async patch => (await page.request.post('/_methods/setListSyncSource', {
    data: [list, { ...config, ...patch }],
  })).json();
  const task = { id: '0Task-A', startDate: '2027-01-03T02:00:00+0300', dueDate: '2027-01-08', projectId: 'Project_X', columnId: 'First', title: 'Review', status: 0, desc: 'Notes', content: 'Details' };
  const data = { project: { id: 'Project_X', name: 'Board' }, columns: [{ id: 'First', name: 'One' }, { id: 'Second', name: 'Two' }],
    tasks: [task, { ...task, id: 'Other', columnId: 'Second', title: 'Ignore' }] };
  const cards = () => db.find('cards', { listId: list, syncSourceType: 'ticktickapi' });
  const preview = page.locator('.js-pop-over .js-private-preview');
  const output = page.locator('.js-pop-over .js-private-results');
  async function open() {
    await page.reload();
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await expect(page.locator('.js-pop-over .js-list-sync-type')).toHaveText('TickTick');
    expect(await page.content()).not.toContain(config.token);
    await preview.click();
  }
  async function apply() {
    await expect(output.locator('p')).toHaveCount(1);
    await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-issue').click()]);
  }
  try {
    for (const patch of [{ token: null }, { archiveCards: true }, { projectKey: 'a/b/c' }, { filterId: '3' }, { projectKey: 'a/..' }]) {
      expect(await save(patch)).toMatchObject({ error: 'invalid-sync-source' });
    }
    expect(await save({})).toEqual({ result: { ok: true } });
    await page.route('**/_methods/repositoryIssuePage', route => {
      expect(route.request().postDataJSON()).toEqual([list, db.findOne('lists', { _id: list }).syncRevision, 1]);
      return route.fulfill({ json: { result: data } });
    });
    expect(await save({ token: null })).toEqual({ result: { ok: true } });
    data.tasks.push({ ...task });
    await open();
    await expect(page.locator('.js-pop-over .js-list-sync-error')).toBeVisible();
    expect(cards()).toHaveLength(0);
    data.tasks.pop();
    const firstColumn = data.columns.shift();
    await open();
    await expect(page.locator('.js-pop-over .js-list-sync-error')).toBeVisible();
    data.columns.unshift(firstColumn);
    await open();
    await apply();
    const [first] = cards();
    expect(first).toMatchObject({ title: 'Review', description: 'Notes\n\nDetails', syncExternalId: task.id,
      syncSourceKey: JSON.stringify(['ticktickapi', 'https://api.ticktick.com', 'Project_X']), syncIssueState: 'open' });
    data.tasks.pop();
    expect(new Date(first.startAt).toISOString()).toBe('2027-01-02T23:00:00.000Z');
    expect(new Date(first.dueAt).toISOString()).toBe('2027-01-08T00:00:00.000Z');
    expect(first.dueComplete).toBe(false);
    Object.assign(task, { startDate: '2027-02-30', dueDate: null, columnId: 'Second', title: 'Revised', status: 2, content: 'Notes' });
    expect(await save({ projectKey: 'Project_X/Second' })).toEqual({ result: { ok: true } });
    await open();
    await apply();
    expect(cards()).toHaveLength(1);
    expect(cards()[0]).toMatchObject({ _id: first._id, title: 'Revised', description: 'Notes', syncIssueState: 'closed' });
    expect(cards()[0].dueComplete).toBe(true);
    expect(cards()[0].dueAt ?? null).toBeNull();
    expect(new Date(cards()[0].startAt)).toEqual(new Date(first.startAt));
    task.isAllDay = true;
    task.startDate = '2027-01-05T02:00:00+0300';
    delete task.status;
    await open();
    await apply();
    expect(new Date(cards()[0].startAt).toISOString()).toBe('2027-01-05T00:00:00.000Z');
    expect(cards()[0].dueComplete).toBe(true);
    db.updateOne('cards', { _id: first._id }, { $set: { startAt: new Date('2027-01-07T00:00:00Z') } });
    task.startDate = '2027-01-09';
    await open();
    await output.locator('.js-import-github-issue').click();
    await output.locator('[name=startDateChoice][value=local]').check();
    await Promise.all([page.waitForEvent('load'), output.locator('.js-github-conflict input[type=button]').click()]);
    expect(new Date(cards()[0].startAt).toISOString()).toBe('2027-01-07T00:00:00.000Z');
    expect(await save({ projectKey: 'Project_X', fields: ['title'] })).toEqual({ result: { ok: true } });
    task.dueDate = '2027-01-15';
    task.status = 0;
    data.tasks.push({ ...task, id: 'Other', columnId: 'First', title: 'Next', status: 0 });
    await open();
    await expect(output.locator('p')).toHaveCount(2);
    await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-all').click()]);
    expect(cards().map(card => card.syncExternalId).sort()).toEqual(['0Task-A', 'Other']);
    const existing = cards().find(card => card._id === first._id);
    expect(existing.dueComplete).toBe(true);
    expect(existing.dueAt ?? null).toBeNull();
    expect(new Date(existing.startAt).toISOString()).toBe('2027-01-07T00:00:00.000Z');
    expect(cards().find(card => card.syncExternalId === 'Other').startAt ?? null).toBeNull();
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync imports Microsoft Planner buckets and preserves task identity across moves', async ({ boardPage: page, board, user, user2 }) => {
  const [list] = board.listIds;
  const config = { type: 'plannerapi', projectKey: 'Plan_X/B', token: 'synthetic-ms-token',
    fields: ['title', 'description', 'startDate', 'dueDate', 'dueComplete', 'labels', 'plannerPeople'] };
  const save = async patch => (await page.request.post('/_methods/setListSyncSource', {
    data: [list, { ...config, ...patch }],
  })).json();
  const member = '11111111-2222-3333-4444-555555555555';
  const unknown = '11111111-2222-3333-4444-555555555556';
  const task = { assignments: { [member]: {}, [unknown]: {} }, id: 'Task_2', planId: 'Plan_X', bucketId: 'B', title: 'Review', percentComplete: 50,
    appliedCategories: { category1: true }, startDateTime: '2027-01-05T10:00:00+02:00', dueDateTime: '2027-01-07T10:00:00Z' };
  const cards = () => db.find('cards', { listId: list, syncSourceType: 'plannerapi' });
  const output = page.locator('.js-pop-over .js-private-results');
  let mode;
  async function open() {
    await page.reload();
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await expect(page.locator('.js-pop-over .js-list-sync-type')).toHaveText('Microsoft Planner');
    expect(await page.content()).not.toContain(config.token);
    await page.locator('.js-pop-over .js-private-preview').click();
  }
  try {
    for (const patch of [{ projectKey: 'P/B/C' }, { projectKey: '../other' }, { token: '' },
      { fields: ['title', 'subtasks'] }, { fields: ['title', 'repositoryPeople'] }]) {
      expect(await save(patch)).toMatchObject({ error: 'invalid-sync-source' });
    }
    expect(await save({})).toEqual({ result: { ok: true } });
    await page.route('**/_methods/repositoryIssuePage', route => {
      const [id, revision, kind, cursor] = route.request().postDataJSON();
      expect([id, revision]).toEqual([list, db.findOne('lists', { _id: list }).syncRevision]);
      const planId = 'Plan_X';
      const next = 'https://graph.microsoft.com/v1.0/planner/plans/Plan_X/tasks?$skiptoken=a%26b';
      let result;
      if (kind === 1) result = { id: planId };
      if (kind === 2) result = { value: (mode === 'missing' ? ['C'] : ['B', 'C', 'D']).map(id => ({ id, planId, name: id })) };
      if (kind === 3 && !cursor) result = { value: [{ ...task, id: 'Other', bucketId: 'D' }],
        '@odata.nextLink': mode === 'wrong' ? next.replace('Plan_X', 'Other') : next };
      if (kind === 3 && cursor) {
        expect(cursor).toBe('skiptoken:a&b');
        result = { value: mode === 'duplicate' ? [task, task] : [task] };
      }
      if (mode === 'whole') expect([1, 2, 3]).toContain(kind);
      if (kind === 4) {
        expect(cursor).toBe(task.id);
        result = { id: mode === 'details' ? 'Other' : cursor, description: 'Read *draft*' };
      }
      if (kind === 6) {
        expect([task.id + ':' + member, task.id + ':' + unknown]).toContain(cursor);
        const id = cursor.split(':')[1];
        result = { id, mail: id === member && mode !== 'private' ? ' Reviewer@Example.org ' : '' };
      }
      if (kind === 5) result = { id: planId, categoryDescriptions: { category1: 'Design' } };
      return route.fulfill({ json: { result } });
    });
    for (mode of ['wrong', 'missing', 'duplicate', 'details']) {
      await open();
      await expect(page.locator('.js-pop-over .js-list-sync-error')).toBeVisible();
      expect(cards()).toHaveLength(0);
    }
    mode = '';
    async function apply() {
      await open();
      await expect(output.locator('p')).toHaveCount(1);
      await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-issue').click()]);
      expect(cards()).toHaveLength(1);
      return cards()[0];
    }
    db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true, isAdmin: false } } });
    db.updateOne('users', { _id: user.id }, { $set: { emails: [{ address: 'reviewer@example.org', verified: true }] } });
    const first = await apply();
    expect(first).toMatchObject({ members: [user.id], plannerSyncedMemberIds: [user.id] });
    db.updateOne('cards', { _id: first._id }, { $push: { members: user2.id } });
    mode = 'private';
    expect(first).toMatchObject({ title: task.title, description: 'Read \\*draft\\*', dueComplete: false,
      syncExternalId: task.id, syncSourceKey: JSON.stringify(['plannerapi', 'https://graph.microsoft.com', 'Plan_X']) });
    expect(new Date(first.startAt).toISOString()).toBe('2027-01-05T08:00:00.000Z');
    expect(new Date(first.dueAt).toISOString()).toBe('2027-01-07T10:00:00.000Z');
    expect(first.labelIds).toContain(db.findOne('boards', { _id: board.boardId }).labels.find(row => row.name === 'Design')._id);
    expect(await save({ projectKey: 'Plan_X/C' })).toEqual({ result: { ok: true } });
    Object.assign(task, { bucketId: 'C', percentComplete: 100, dueDateTime: null, startDateTime: '2027-02-30T12:00:00Z' });
    const updated = await apply();
    expect(updated).toMatchObject({ _id: first._id, dueComplete: true, syncIssueState: 'closed' });
    expect(updated.dueAt ?? null).toBeNull();
    expect(new Date(updated.startAt).toISOString()).toBe('2027-01-05T08:00:00.000Z');
    expect(updated).toMatchObject({ members: [user.id, user2.id], plannerSyncedMemberIds: [user.id] });
    task.assignments = {};
    expect(await apply()).toMatchObject({ members: [user2.id], plannerSyncedMemberIds: [] });
    task.assignments = { [member]: {} };
    mode = 'whole';
    expect(await save({ projectKey: 'Plan_X', fields: ['title'] })).toEqual({ result: { ok: true } });
    await open();
    await expect(output.locator('p')).toHaveCount(2);
    await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-all').click()]);
    expect(cards()).toHaveLength(2);
    expect(cards().find(row => row._id === first._id).description).toBe(first.description);
    const other = cards().find(row => row.syncExternalId === 'Other');
    expect(other.startAt ?? null).toBeNull();
    expect(other.labelIds ?? []).toEqual([]);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

for (const [type, name, projectKey, fields] of [
  ['asana', 'Asana', '123/456', ['startDate', 'dueDate', 'subtasks', 'asanaPeople']],
  ['googlekeep', 'Google Keep', 'all', []],
  ['mstodo', 'Microsoft To Do', 'Work_2=', ['startDate', 'dueDate', 'reminderDate', 'labels']],
  ['googletasks', 'Google Tasks', 'Work_2', ['dueDate', 'subtasks']],
  ['plannerapi', 'Microsoft Planner', 'Plan_X/B', ['startDate', 'dueDate', 'dueComplete', 'labels', 'plannerPeople']],
  ['ticktickapi', 'TickTick', 'Project_X/First', ['startDate', 'dueDate', 'dueComplete']],
  ['todoistapi', 'Todoist', 'P1/S2', ['startDate', 'dueDate', 'subtasks', 'todoistPeople', 'comments']],
]) test('List Sync setup saves supported fields for ' + name, async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const token = 'synthetic-' + type + '-setup';
  const read = () => db.findOne('lists', { _id: list });
  await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
  await page.locator('.js-pop-over .js-list-sync').click();
  const pop = page.locator('.js-pop-over');
  const picker = pop.locator('.js-list-sync-type');
  await picker.selectOption(type === 'mstodo' ? 'googlekeep' : 'mstodo');
  await pop.locator('.js-list-sync-token').fill('other-provider');
  await picker.selectOption(type);
  await expect(pop.locator('.js-list-sync-token')).toHaveValue('');
  await pop.locator('.js-list-sync-token').fill(token);
  const target = pop.locator('.js-list-sync-project-key');
  if (type === 'googlekeep') {
    await expect(target).toHaveAttribute('readonly', '');
    await expect(pop.locator('.js-list-sync-find')).toHaveCount(0);
  } else {
    const project = projectKey.split('/')[0];
    await page.route('**/_methods/apiImportList', route => {
      expect(route.request().postDataJSON()).toEqual([type, { token }]);
      return route.fulfill({ json: { result: [{ id: '1', name: 'First' }, { id: project, name: 'Work <A>' }] } });
    });
    await pop.locator('.js-list-sync-find').click();
    await expect(pop.locator('.js-list-sync-found option')).toHaveText(['First', 'Work <A>']);
    await pop.locator('.js-list-sync-found').selectOption(project);
    await expect(target).toHaveValue(project);
    if (projectKey !== project) await target.fill(projectKey);
  }
  await expect(target).toHaveValue(projectKey);
  await expect(pop.locator('.js-toggle-sync-field')).toHaveCount(fields.length + 2);
  for (const field of fields) await pop.locator('[data-field="' + field + '"]').check();
  try {
    await pop.locator('.js-list-sync-save').click();
    await expect.poll(() => read().syncSource?.type).toBe(type);
    const saved = read();
    expect(saved.syncSource.projectKey).toBe(projectKey);
    expect(saved.syncSource.fields.sort()).toEqual(['title', 'description', ...fields].sort());
    expect(JSON.stringify(saved)).not.toContain(token);
    expect(db.findOne('listSyncCredentials', { _id: saved.syncRevision }).token).toBe(token);
    await expect(pop).toHaveCount(0);
    await page.reload();
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await pop.locator('.js-edit-task-sync').click();
    await expect(pop.locator('.js-list-sync-token')).toHaveValue('');
    await expect(pop.locator('.js-list-sync-project-key')).toHaveValue(projectKey);
    await expect(pop.locator('.js-toggle-sync-field:checked')).toHaveCount(fields.length + 2);
    await pop.locator('.js-task-sync-create').uncheck();
    await pop.locator('.js-task-sync-enabled').uncheck();
    await pop.locator('[data-field="description"]').uncheck();
    await pop.locator('.js-list-sync-save').click();
    await expect.poll(() => read().syncRevision).not.toBe(saved.syncRevision);
    const edited = read();
    expect(edited.syncSource).toMatchObject({ type, projectKey, enabled: false, createCards: false });
    expect(edited.syncSource.fields.sort()).toEqual(['title', ...fields].sort());
    expect(db.findOne('listSyncCredentials', { _id: edited.syncRevision }).token).toBe(token);
    const stale = await page.request.post('/_methods/setListSyncSource', {
      data: [list, { type, projectKey, fields: ['title'], token: 'stale', expectedRevision: saved.syncRevision }],
    });
    expect(await stale.json()).toMatchObject({ error: 'sync-config-changed' });
    expect(read().syncRevision).toBe(edited.syncRevision);
    await page.reload();
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await pop.locator('.js-edit-task-sync').click();
    await expect(pop.locator('.js-task-sync-create')).not.toBeChecked();
    await expect(pop.locator('.js-task-sync-enabled')).not.toBeChecked();
    await expect(pop.locator('[data-field="description"]')).not.toBeChecked();
    await pop.locator('.js-list-sync-token').fill('rotated-token');
    await pop.locator('.js-list-sync-save').click();
    await expect.poll(() => read().syncRevision).not.toBe(edited.syncRevision);
    expect(db.findOne('listSyncCredentials', { _id: read().syncRevision }).token).toBe('rotated-token');
    expect(JSON.stringify(read())).not.toContain('rotated-token');
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('Microsoft To Do setup rejects custom endpoints and saves manually selected fields', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const token = 'synthetic-ms-setup';
  const refused = await page.request.post('/_methods/apiImportList', {
    data: ['mstodo', { token, url: 'https://other.invalid' }],
  });
  expect(refused.ok()).toBe(false);
  expect(await refused.text()).not.toContain(token);
  await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
  await page.locator('.js-pop-over .js-list-sync').click();
  const pop = page.locator('.js-pop-over');
  await pop.locator('.js-list-sync-type').selectOption('mstodo');
  await pop.locator('.js-list-sync-token').fill(token);
  await pop.locator('.js-list-sync-project-key').fill('Work_2=');
  await pop.locator('[data-field="description"]').uncheck();
  await pop.locator('[data-field="reminderDate"]').check();
  try {
    await pop.locator('.js-list-sync-save').click();
    await expect.poll(() => db.findOne('lists', { _id: list }).syncSource?.fields).toEqual(['title', 'reminderDate']);
    await expect(pop).toHaveCount(0);
    expect(await page.content()).not.toContain(token);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync imports Microsoft To Do pages with scoped cursors and zoned dates', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const config = { type: 'mstodo', projectKey: 'List_X==', token: 'synthetic-ms-token',
    fields: ['title', 'description', 'startDate', 'dueDate', 'reminderDate', 'labels'] };
  const save = async patch => (await page.request.post('/_methods/setListSyncSource', {
    data: [list, { ...config, ...patch }],
  })).json();
  const task = { id: 'Task_2=', title: 'Review', status: 'inProgress',
    body: { contentType: 'html', content: '<p>Draft &amp; edit<br>Today</p>' },
    categories: [' Work ', 'Work'], importance: 'high',
    linkedResources: [{ applicationName: 'Docs', webUrl: 'https://example.org/doc' }, { webUrl: 'file:///ignore' }],
    isReminderOn: true, reminderDateTime: { dateTime: '2027-01-05T10:00:00', timeZone: 'Pacific Standard Time' },
    startDateTime: { dateTime: '2027-01-05T09:00:00.0000000', timeZone: 'Pacific Standard Time' },
    dueDateTime: { dateTime: '2027-01-06T16:00:00.0000000', timeZone: 'UTC' } };
  const cards = () => db.find('cards', { listId: list, syncSourceType: 'mstodo' });
  const output = page.locator('.js-pop-over .js-private-results');
  let mode;
  async function open() {
    await page.reload();
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await expect(page.locator('.js-pop-over .js-list-sync-type')).toHaveText('Microsoft To Do');
    expect(await page.content()).not.toContain(config.token);
    await page.locator('.js-pop-over .js-private-preview').click();
  }
  try {
    for (const patch of [{ projectKey: 'all' }, { projectKey: '../other' }, { token: '' },
      { fields: ['title', 'subtasks'] }, { fields: ['title', 'repositoryPeople'] }]) {
      expect(await save(patch)).toMatchObject({ error: 'invalid-sync-source' });
    }
    expect(await save({})).toEqual({ result: { ok: true } });
    await page.route('**/_methods/repositoryIssuePage', route => {
      const [id, revision, kind, cursor] = route.request().postDataJSON();
      expect([id, revision]).toEqual([list, db.findOne('lists', { _id: list }).syncRevision]);
      const next = 'https://graph.microsoft.com/v1.0/me/todo/lists/List_X%3D%3D/tasks?$skiptoken=next%261';
      if (cursor) expect(cursor).toBe('skiptoken:next&1');
      const result = kind === 1 ? { id: config.projectKey, displayName: 'Work' }
        : !cursor ? { value: [], '@odata.nextLink': mode === 'wrong' ? next.replace('List_X', 'Other')
          : mode === 'host' ? next.replace('graph.microsoft.com', 'example.org') : next }
        : { value: mode === 'duplicate' ? [task, task] : [task], '@odata.nextLink': mode === 'repeat' ? next : null };
      return route.fulfill({ json: { result } });
    });
    for (mode of ['wrong', 'host', 'duplicate', 'repeat']) {
      await open();
      await expect(page.locator('.js-pop-over .js-list-sync-error')).toBeVisible();
      expect(cards()).toHaveLength(0);
    }
    const names = ids => db.findOne('boards', { _id: board.boardId }).labels
      .filter(label => ids.includes(label._id)).map(label => label.name).sort();
    mode = '';
    for (const completed of [false, true]) {
      if (completed) Object.assign(task, { categories: [null], linkedResources: [], isReminderOn: undefined, status: 'completed', body: { content: 'Published' }, dueDateTime: null,
        startDateTime: { dateTime: '2027-11-07T01:30:00', timeZone: 'Pacific Standard Time' } });
      await open();
      await expect(output.locator('p')).toHaveCount(1);
      await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-issue').click()]);
      expect(cards()).toHaveLength(1);
      const [card] = cards();
      expect(card).toMatchObject({ title: task.title, description: completed ? 'Published' : 'Draft & edit\nToday\n\nLinked:\n- Docs: https://example.org/doc',
        syncExternalId: task.id, syncIssueState: completed ? 'closed' : 'open' });
      expect(new Date(card.startAt).toISOString()).toBe('2027-01-05T17:00:00.000Z');
      expect(new Date(card.reminderAt).toISOString()).toBe('2027-01-05T18:00:00.000Z');
      expect(names(card.syncLabelIds)).toEqual(['High importance', 'Work']);
      expect(card.syncLabelIds).toHaveLength(2);
      if (completed) expect(card.dueAt ?? null).toBeNull();
      else expect(new Date(card.dueAt).toISOString()).toBe('2027-01-06T16:00:00.000Z');
    }
    db.updateOne('boards', { _id: board.boardId }, { $push: { labels: { _id: 'local', name: 'Local', color: 'green' } } });
    db.updateOne('cards', { _id: cards()[0]._id }, { $push: { labelIds: 'local' } });
    task.categories = ['Local'];
    task.importance = 'low';
    task.isReminderOn = false;
    await open();
    await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-issue').click()]);
    expect(cards()[0].reminderAt ?? null).toBeNull();
    expect(names(cards()[0].labelIds)).toEqual(['Local', 'Low importance']);
    expect(names(cards()[0].syncLabelIds)).toEqual(['Low importance']);
    task.importance = 'normal';
    task.categories = [];
    const local = '2027-01-08T10:00:00.000Z';
    db.updateOne('cards', { _id: cards()[0]._id }, { $set: { reminderAt: new Date(local) } });
    task.isReminderOn = true;
    await open();
    await output.locator('.js-import-github-issue').click();
    await expect(output.locator('.js-github-conflict legend')).toContainText('🔔');
    await output.locator('[name=reminderDateChoice][value=local]').check();
    await Promise.all([page.waitForEvent('load'), output.locator('.js-github-conflict input[type=button]').click()]);
    expect(new Date(cards()[0].reminderAt).toISOString()).toBe(local);
    expect(cards()[0].labelIds).toEqual(['local']);
    task.categories = ['Ignored'];
    expect(await save({ fields: ['title'] })).toEqual({ result: { ok: true } });
    task.isReminderOn = false;
    await open();
    await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-issue').click()]);
    expect(new Date(cards()[0].reminderAt).toISOString()).toBe(local);
    expect(cards()[0].labelIds).toEqual(['local']);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup imports paged Google Keep text and checklist notes', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const config = { type: 'googlekeep', projectKey: 'all', token: 'synthetic-google-token',
    fields: ['title', 'description'] };
  const save = async patch => (await page.request.post('/_methods/setListSyncSource', {
    data: [list, { ...config, ...patch }],
  })).json();
  const note = { name: 'notes/Note_1', body: { text: { text: 'First line\nSecond' } } };
  const checklist = { name: 'notes/List-2', body: { list: { listItems: [
    { text: { text: 'Review' }, checked: true, childListItems: [{ text: { text: '<draft> & edit' } }] },
  ] } } };
  const cards = () => db.find('cards', { listId: list, syncSourceType: 'googlekeep' });
  const output = page.locator('.js-pop-over .js-private-results');
  let mode;
  async function open() {
    await page.reload();
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await expect(page.locator('.js-pop-over .js-list-sync-type')).toHaveText('Google Keep');
    expect(await page.content()).not.toContain(config.token);
    await page.locator('.js-pop-over .js-private-preview').click();
  }
  try {
    for (const patch of [{ projectKey: 'single' }, { projectKey: '../other' }, { token: '' },
      { fields: ['title', 'labels'] }, { fields: ['title', 'dueDate'] }, { fields: ['title', 'startDate'] }, { fields: ['title', 'repositoryPeople'] }]) {
      expect(await save(patch)).toMatchObject({ error: 'invalid-sync-source' });
    }
    expect(await save({})).toEqual({ result: { ok: true } });
    await page.route('**/_methods/repositoryIssuePage', route => {
      const [id, revision, kind, cursor] = route.request().postDataJSON();
      expect([id, revision]).toEqual([list, db.findOne('lists', { _id: list }).syncRevision]);
      expect(kind).toBe(1);
      if (cursor) expect(cursor).toBe('page&2');
      const result = !cursor ? { notes: [note, { trashed: true }], nextPageToken: 'page&2' }
        : { notes: mode === 'duplicate' ? [note] : mode === 'invalid' ? [{ name: 'other/id' }]
          : mode === 'update' ? [] : [checklist], nextPageToken: mode === 'repeat' ? 'page&2' : '' };
      return route.fulfill({ json: { result } });
    });
    for (mode of ['duplicate', 'invalid', 'repeat']) {
      await open();
      await expect(page.locator('.js-pop-over .js-list-sync-error')).toBeVisible();
      expect(cards()).toHaveLength(0);
    }
    mode = '';
    await open();
    await expect(output.locator('p')).toHaveCount(2);
    await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-all').click()]);
    expect(cards()).toHaveLength(2);
    const first = cards().find(row => row.syncExternalId === note.name);
    expect(first).toMatchObject({ title: 'First line', description: note.body.text.text,
      syncSourceKey: JSON.stringify(['googlekeep', 'https://keep.googleapis.com', 'all']) });
    expect(cards().find(row => row.syncExternalId === checklist.name)).toMatchObject({
      title: 'Review', description: '- [x] Review\n- [ ] ↳ &lt;draft&gt; &amp; edit' });
    mode = 'update';
    note.title = 'Revised';
    await open();
    await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-issue').click()]);
    expect(cards()).toHaveLength(2);
    expect(cards().find(row => row._id === first._id).title).toBe(note.title);
    expect(cards().find(row => row.syncExternalId === checklist.name).archived).not.toBe(true);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup imports paged Google Tasks with parents and deadlines', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const config = { type: 'googletasks', projectKey: 'List_X', token: 'synthetic-google-token',
    fields: ['title', 'description', 'dueDate', 'subtasks'] };
  const save = async patch => (await page.request.post('/_methods/setListSyncSource', {
    data: [list, { ...config, ...patch }],
  })).json();
  const root = { id: 'Task_1', title: 'Review', status: 'needsAction', notes: 'Draft', due: '2027-01-03T00:00:00.000Z' };
  const child = { id: 'Task-2', title: 'Check', status: 'needsAction', parent: root.id };
  const cards = () => db.find('cards', { listId: list, syncSourceType: 'googletasks' });
  const output = page.locator('.js-pop-over .js-private-results');
  let mode;
  async function open() {
    await page.reload();
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await expect(page.locator('.js-pop-over .js-list-sync-type')).toHaveText('Google Tasks');
    expect(await page.content()).not.toContain(config.token);
    await page.locator('.js-pop-over .js-private-preview').click();
  }
  try {
    for (const patch of [{ projectKey: 'all' }, { projectKey: '../other' }, { token: '' },
      { fields: ['title', 'reminderDate'] }, { fields: ['title', 'startDate'] }, { fields: ['title', 'repositoryPeople'] }]) {
      expect(await save(patch)).toMatchObject({ error: 'invalid-sync-source' });
    }
    expect(await save({})).toEqual({ result: { ok: true } });
    await page.route('**/_methods/repositoryIssuePage', route => {
      const [id, revision, kind, cursor] = route.request().postDataJSON();
      expect([id, revision]).toEqual([list, db.findOne('lists', { _id: list }).syncRevision]);
      const result = kind === 1 ? { id: mode === 'wrong' ? 'Other' : 'List_X', title: 'Work' }
        : !cursor ? { items: [child, { id: 'removed', deleted: true }], nextPageToken: 'next&1' }
        : { items: [mode === 'duplicate' ? child : root], nextPageToken: mode === 'repeat' ? 'next&1' : '' };
      return route.fulfill({ json: { result } });
    });
    for (mode of ['wrong', 'duplicate', 'repeat']) {
      await open();
      await expect(page.locator('.js-pop-over .js-list-sync-error')).toBeVisible();
      expect(cards()).toHaveLength(0);
    }
    mode = '';
    for (const completed of [false, true]) {
      if (completed) Object.assign(root, { status: 'completed', notes: 'Published', due: null });
      await open();
      await expect(output.locator('p')).toHaveCount(2);
      await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-all').click()]);
      expect(cards()).toHaveLength(2);
      const parent = cards().find(row => row.syncExternalId === root.id);
      expect(parent).toMatchObject({ title: root.title, description: root.notes, syncIssueState: completed ? 'closed' : 'open',
        syncSourceKey: JSON.stringify(['googletasks', 'https://tasks.googleapis.com', 'List_X']) });
      expect(cards().find(row => row.syncExternalId === child.id).parentId).toBe(parent._id);
      if (completed) expect(parent.dueAt ?? null).toBeNull();
      else expect(new Date(parent.dueAt).toISOString()).toBe(root.due);
    }
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup checks Asana section membership and pagination before importing tasks', async ({ boardPage: page, board, user, user2 }) => {
  const [list] = board.listIds;
  const config = { type: 'asana', projectKey: '123/456', token: 'synthetic-asana-token',
    fields: ['title', 'description', 'startDate', 'dueDate', 'asanaPeople'] };
  const save = async patch => (await page.request.post('/_methods/setListSyncSource', {
    data: [list, { ...config, ...patch }],
  })).json();
  const task = { gid: '12345678901234567890', name: 'Release notes', notes: 'Review', completed: false,
    assignee: { email: ' Reviewer@Example.org ' },
    start_on: '2027-01-03', due_at: '2027-01-04T15:40:00.000Z',
    memberships: [{ project: { gid: '123' }, section: { gid: '456' } }] };
  const other = { ...task, gid: '789', name: 'Other', memberships: [{ project: { gid: '123' }, section: { gid: '457' } }] };
  const cards = () => db.find('cards', { listId: list, syncSourceType: 'asana' });
  const output = page.locator('.js-pop-over .js-private-results');
  async function open() {
    await page.reload();
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await expect(page.locator('.js-pop-over .js-list-sync-type')).toHaveText('Asana');
    expect(await page.content()).not.toContain(config.token);
    await page.locator('.js-pop-over .js-private-preview').click();
  }
  try {
    for (const patch of [{ token: null }, { archiveCards: true }, { projectKey: '123/456/7' },
      { projectKey: 'abc' }, { fields: ['title', 'repositoryPeople'] }, { fields: ['title', 'dueComplete'] }]) {
      expect(await save(patch)).toMatchObject({ error: 'invalid-sync-source' });
    }
    expect(await save({})).toEqual({ result: { ok: true } });
    let mode = '';
    await page.route('**/_methods/repositoryIssuePage', route => {
      const [id, revision, kind, cursor] = route.request().postDataJSON();
      expect([id, revision]).toEqual([list, db.findOne('lists', { _id: list }).syncRevision]);
      const result = kind === 1 ? { data: { gid: '123', name: 'Project' } }
        : kind === 2 ? { data: mode === 'missing' ? [] : [{ gid: '456' }], next_page: null }
        : !cursor ? { data: [other], next_page: { offset: 'next' } }
        : { data: [mode === 'duplicate' ? other : task], next_page: mode === 'repeat' ? { offset: 'next' } : null };
      return route.fulfill({ json: { result } });
    });
    for (mode of ['missing', 'duplicate', 'repeat']) {
      await open();
      await expect(page.locator('.js-pop-over .js-list-sync-error')).toBeVisible();
      expect(cards()).toHaveLength(0);
    }
    db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true, isAdmin: false } } });
    db.updateOne('users', { _id: user.id }, { $set: { emails: [{ address: 'reviewer@example.org', verified: true }] } });
    mode = '';
    for (const completed of [false, true]) {
      task.completed = completed;
      if (completed) Object.assign(task, { assignee: { name: 'Private' }, due_at: null, due_on: null, start_on: null, name: 'Published' });
      await open();
      await expect(output.locator('p')).toHaveCount(1);
      await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-issue').click()]);
      expect(cards()).toHaveLength(1);
      const [card] = cards();
      expect(card).toMatchObject({ title: task.name, description: 'Review', syncExternalId: task.gid,
        syncSourceKey: JSON.stringify(['asana', 'https://app.asana.com', '123/456']), syncIssueState: completed ? 'closed' : 'open' });
      expect(new Date(card.startAt).toISOString()).toBe('2027-01-03T00:00:00.000Z');
      expect(card.asanaSyncedMemberIds).toEqual([user.id]);
      if (completed) {
        expect(card.dueAt ?? null).toBeNull();
        expect(card.members).toEqual([user.id, user2.id]);
      } else {
        expect(new Date(card.dueAt).toISOString()).toBe(task.due_at);
        expect(card.members).toEqual([user.id]);
        db.updateOne('cards', { _id: card._id }, { $push: { members: user2.id } });
      }
    }
    task.assignee = null;
    await open();
    await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-issue').click()]);
    expect(cards()[0]).toMatchObject({ members: [user2.id], asanaSyncedMemberIds: [] });
    task.assignee = { email: 'reviewer@example.org' };
    db.updateOne('users', { _id: user2.id }, { $set: { emails: [{ address: task.assignee.email, verified: true }] } });
    await open();
    await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-issue').click()]);
    expect(cards()[0]).toMatchObject({ members: [user2.id], asanaSyncedMemberIds: [] });
    expect(await save({ projectKey: '123' })).toEqual({ result: { ok: true } });
    await open();
    await expect(output.locator('p')).toHaveCount(2);
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup imports nested Asana subtasks and preserves manual parents', async ({ boardPage: page, board }) => {
  const [list] = board.listIds;
  const config = { type: 'asana', projectKey: '123/456', token: 'synthetic-asana-token', fields: ['title', 'subtasks'] };
  const membership = gid => [{ project: { gid: '123' }, section: { gid } }];
  const root = { gid: '1', name: 'Root', parent: null, num_subtasks: 1, memberships: membership('456'), completed: false };
  const child = { ...root, gid: '2', name: 'Child', parent: { gid: '1' } };
  const leaf = { ...child, gid: '3', name: 'Leaf', memberships: [], num_subtasks: 0, parent: { gid: '2' } };
  const outside = { ...leaf, gid: '4', memberships: membership('457') };
  const cards = () => db.find('cards', { listId: list, syncSourceType: 'asana' });
  const output = page.locator('.js-pop-over .js-private-results');
  async function open() {
    await page.reload();
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await page.locator('.js-pop-over .js-private-preview').click();
  }
  async function apply() {
    await open();
    await expect(output.locator('p')).toHaveCount(3);
    await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-all').click()]);
  }
  try {
    expect(await (await page.request.post('/_methods/setListSyncSource', { data: [list, config] })).json()).toEqual({ result: { ok: true } });
    await page.route('**/_methods/repositoryIssuePage', route => {
      const [, , kind, cursor] = route.request().postDataJSON();
      const result = kind === 1 ? { data: { gid: '123', name: 'Project' } }
        : { next_page: null, data: kind === 2 ? [{ gid: '456' }] : kind === 3 ? [child, root]
          : cursor === '1:' ? [child] : [leaf, outside] };
      return route.fulfill({ json: { result } });
    });
    root.parent = { gid: '2' };
    await open();
    await expect(page.locator('.js-pop-over .js-list-sync-error')).toBeVisible();
    expect(cards()).toHaveLength(0);
    root.parent = null;
    await apply();
    const card = gid => cards().find(c => c.syncExternalId === gid);
    expect(card('2')).toMatchObject({ parentId: card('1')._id, parentIds: [card('1')._id], syncParentId: card('1')._id });
    expect(card('3')).toMatchObject({ parentId: card('2')._id, syncParentId: card('2')._id });
    const manual = db.findOne('cards', { boardId: board.boardId, syncSourceType: { $exists: false } });
    db.updateOne('cards', { _id: card('2')._id }, { $push: { parentIds: manual._id } });
    root.num_subtasks = 0;
    child.parent = null;
    await apply();
    expect(cards()).toHaveLength(3);
    expect(card('2')).toMatchObject({ parentId: manual._id, parentIds: [manual._id] });
    expect(card('2').syncParentId).toBeUndefined();
    root.num_subtasks = 1;
    child.parent = { gid: '1' };
    db.updateOne('cards', { _id: card('1')._id }, { $set: { parentId: card('3')._id } });
    await open();
    const [response] = await Promise.all([
      page.waitForResponse(r => r.url().endsWith('/github-issue')),
      output.locator('.js-import-github-issue').nth(1).click(),
    ]);
    expect(response.status()).toBe(409);
    expect(card('2').parentIds).toEqual([manual._id]);
    db.updateOne('cards', { _id: card('1')._id }, { $unset: { parentId: '' } });
    await apply();
    expect(card('2')).toMatchObject({ parentId: manual._id, parentIds: [manual._id, card('1')._id], syncParentId: card('1')._id });
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup verifies Todoist scope and maps scheduled dates, deadlines, subtasks and collaborators', async ({ boardPage: page, board, user }) => {
  const [list] = board.listIds;
  const config = { type: 'todoistapi', projectKey: 'P1/S2', token: 'synthetic-todoist-token',
    fields: ['title', 'description', 'startDate', 'dueDate', 'todoistPeople', 'subtasks'] };
  const save = async patch => (await page.request.post('/_methods/setListSyncSource', { data: [list, { ...config, ...patch }] })).json();
  const root = { id: 'A1', content: 'Root', description: 'Notes', project_id: 'P1', section_id: 'S2',
    parent_id: null, responsible_uid: 'U1', due: { datetime: '2027-01-03T02:00:00+03:00' }, deadline: { date: '2027-01-06' } };
  const child = { ...root, id: 'B2', content: 'Child', parent_id: 'A1', responsible_uid: null,
    deadline: null, due: { date: '2027-01-04T13:45:00' } };
  const cards = () => db.find('cards', { listId: list, syncSourceType: 'todoistapi' });
  const output = page.locator('.js-pop-over .js-private-results');
  async function open() {
    await page.reload();
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await expect(page.locator('.js-pop-over .js-list-sync-type')).toHaveText('Todoist');
    expect(await page.content()).not.toContain(config.token);
    await page.locator('.js-pop-over .js-private-preview').click();
  }
  async function apply() {
    await open();
    await expect(output.locator('p')).toHaveCount(2);
    await Promise.all([page.waitForEvent('load'), output.locator('.js-import-github-all').click()]);
    expect(cards()).toHaveLength(2);
  }
  try {
    for (const patch of [{ token: null }, { archiveCards: true }, { projectKey: 'P1/S2/3' }, { projectKey: 'P_1' },
      { fields: ['title', 'asanaPeople'] }, { fields: ['title', 'dueComplete'] }]) {
      expect(await save(patch)).toMatchObject({ error: 'invalid-sync-source' });
    }
    expect(await save({})).toEqual({ result: { ok: true } });
    db.updateOne('users', { _id: user.id }, { $set: { emails: [{ address: 'review@example.org', verified: true }] } });
    let mode;
    await page.route('**/_methods/repositoryIssuePage', route => {
      const [, , kind, cursor] = route.request().postDataJSON();
      const result = kind === 1 ? { id: 'P1', is_archived: mode === 'archived' }
        : kind === 2 ? { results: [{ id: 'S2', project_id: 'P1', is_deleted: mode === 'deleted' }], next_cursor: null }
        : kind === 4 ? { results: [{ id: 'U1', email: 'Review@example.org' }], next_cursor: null }
        : !cursor ? { results: [child], next_cursor: 'next' }
        : { results: [mode === 'outside' ? { ...root, section_id: 'S3' } : root], next_cursor: mode === 'repeat' ? 'next' : null };
      return route.fulfill({ json: { result } });
    });
    for (mode of ['archived', 'deleted', 'outside', 'repeat']) {
      await open();
      await expect(page.locator('.js-pop-over .js-list-sync-error')).toBeVisible();
      expect(cards()).toHaveLength(0);
    }
    mode = '';
    await apply();
    const card = id => cards().find(c => c.syncExternalId === id);
    expect(card('A1')).toMatchObject({ title: 'Root', description: 'Notes', members: [user.id], todoistSyncedMemberIds: [user.id],
      syncSourceKey: JSON.stringify(['todoistapi', 'https://api.todoist.com', 'P1/S2']) });
    expect(card('B2').parentId).toBe(card('A1')._id);
    expect(new Date(card('A1').startAt).toISOString()).toBe('2027-01-02T23:00:00.000Z');
    expect(new Date(card('A1').dueAt).toISOString()).toBe('2027-01-06T00:00:00.000Z');
    expect(new Date(card('B2').dueAt).toISOString()).toBe('2027-01-04T00:00:00.000Z');
    Object.assign(root, { deadline: null, responsible_uid: null });
    delete child.deadline;
    child.parent_id = null;
    await apply();
    expect(card('A1').startAt ?? null).toBeNull();
    expect(new Date(card('A1').dueAt).toISOString()).toBe('2027-01-02T23:00:00.000Z');
    expect(card('A1').members).toEqual([]);
    expect(card('B2').parentId).toBeFalsy();
    expect(new Date(card('B2').dueAt).toISOString()).toBe('2027-01-04T00:00:00.000Z');
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});

test('List Sync popup keeps Todoist task comments separate from project discussion', async ({ boardPage: page, board, user }) => {
  const [list] = board.listIds;
  const config = { type: 'todoistapi', projectKey: 'P1', token: 'synthetic-todoist-token', fields: ['title', 'comments'] };
  const save = async patch => (await page.request.post('/_methods/setListSyncSource', { data: [list, { ...config, ...patch }] })).json();
  const task = { id: 'T1', project_id: 'P1', section_id: 'S1', content: 'Valve', note_count: 2 };
  const note = { id: 'C1', content: 'Review', task_id: 'wrong', posted_at: '2027-01-03T02:00:00Z' };
  const kickoff = { id: 'A2', content: 'Kickoff', project_id: 'P1' };
  const output = page.locator('.js-pop-over .js-private-results');
  let projectReads = 0, taskReads = 0;
  async function open() {
    await page.reload();
    await page.locator('#js-list-' + list + ' .js-open-list-menu').click();
    await page.locator('.js-pop-over .js-list-sync').click();
    await page.locator('.js-pop-over .js-private-preview').click();
  }
  async function apply(count) {
    await open();
    await expect(output.locator('p')).toHaveCount(count);
    await Promise.all([page.waitForEvent('load'), output.locator(count === 1 ? '.js-import-github-issue' : '.js-import-github-all').click()]);
  }
  try {
    expect(await save({})).toEqual({ result: { ok: true } });
    await page.route('**/_methods/repositoryIssuePage', route => {
      const [, , kind, cursor] = route.request().postDataJSON();
      if (kind === 5) projectReads++;
      if (kind === 6) taskReads++;
      const result = kind === 1 ? { id: 'P1', name: 'Pumps' }
        : kind === 6 && cursor === 'T1:' ? { results: [{ ...note, id: 'C2', is_deleted: true }], next_cursor: 'more' }
        : { results: kind === 2 ? [{ id: 'S1', project_id: 'P1' }] : kind === 3 ? [task]
          : kind === 5 ? [kickoff] : cursor === 'T1:more' ? [note] : [], next_cursor: null };
      return route.fulfill({ json: { result } });
    });
    await open();
    await expect(page.locator('.js-pop-over .js-list-sync-error')).toBeVisible();
    expect(db.find('cards', { listId: list, syncSourceType: 'todoistapi' })).toHaveLength(0);
    note.task_id = 'T1';
    await apply(2);
    const card = id => db.findOne('cards', { listId: list, syncExternalId: id });
    const discussion = card('todoist-project:P1');
    expect(discussion.title).toBe('Pumps');
    const cardId = card('T1')._id;
    const comments = id => db.find('card_comments', { cardId: id });
    expect(comments(cardId)).toHaveLength(1);
    const [original] = comments(cardId);
    expect(original).toMatchObject({ syncCommentId: 'C1', text: 'Review' });
    expect(new Date(original.createdAt).toISOString()).toBe('2027-01-03T02:00:00.000Z');
    expect(comments(discussion._id)[0]).toMatchObject({ syncCommentId: 'A2', text: 'Kickoff' });
    db.insertOne('card_comments', { _id: cardId, boardId: board.boardId, cardId, userId: user.id, text: 'Local note', createdAt: new Date() });
    note.content = 'Revised';
    kickoff.content = 'Updated';
    await apply(2);
    expect(comments(cardId).map(row => row.text).sort()).toEqual(['Local note', 'Revised']);
    expect(db.findOne('card_comments', { _id: original._id }).text).toBe('Revised');
    expect(comments(discussion._id)).toHaveLength(1);
    expect(comments(discussion._id)[0].text).toBe('Updated');
    expect(await save({ projectKey: 'P1/S1' })).toEqual({ result: { ok: true } });
    await apply(1);
    expect(projectReads).toBe(2);
    expect(await save({ fields: ['title'] })).toEqual({ result: { ok: true } });
    const reads = taskReads;
    await apply(1);
    expect(taskReads).toBe(reads);
    expect(projectReads).toBe(2);
    expect(card('todoist-project:P1').archived).toBeFalsy();
  } finally {
    db.deleteMany('listSyncCredentials', { listId: list });
  }
});
