'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { dragCardOnto } = require('../tests/playwright/helpers/dragSort');

test('reopened lists accept and release cards before and after a reload', async ({ boardPage: page, board }) => {
  const [first, second, third] = board.listIds;
  const list = id => page.locator(`#js-list-${id}`);
  const card = (id, title) => list(id).locator('.js-minicard', { hasText: title });
  const moving = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  let source = first;
  for (const destination of [third, first]) {
    const collapse = list(second).locator('.js-collapse');
    await collapse.click();
    await expect(list(second)).toHaveClass(/list-collapsed/);
    await expect(card(second, 'Beta Card')).toBeHidden();
    if (source !== first) {
      await page.reload();
      await expect(list(second)).toHaveClass(/list-collapsed/);
    }
    await collapse.click();
    await expect(card(second, 'Beta Card')).toBeVisible();

    await dragCardOnto(page, card(source, 'Alpha Card'), card(second, 'Beta Card'));
    await expect.poll(() => db.findOne('cards', { _id: moving._id }).listId).toBe(second);
    await expect(card(second, 'Alpha Card')).toBeVisible();

    const target = destination === third ? card(third, 'Gamma Card') : list(first).locator('.js-minicards');
    await dragCardOnto(page, card(second, 'Alpha Card'), target);
    await expect.poll(() => db.findOne('cards', { _id: moving._id }).listId).toBe(destination);
    await expect(card(destination, 'Alpha Card')).toBeVisible();
    source = destination;
  }
});
