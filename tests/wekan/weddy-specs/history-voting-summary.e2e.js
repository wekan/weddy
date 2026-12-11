'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('History shows vote questions and poker estimate transitions without voter lists', async ({ boardPage: page, board, user }) => {
  const boardId = board.boardId;
  const card = db.findOne('cards', { boardId });
  const fixtures = [
    ['vote', { question: 'Ship <today>?', positive: ['hidden-voter'] },
      { question: 'Ship tomorrow?', negative: ['hidden-voter'] }, 'Ship <today>? → Ship tomorrow?'],
    ['poker', { estimation: 0, zero: ['hidden-voter'] },
      { estimation: 3.5 }, '0 → 3.5'],
  ];
  const ids = [];
  try {
    for (const [field, before, after] of fixtures) {
      const id = db.uid('voting-history');
      ids.push(id);
      db.insertOne('changeHistory', {
        _id: id, boardId, entityType: 'card', entityId: card._id, cardId: card._id,
        group: 'customFields', changeType: 'edited', userId: user.id, createdAt: new Date(),
        previousContent: { field, value: before }, newContent: { field, value: after },
      });
    }
    await page.goto(`/b/${boardId}/history?card=${card._id}`);
    for (const [index, id] of ids.entries()) {
      await expect(page.locator(`.js-history-row[data-id="${id}"] .history-content`))
        .toHaveText(fixtures[index][3]);
    }
    await expect(page.locator('.history-rows')).not.toContainText('hidden-voter');
  } finally {
    db.deleteMany('changeHistory', { _id: { $in: ids } });
  }
});
