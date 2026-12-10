'use strict';
// Sprints have no card cap (maintainer decision of 2026-10-03): snapshot rows,
// the rollover plan and the History of a close are kept in bounded chunks
// (server/lib/scrumSnapshotStore.js, server/lib/scrumRolloverStore.js,
// models/lib/scrumHistory.js historyParts). These used to refuse a sprint over
// 10,000 cards and a close whose metadata outgrew one document.
const { test, expect } = require('../fixtures');
const db = require('../helpers/db');
const { loginWithToken, openBoard } = require('../helpers/auth');
const call = (page, method, ...args) => page.evaluate(async ({ method, args }) => {
  try { return await Meteor.callAsync(method, ...args); }
  catch (error) { throw new Error(`${error.error}: ${error.reason || error.message}`); }
}, { method, args });

test('a sprint past the old 10,000-card limit starts and closes, with its rows outside the sprint', async ({ page, user, board }) => {
  test.setTimeout(300000);
  const extra = { boardId: board.boardId, snapshotLimitFixture: true };
  try {
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, board.boardId, board.slug);
    const sprint = await call(page, 'scrum.saveSprint', board.boardId, null,
      { name: 'Large sprint', plannedStart: '2026-09-01', plannedEnd: '2026-09-30' }, null);
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator('.pop-over .js-open-sprints-view').click();
    await page.locator('.js-scrum-sprint').selectOption(sprint._id);
    const card = db.find('cards', { boardId: board.boardId })[0];
    db.insertMany('cards', Array.from({ length: 10001 }, (_, i) => ({ ...extra,
      _id: `${sprint._id}-extra-${i}`, listId: card.listId, swimlaneId: card.swimlaneId, archived: false,
      dueComplete: i % 2 === 0, scrum: { sprintId: sprint._id } })));
    const active = await call(page, 'scrum.startSprint', board.boardId, sprint._id, sprint.revision);
    expect(active.startSnapshot.rowCount).toBe(10001);
    expect(active.startSnapshot.cards).toBeUndefined();
    const stored = db.findOne('scrumSprints', { _id: sprint._id });
    expect(stored.startSnapshot.stored).toBe('rows');
    expect(db.find('scrumSnapshotRows', { sprintId: sprint._id, kind: 'start' }, { _id: 1 }).length).toBe(6);
    // The close returns at once; the cards follow in the background, and the
    // Scrum view shows how far (decision of 2026-10-03).
    const returned = await call(page, 'scrum.closeSprint', board.boardId, sprint._id, active.revision, null);
    expect([returned.state, returned.rolloverPending, returned.rolloverTotal]).toEqual(['closed', true, 10001]);
    await page.reload({ waitUntil: 'domcontentloaded' });
    const progress = page.locator('.js-scrum-rollover-progress');
    // A fast worker can finish while the Sprints page is being rendered.
    if (await progress.count()) {
      await expect(progress).toContainText('of 10001');
      await expect(progress).toHaveCount(0, { timeout: 120000 });
    }
    await expect.poll(() => db.findOne('scrumSprints', { _id: sprint._id }).rolloverPending,
      { timeout: 120000 }).toBeUndefined();
    const closed = db.findOne('scrumSprints', { _id: sprint._id });
    expect(closed.state).toBe('closed');
    expect(closed.rolloverPending).toBeUndefined();
    expect(closed.rolloverTotal).toBeUndefined();
    expect(db.find('scrumRolloverRows', { sprintId: sprint._id }, { _id: 1 })).toHaveLength(0);
    expect(db.find('cards', { ...extra, 'scrum.sprintId': sprint._id }, { _id: 1 })).toHaveLength(0);
    // The board data carries the report, never the rows.
    const data = await call(page, 'scrum.getBoardData', board.boardId);
    const sent = data.sprints.find(row => row._id === sprint._id);
    expect(sent.report.committed.count).toBe(10001);
    expect(sent.closeSnapshot.cards).toBeUndefined();
    expect(sent.reportTotals).toBeUndefined();
  } finally {
    db.deleteMany('cards', extra);
    db.deleteMany('scrumSprints', { boardId: board.boardId });
    db.deleteMany('scrumSnapshotRows', { boardId: board.boardId });
  }
});

test('a close whose card metadata outgrows one document is recorded in bounded History rows', async ({ page, user, board }) => {
  test.setTimeout(300000);
  const extra = { boardId: board.boardId, snapshotByteFixture: true };
  try {
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, board.boardId, board.slug);
    const sprint = await call(page, 'scrum.saveSprint', board.boardId, null,
      { name: 'Metadata byte budget', plannedStart: '2026-09-01', plannedEnd: '2026-09-30' }, null);
    const card = db.find('cards', { boardId: board.boardId })[0];
    db.insertMany('cards', Array.from({ length: 800 }, (_, i) => ({ ...extra,
      _id: `${sprint._id}-bytes-${i}`, listId: card.listId, swimlaneId: card.swimlaneId, archived: false,
      scrum: { sprintId: sprint._id, acceptanceCriteria: 'x'.repeat(10000) } })));
    const active = await call(page, 'scrum.startSprint', board.boardId, sprint._id, sprint.revision);
    expect(active.startSnapshot.rowCount).toBe(800);
    await call(page, 'scrum.closeSprint', board.boardId, sprint._id, active.revision, null);
    expect(db.findOne('scrumSprints', { _id: sprint._id }).state).toBe('closed');
    expect(db.find('cards', { ...extra, 'scrum.sprintId': sprint._id }, { _id: 1 })).toHaveLength(0);
    // About 16 MB of metadata on each side: several rows of one batch.
    const rows = db.find('changeHistory', { boardId: board.boardId, entityType: 'scrum', batchId: { $ne: null }, isCheckpoint: { $ne: true } });
    expect(rows.length).toBeGreaterThan(1);
    expect(new Set(rows.map(row => row.batchId)).size).toBe(1);
    // Simulate an interrupted undo after one card in the newest History row was restored.
    const dates=value=>{
      if(typeof value==='string' && /^\d{4}-\d\d-\d\dT/.test(value)) return new Date(value);
      if(Array.isArray(value)) return value.map(dates);
      if(value && typeof value==='object') return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,dates(item)]));
      return value;
    };
    const ordered=rows.sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
    const completed=ordered[0];
    const source=ordered[1];
    const completedCards=completed.previousContent.records.filter(record=>record.type==='card');
    db.runOps(completedCards.map(record=>({collection:'cards',method:'updateOne',filter:{_id:record.id},
      update:{$set:{scrum:record.document.scrum},$inc:{scrumRevision:1}}})));
    const completedSprint=completed.previousContent.records.find(record=>record.type==='scrum-sprint');
    if(completedSprint){
      const {_id,...fields}=completedSprint.document;
      const live=db.findOne('scrumSprints',{_id});
      const replacement={...fields,revision:live.revision+1};
      const unset=Object.fromEntries(['completedAt','closedFromRevision','rolloverSprintId','closeSnapshot']
        .filter(key=>!(key in replacement)).map(key=>[key,'']));
      db.updateOne('scrumSprints',{_id},{$set:dates(replacement),$unset:unset});
    }
    const completedAt=new Date();
    db.updateOne('changeHistory',{_id:completed._id},{$set:{undone:true,undoneAt:completedAt}});
    const completedCard=completedCards[0];
    const completedRevision=db.findOne('cards',{_id:completedCard.id}).scrumRevision;
    const revisions=source.newContent.records.map(record=>{
      const doc=db.findOne(record.type==='card'?'cards':'scrumSprints',{_id:record.id});
      return record.type==='card'?doc.scrumRevision:doc.revision;
    });
    db.insertOne('scrumHistoryPending',dates({_id:board.boardId,rowId:source._id,direction:'undo',userId:user.id,
      content:source.previousContent,before:source.newContent,revisions}));
    const applied=source.previousContent.records.find(record=>record.type==='card');
    db.updateOne('cards',{_id:applied.id},{$set:{scrum:applied.document.scrum},$inc:{scrumRevision:1}});
    const appliedRevision=db.findOne('cards',{_id:applied.id}).scrumRevision;
    if (process.env.WELITE_TEST_RESULTS) {
      const current = db.findOne('cards', { _id: completedCard.id });
      const edited = { ...current.scrum, issueType: 'Bug' };
      db.updateOne('cards', { _id: completedCard.id }, { $set: { scrum: edited }, $inc: { scrumRevision: 1 } });
      await expect(call(page, 'changeHistory.undoLast', board.boardId)).rejects.toThrow(/scrum-conflict/);
      expect(db.findOne('cards', { _id: completedCard.id }).scrum).toEqual(edited);
      expect(db.findOne('cards', { _id: applied.id }).scrumRevision).toBe(appliedRevision);
      expect(db.findOne('scrumHistoryPending', { _id: board.boardId }).rowId).toBe(source._id);
      expect(db.findOne('changeHistory', { _id: source._id }).undone).toBe(false);
      db.updateOne('cards', { _id: completedCard.id }, {
        $set: { scrum: current.scrum, scrumRevision: current.scrumRevision },
      });
    }
    // One undo reverses the whole close.
    // Several rows: the rest of them are undone in the background.
    await call(page, 'changeHistory.undoLast', board.boardId);
    await expect.poll(() => db.findOne('scrumSprints', { _id: sprint._id }).state, { timeout: 120000 }).toBe('active');
    await expect.poll(() => db.findOne('scrumBatchJobs', { _id: board.boardId }), { timeout: 120000 }).toBeFalsy();
    expect(db.find('cards', { ...extra, 'scrum.sprintId': sprint._id }, { _id: 1 })).toHaveLength(800);
    expect(db.findOne('cards',{_id:applied.id}).scrumRevision).toBe(appliedRevision);
    expect(db.findOne('cards',{_id:completedCard.id}).scrumRevision).toBe(completedRevision);
    expect(new Date(db.findOne('changeHistory',{_id:completed._id}).undoneAt)).toEqual(completedAt);
    expect(db.findOne('scrumHistoryPending',{_id:board.boardId})).toBeNull();

    const redoSource = db.findOne('changeHistory', { _id: source._id });
    const redoRevisions = redoSource.newContent.records.map(record => {
      const doc = db.findOne(record.type === 'card' ? 'cards' : 'scrumSprints', { _id: record.id });
      return record.type === 'card' ? doc.scrumRevision : doc.revision;
    });
    db.insertOne('scrumHistoryPending', dates({
      _id: board.boardId, rowId: redoSource._id, direction: 'redo', userId: user.id,
      content: redoSource.newContent, before: redoSource.previousContent, revisions: redoRevisions,
    }));
    const replayed = redoSource.newContent.records.find(record => record.id === applied.id);
    db.updateOne('cards', { _id: replayed.id }, { $set: { scrum: replayed.document.scrum }, $inc: { scrumRevision: 1 } });
    const replayedRevision = db.findOne('cards', { _id: replayed.id }).scrumRevision;
    await call(page, 'changeHistory.redoLast', board.boardId);
    await expect.poll(() => db.findOne('scrumBatchJobs', { _id: board.boardId }), { timeout: 120000 }).toBeFalsy();
    expect(db.findOne('scrumSprints', { _id: sprint._id }).state).toBe('closed');
    expect(db.countDocuments('cards', { ...extra, 'scrum.sprintId': sprint._id })).toBe(0);
    expect(db.findOne('cards', { _id: replayed.id }).scrumRevision).toBe(replayedRevision);
    expect(db.findOne('scrumHistoryPending', { _id: board.boardId })).toBeNull();
  } finally {
    db.deleteMany('cards', extra);
    db.deleteMany('scrumSprints', { boardId: board.boardId });
    db.deleteMany('scrumSnapshotRows', { boardId: board.boardId });
    db.deleteMany('changeHistory', { boardId: board.boardId });
    db.deleteOne('scrumHistoryPending',{_id:board.boardId});
  }
});

test('the Scrum view shows a large undo running in the background, and one that stopped', async ({ page, user, board }) => {
  const base = { _id: board.boardId, boardId: board.boardId, userId: user.id, direction: 'undo', batchId: 'scrum-close-x-1',
    requestId: null, index: 3, startedAt: new Date() };
  try {
    db.insertOne('scrumBatchJobs', { ...base, done: 3, total: 12, state: 'running' });
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, board.boardId, board.slug);
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator('.pop-over .js-open-sprints-view').click();
    const job = page.locator('.js-scrum-history-job');
    await expect(job).toContainText('3 of 12');
    await expect(job.locator('.scrum-progress-bar')).toHaveAttribute('style', /width: 25%/);
    // It moves on without a reload: the view polls while it runs.
    db.updateOne('scrumBatchJobs', { _id: board.boardId }, { $set: { done: 9 } });
    await expect(job).toContainText('9 of 12', { timeout: 15000 });
    db.updateOne('scrumBatchJobs', { _id: board.boardId }, { $set: { state: 'failed', error: 'lost connection' } });
    await expect(job).toContainText('lost connection', { timeout: 15000 });
    await expect(job).toContainText('Press undo or redo again');
  } finally {
    db.deleteMany('scrumBatchJobs', { _id: board.boardId });
  }
});
