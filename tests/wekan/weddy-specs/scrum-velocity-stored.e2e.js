'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const Excel = require('@wekanteam/exceljs');

test('Scrum velocity and sprint reports export stored snapshot rows', async ({ request, user2, board }) => {
  const boardId = board.boardId;
  const [card, hidden] = db.find('cards', { boardId });
  db.updateOne('boards', { _id: boardId }, { $push: {
    members: { userId: user2.id, isActive: true, isReadAssignedOnly: true },
  } });
  db.updateOne('cards', { _id: card._id }, { $set: { assignees: [user2.id] } });
  const sprintId = `stored-${boardId}`;
  const at = new Date();
  const snapshot = { at, stored: 'rows', chunks: 1, rowCount: 2, unit: 'points',
    completionPolicy: 'dueComplete', estimateSource: 'poker', workingDays: [1, 2, 3, 4, 5],
    totalEstimate: 1003, missingEstimates: 0 };
  db.insertOne('scrumSprints', {
    _id: sprintId, boardId, name: 'Stored rows', state: 'closed', revision: 1,
    startSnapshot: snapshot, closeSnapshot: snapshot,
    plannedStart: new Date('2026-10-01T00:00:00Z'), plannedEnd: new Date('2026-10-05T00:00:00Z'),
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
    db.insertOne('scrumSprints', {
      _id: `other-${sprintId}`, boardId, name: 'Other sprint', state: 'closed',
      startSnapshot: { ...snapshot, stored: null, cards: [] },
      closeSnapshot: { ...snapshot, stored: null, cards: [] },
    });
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

    const base = `/api/boards/${boardId}/charts/scrumSprint`;
    const headers = { Authorization: `Bearer ${user2.token}` };
    const scoped = await request.get(`${base}/exportExcel?sprintId=${sprintId}`, { headers });
    expect(scoped.status()).toBe(200);
    const single = new Excel.Workbook();
    await single.xlsx.load(await scoped.body());
    const names = single.worksheets[0].getColumn(1).values;
    expect(names.join(' ')).not.toContain('Other sprint');
    const selected = names.findIndex(value => typeof value === 'string' && value.startsWith('Stored rows'));
    expect(selected).toBeGreaterThan(0);
    const scopedRow = single.worksheets[0].getRow(selected);
    expect(scopedRow.getCell('D').value).toBe(4);
    expect(scopedRow.getCell('R').value).toBe(3);
    expect(scopedRow.getCell('S').value).toBe('poker');
    expect(scopedRow.getCell('U').value).toBe('dueComplete');
    expect(scopedRow.getCell('W').value).toBe(4);
    const pdf = await request.get(`${base}/exportPDF?sprintId=${sprintId}`, { headers });
    expect(pdf.status()).toBe(200);
    expect((await pdf.body()).subarray(0, 4).toString()).toBe('%PDF');
    const missing = await request.get(`${base}/exportExcel?sprintId=missing`, { headers });
    expect(missing.status()).toBe(400);
  } finally {
    db.deleteMany('scrumSnapshotRows', { boardId, sprintId });
    db.deleteMany('scrumSprints', { boardId });
  }
});
