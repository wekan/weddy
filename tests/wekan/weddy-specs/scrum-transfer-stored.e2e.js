'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { unzipSync, strFromU8 } = require('fflate');

test('Board JSON and ZIP export and scope stored Scrum snapshots', async ({ request, user, board }) => {
  const boardId = board.boardId;
  const cards = db.find('cards', { boardId }).slice(0, 2);
  const sprintId = `stored-${boardId}`;
  const releaseId = `release-${boardId}`;
  const unrelated = `unrelated-${boardId}`;
  const at = new Date('2026-10-05T09:00:00.123Z');
  const snapshot = { at, stored: 'rows', chunks: 1, rowCount: 2, unit: 'points',
    completionPolicy: 'dueComplete', estimateSource: 'poker', totalEstimate: 8, missingEstimates: 0 };
  db.insertOne('scrumSprints', {
    _id: sprintId, boardId, name: 'Stored rows', state: 'closed', revision: 1,
    startedAt: at, completedAt: at, startSnapshot: snapshot, closeSnapshot: snapshot,
  });
  db.insertOne('scrumSprints', {
    _id: unrelated, boardId, name: 'Unrelated', state: 'planned', revision: 1,
  });
  try {
    for (const card of cards) {
      db.updateOne('cards', { _id: card._id }, { $set: { scrum: { sprintId, releaseId } } });
    }
    for (const kind of ['start', 'close', 'daily']) {
      db.insertOne('scrumSnapshotRows', {
        _id: `${sprintId}-${kind}`, boardId, sprintId, kind, at, chunk: 0,
        rows: cards.map(card => ({
          cardId: card._id, listId: card.listId, estimate: 4, done: kind === 'close', archived: false,
        })),
      });
    }
    db.insertOne('scrumDailySnapshots', {
      _id: `daily-${boardId}`, boardId, sprintId, startedAt: at, capturedAt: at,
      day: '2026-10-05', consistency: 'observed', snapshot,
    });
    db.insertOne('scrumReleases', {
      _id: releaseId, boardId, name: 'Release', state: 'planned', revision: 1,
    });
    db.insertOne('scrumEvents', {
      _id: `review-${boardId}`, boardId, sprintId, kind: 'review', name: 'Review',
      startsAt: at, revision: 1, followUpCardIds: cards.map(card => card._id),
    });
    const headers = { Authorization: `Bearer ${user.token}` };
    const get = async (params = '', zipped = false) => {
      const route = zipped ? 'exportZip' : 'export';
      const response = await request.get(`/api/boards/${boardId}/${route}${params}`, { headers });
      expect(response.status()).toBe(200);
      if (!zipped) return response.json();
      const archive = unzipSync(new Uint8Array(await response.body()));
      expect(archive['wekan.json']).toBeDefined();
      return JSON.parse(strFromU8(archive['wekan.json']));
    };
    const full = await get();
    expect(full.scrumTransfer.format).toBe('wekan-scrum-2');
    expect(full.scrumTransfer.sprints).toHaveLength(2);
    expect(full.scrumTransferLosses).toEqual([]);
    const closed = full.scrumTransfer.sprints.find(row => row._id === sprintId);
    expect(closed.revision).toBeUndefined();
    expect(closed.closeSnapshot.at).toBe(at.toISOString());
    expect(closed.closeSnapshot.stored).toBeUndefined();
    expect(closed.closeSnapshot.cards).toHaveLength(2);

    expect(full.scrumTransfer.dailyObservations[0]).toMatchObject({
      sprintId, capturedAt: at.toISOString(), snapshot: { totalEstimate: 8 },
    });
    expect(full.scrumTransfer.dailyObservations[0].boardId).toBeUndefined();
    expect(full.scrumTransfer.releases.map(row => row._id)).toEqual([releaseId]);

    const cardScope = `?cardId=${cards[0]._id}`;
    const scoped = await get(cardScope);
    expect(scoped.scrumTransfer.sprints.map(row => row._id)).toEqual([sprintId]);
    expect(scoped.scrumTransfer.sprints[0].closeSnapshot).toMatchObject({
      partial: true, totalEstimate: 4, cards: [{ cardId: cards[0]._id }],
    });
    expect(scoped.scrumTransferLosses).toContainEqual({
      path: `sprints.${sprintId}.closeSnapshot`, sourceId: cards[1]._id, reason: 'card-or-list-not-exported',
    });
    expect(scoped.scrumTransfer.dailyObservations[0].snapshot).toMatchObject({
      partial: true, totalEstimate: 4, cards: [{ cardId: cards[0]._id }],
    });
    expect(scoped.scrumTransfer.events[0].followUpCardIds).toEqual([cards[0]._id]);
    const selectedFields = '?fields=board-header,description';
    const omitted = await get(selectedFields);
    expect(omitted.scrumTransfer).toBeUndefined();
    expect((await get(selectedFields, true)).scrumTransfer).toBeUndefined();
    for (const [scope, json] of [['', full], [cardScope, scoped]]) {
      const zipped = await get(scope, true);
      expect(zipped.scrumTransfer).toEqual(json.scrumTransfer);
      expect(zipped.scrumTransferLosses).toEqual(json.scrumTransferLosses);
    }
    const allBoards = await request.get(`/api/export-all-boards/wekan?boardIds=${boardId}`, { headers });
    expect(allBoards.status()).toBe(200);
    const allFiles = unzipSync(new Uint8Array(await allBoards.body()));
    const boardFiles = Object.keys(allFiles).filter(path => path.endsWith('.json'));
    expect(boardFiles).toHaveLength(1);
    const exported = JSON.parse(strFromU8(allFiles[boardFiles[0]]));
    expect(exported.scrumTransfer).toEqual(full.scrumTransfer);
    expect(exported.scrumTransferLosses).toEqual(full.scrumTransferLosses);
  } finally {
    db.deleteMany('scrumSnapshotRows', { boardId, sprintId });
    for (const collection of ['scrumDailySnapshots', 'scrumEvents', 'scrumReleases']) {
      db.deleteMany(collection, { boardId });
    }
    db.deleteMany('scrumSprints', { boardId, _id: { $in: [sprintId, unrelated] } });
  }
});
