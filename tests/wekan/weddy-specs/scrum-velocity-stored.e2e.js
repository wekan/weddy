'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const Excel = require('@wekanteam/exceljs');

test('Scrum velocity exports stored sprint snapshot rows', async ({ request, user2, board }) => {
  const boardId = board.boardId;
  const [card, hidden] = db.find('cards', { boardId });
  db.updateOne('boards', { _id: boardId }, { $push: {
    members: { userId: user2.id, isActive: true, isReadAssignedOnly: true },
  } });
  db.updateOne('cards', { _id: card._id }, { $set: { assignees: [user2.id] } });
  const sprintId = `stored-${boardId}`;
  const at = new Date();
  const snapshot = { at, stored: 'rows', chunks: 1, rowCount: 2, unit: 'points',
    completionPolicy: 'dueComplete', estimateSource: 'poker', totalEstimate: 1003, missingEstimates: 0 };
  db.insertOne('scrumSprints', {
    _id: sprintId, boardId, name: 'Stored rows', state: 'closed', revision: 1,
    startSnapshot: snapshot, closeSnapshot: snapshot,
  });
  try {
    for (const kind of ['start', 'close']) {
      db.insertOne('scrumSnapshotRows', {
        _id: `${sprintId}-${kind}`, boardId, sprintId, kind, at, chunk: 0,
        rows: [
          { cardId: card._id, listId: card.listId, estimate: 4, done: kind === 'close' },
          { cardId: hidden._id, listId: hidden.listId, estimate: 999, done: kind === 'close' },
        ],
      });
    }
    const response = await request.get(`/api/boards/${boardId}/charts/scrumVelocity/exportExcel`, {
      headers: { Authorization: `Bearer ${user2.token}` },
    });
    expect(response.status()).toBe(200);
    const workbook = new Excel.Workbook();
    await workbook.xlsx.load(await response.body());
    const sprint = workbook.worksheets[0].getColumn(1).values.findIndex(value => typeof value === 'string' && value.startsWith('Stored rows'));
    expect(sprint).toBeGreaterThan(0);
    const row = workbook.worksheets[0].getRow(sprint);
    expect(row.getCell(3).value).toBe(1);
    expect(row.getCell(4).value).toBe(4);
    expect(row.getCell(6).value).toBe(1);
    expect(row.getCell(7).value).toBe(4);
  } finally {
    db.deleteMany('scrumSnapshotRows', { boardId, sprintId });
    db.deleteMany('scrumSprints', { boardId, _id: sprintId });
  }
});
