'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('minicard time displays duration and overtime when enabled', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const selector = { _id: card._id };
  const mini = page.locator('.js-minicard[data-card-id="' + card._id + '"]');
  const badge = mini.locator('.card-time');
  const setTime = (spentTime, isOvertime) =>
    db.updateOne('cards', selector, { $set: { spentTime, isOvertime } });

  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsSpentTimeOnMinicard: true } });
  setTime(25.5, true);
  await page.reload();
  await expect(badge).toHaveText('1d1h30m');
  await expect(badge).toHaveClass(/card-label-red/);

  setTime(0.5, false);
  await page.reload();
  await expect(badge).toHaveText('30m');
  await expect(badge).toHaveClass(/card-label-green/);

  setTime(0, false);
  await page.reload();
  await expect(mini).toBeVisible();
  await expect(badge).toHaveCount(0);

  setTime(0.5, false);
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsSpentTimeOnMinicard: false } });
  await page.reload();
  await expect(mini).toBeVisible();
  await expect(badge).toHaveCount(0);
});

test('linked minicards show spent time only while the source card is readable', async ({ boardPage: page, board, user, user2 }) => {
  const sourceBoard = db.seedBoard({ ownerId: user2.id, cardTitlesPerList: [['Source card']] });
  const source = db.findOne('cards', { boardId: sourceBoard.boardId });
  const link = db.uid('linked-card');
  try {
    db.updateOne('boards', { _id: sourceBoard.boardId }, { $set: { permission: 'private' } });
    db.updateOne('cards', { _id: source._id }, { $set: { type: 'cardType-card', spentTime: 25.5, isOvertime: true } });
    db.addBoardMember({ boardId: sourceBoard.boardId, userId: user.id });
    db.insertOne('cards', {
      _id: link, boardId: board.boardId, listId: board.listIds[0], swimlaneId: board.swimlaneId,
      type: 'cardType-linkedCard', linkedId: source._id, title: 'Linked card', archived: false, sort: 900,
    });
    db.updateOne('boards', { _id: board.boardId }, { $set: { allowsSpentTimeOnMinicard: true } });
    await page.reload();
    const mini = page.locator('.js-minicard[data-card-id="' + link + '"]');
    const badge = mini.locator('.card-time');
    await expect(badge).toHaveText('1d1h30m');
    await expect(badge).toHaveClass(/card-label-red/);

    db.updateOne('boards', { _id: sourceBoard.boardId }, { $pull: { members: { userId: user.id } } });
    await page.reload();
    await expect(mini).toBeVisible();
    await expect(badge).toHaveCount(0);
  } finally {
    db.cleanup({ boardIds: [sourceBoard.boardId] });
  }
});

test('minicard timer badges show active Flowtime and Pomodoro counts', async ({ boardPage: page, board }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  const started = new Date();
  db.updateOne('boards', { _id: board.boardId }, { $set: {
    allowsFlowtimeOnMinicard: true, allowsPomodoroOnMinicard: true,
  } });
  db.updateOne('cards', selector, { $set: {
    flowStartAt: started, flowInterruptions: 2,
    pomodoroStartAt: started, pomodoroPhase: 'work', pomodoroCount: 3,
  } });
  await page.reload();
  const mini = page.locator('.js-minicard[data-card-id="' + card._id + '"]');
  await expect(mini.locator('.minicard-flowtime')).toHaveText('2 interruptions');
  await expect(mini.locator('.minicard-pomodoro')).toHaveText('3 completed');

  db.updateOne('boards', { _id: board.boardId }, { $set: {
    allowsFlowtimeOnMinicard: false, allowsPomodoroOnMinicard: false,
  } });
  await page.reload();
  await expect(mini).toBeVisible();
  await expect(mini.locator('.minicard-flowtime, .minicard-pomodoro')).toHaveCount(0);
  expect(db.findOne('cards', selector)).toMatchObject({
    flowStartAt: started.toISOString(), flowInterruptions: 2,
    pomodoroStartAt: started.toISOString(), pomodoroPhase: 'work', pomodoroCount: 3,
  });

  db.updateOne('boards', { _id: board.boardId }, { $set: {
    allowsFlowtimeOnMinicard: true, allowsPomodoroOnMinicard: true,
  } });
  await page.reload();
  await expect(mini.locator('.minicard-flowtime')).toHaveText('2 interruptions');
  await expect(mini.locator('.minicard-pomodoro')).toHaveText('3 completed');

  db.updateOne('cards', selector, { $unset: { flowStartAt: '', pomodoroPhase: '' } });
  await page.reload();
  await expect(mini).toBeVisible();
  await expect(mini.locator('.minicard-flowtime, .minicard-pomodoro')).toHaveCount(0);
});
