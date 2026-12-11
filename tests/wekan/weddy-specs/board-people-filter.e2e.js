'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('board people filters combine roles and support keyboard selection', async ({ boardPage: page, board, user, user2 }) => {
  db.addBoardMember({ boardId: board.boardId, userId: user2.id });
  const cards = db.find('cards', { boardId: board.boardId });
  const [a, b, c] = cards;
  db.updateOne('cards', { _id: a._id }, { $set: { members: [user.id], assignees: [user2.id], userId: user.id } });
  db.updateOne('cards', { _id: b._id }, { $set: { members: [user.id], assignees: [user.id], userId: user2.id } });
  db.updateOne('cards', { _id: c._id }, { $set: { members: [], assignees: [], userId: user.id } });
  await page.reload();
  await page.locator('.js-open-filter-view').click();
  const choice = (kind, id) => page.locator(`.js-toggle-${kind}-filter[data-filter-id="${id}"] input`);
  async function toggle(kind, id, checked) {
    const input = choice(kind, id);
    await input.focus();
    await page.keyboard.press('Space');
    if (checked) await expect(input).toBeChecked();
    else await expect(input).not.toBeChecked();
  }
  const visible = () => page.locator('.board-canvas .js-minicard').evaluateAll(rows => rows.map(row => row.dataset.cardId).sort());
  const shows = (...shown) => expect.poll(visible).toEqual(shown.map(card => card._id).sort());
  await toggle('member', user.id, true);
  await shows(a, b);
  await toggle('assignee', user2.id, true);
  await shows(a);
  await toggle('assignee', user.id, true);
  await shows(a, b);
  await toggle('creator', user2.id, true);
  await shows(b);
  await page.locator('.js-clear-all').click();
  await shows(a, b, c);
  await toggle('member', '__none__', true);
  await toggle('assignee', '__none__', true);
  await shows(c);
  await page.reload();
  await expect(choice('member', '__none__')).toBeChecked();
  await expect(choice('assignee', '__none__')).toBeChecked();
  await shows(c);
});
