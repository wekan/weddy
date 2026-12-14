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
  expect(db.findOne('cards', { _id: source._id })).toMatchObject(syncState);
});
