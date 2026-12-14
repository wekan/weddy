'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('minicard comment previews and counts can be configured independently', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const comments = ['Oldest', 'Second', 'Third', 'w'.repeat(150), 'Foreign'].map((text, index) => ({
    _id: db.uid('comment'),
    boardId: text === 'Foreign' ? db.uid('other-board') : board.boardId,
    cardId: card._id,
    userId: card.userId,
    text,
    createdAt: new Date(Date.UTC(2025, 0, index + 1)),
  }));
  const mini = page.locator('.js-minicard[data-card-id="' + card._id + '"]');
  const count = mini.locator('.minicard-comment-count');
  const previews = mini.locator('.minicard-comment-text');

  try {
    db.insertMany('card_comments', comments);
    await page.reload();
    await expect(count).toHaveText('4');
    await expect(previews).toHaveCount(0);

    db.updateOne('boards', { _id: board.boardId }, {
      $set: { allowsCommentsOnMinicard: true, allowsCommentCountOnMinicard: false },
    });
    await page.reload();
    await expect(count).toHaveCount(0);
    await expect(previews).toHaveText(['w'.repeat(140) + '…', 'Third', 'Second']);
  } finally {
    db.deleteMany('card_comments', { _id: { $in: comments.map(comment => comment._id) } });
  }
});
