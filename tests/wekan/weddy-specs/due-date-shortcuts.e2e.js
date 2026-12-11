'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { openBoard } = require('../tests/playwright/helpers/auth');

test.use({ timezoneId: 'America/New_York' });

for (const firstDay of [0, 3]) test(`due shortcuts select local calendar boundaries, switch and clear (week starts on ${firstDay})`, async ({ loggedInPage: page, board, user }) => {
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.startDayOfWeek': firstDay } });
  const bounds = await page.evaluate(firstDay => {
    const at = new Date();
    const weekEnd = new Date(at); weekEnd.setHours(0, 0, 0, 0); weekEnd.setDate(weekEnd.getDate() - (weekEnd.getDay() - firstDay + 7) % 7);
    const weekStart = new Date(weekEnd); weekStart.setDate(weekStart.getDate() - 7);
    const monthStart = new Date(at.getFullYear(), at.getMonth() + 1, 1);
    const monthEnd = new Date(at.getFullYear(), at.getMonth() + 2, 1);
    return { weekStart: +weekStart, weekEnd: +weekEnd, monthStart: +monthStart, monthEnd: +monthEnd };
  }, firstDay);
  const cards = db.find('cards', { boardId: board.boardId });
  const [week, month, missing] = cards;
  const edge = db.uid('card');
  db.insertOne('cards', { ...week, _id: edge, title: 'Exclusive week end', dueAt: new Date(bounds.weekEnd) });
  const monthEdge = db.uid('card');
  db.insertOne('cards', { ...month, _id: monthEdge, title: 'Exclusive month end', dueAt: new Date(bounds.monthEnd) });
  db.updateOne('cards', { _id: week._id }, { $set: { dueAt: new Date(bounds.weekStart) } });
  db.updateOne('cards', { _id: month._id }, { $set: { dueAt: new Date(bounds.monthStart) } });
  db.updateOne('cards', { _id: missing._id }, { $set: { dueAt: null } });
  await openBoard(page, board.boardId, board.slug);
  await page.locator('.js-open-filter-view').click();
  const expectCards = ids => expect.poll(() => page.locator('.board-canvas .js-minicard')
    .evaluateAll(rows => rows.map(row => row.dataset.cardId).sort())).toEqual([...ids].sort());
  await page.locator('.js-toggle-due-previous-week-filter').click();
  await expectCards([week._id]);
  await page.locator('.js-toggle-due-next-month-filter').click();
  await expectCards([month._id]);
  await page.locator('.js-toggle-due-previous-week-filter').click();
  await expectCards([week._id]);
  await page.locator('.js-due-unrestricted').check();
  await expectCards([...cards.map(card => card._id), edge, monthEdge]);
  for (const card of cards) expect(db.findOne('cards', { _id: card._id }).archived).toBe(false);
});
