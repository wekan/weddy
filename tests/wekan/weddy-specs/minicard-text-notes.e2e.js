'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('minicard text note count includes only live notes for that card and board', async ({ boardPage: page, board }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  const scope = { boardId: board.boardId, cardId: card._id };
  const notes = [
    scope,
    scope,
    { ...scope, deletedAt: new Date() },
    { ...scope, boardId: db.uid('other-board') },
    { ...scope, cardId: db.uid('other-card') },
  ].map(note => ({ ...note, _id: db.uid('note') }));
  try {
    db.insertMany('card_text_notes', notes);
    const mini = page.locator('.js-minicard[data-card-id="' + card._id + '"]');
    const badge = mini.locator('.minicard-text-notes');
    db.updateOne('boards', { _id: board.boardId }, { $set: { allowsTextNotesOnMinicard: true } });
    await page.reload();
    await expect(badge).toHaveText('2');
    if (process.env.WEKAN_PLAYWRIGHT_TARGET === 'welite-html5') {
      await expect(badge).toHaveAccessibleName('Text Notes: 2');
    }

    db.updateOne('card_text_notes', { _id: notes[0]._id }, { $set: { deletedAt: new Date() } });
    await page.reload();
    await expect(badge).toHaveText('1');
    db.updateOne('card_text_notes', { _id: notes[1]._id }, { $set: { deletedAt: new Date() } });
    await page.reload();
    await expect(badge).toHaveCount(0);

    db.updateOne('card_text_notes', { _id: notes[0]._id }, { $unset: { deletedAt: '' } });
    await page.reload();
    await expect(badge).toHaveText('1');

    db.updateOne('boards', { _id: board.boardId }, { $set: { allowsTextNotesOnMinicard: false } });
    await page.reload();
    await expect(mini).toBeVisible();
    await expect(badge).toHaveCount(0);
  } finally {
    db.deleteMany('card_text_notes', { _id: { $in: notes.map(note => note._id) } });
  }
});
