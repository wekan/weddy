'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithToken } = require('../tests/playwright/helpers/auth');
const db = require('../tests/playwright/helpers/db');

for (const source of ['REST', 'the card']) {
  test(`Card History restores comment text changed from ${source}`, async ({ page, board, user }) => {
    const boardId = board.boardId;
    const cardId = db.findOne('cards', { boardId })._id;
    const commentId = db.uid('comment');
    const history = { boardId, cardId, entityId: commentId, entityType: 'comment' };
    const text = 'Earlier <review> comment';
    try {
      db.insertOne('card_comments', {
        _id: commentId, boardId, cardId, userId: user.id, text: 'Original comment', createdAt: new Date(),
      });
      if (source === 'the card') {
        await loginWithToken(page, user.id, user.token);
        await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
      }
      for (const comment of [text, 'Current comment']) {
        if (source === 'the card') {
          const edit = page.locator(`.comment[data-id="${commentId}"] .js-edit-comment`);
          await edit.locator('summary').click();
          await edit.locator('textarea').fill(comment);
          await edit.getByRole('button', { name: 'Save' }).click();
          await expect.poll(() => db.findOne('card_comments', { _id: commentId }).text).toBe(comment);
          await expect(edit).not.toHaveAttribute('open', '');
          continue;
        }
        const response = await page.request.put(`/api/boards/${boardId}/cards/${cardId}/comments/${commentId}`, {
          headers: { Authorization: `Bearer ${user.token}` },
          data: { comment },
        });
        expect(response.status()).toBe(200);
      }
      const recorded = db.findOne('changeHistory', { ...history, 'newContent.value': text });
      expect(recorded?.previousContent).toMatchObject({ field: 'text', value: 'Original comment' });
      const rowId = recorded._id;

      await loginWithToken(page, user.id, user.token);
      await page.goto(`/b/${boardId}/history?card=${cardId}`);
      const row = page.locator(`.js-history-row[data-id="${rowId}"]`);
      const controls = page.locator('.history-controls');
      await controls.locator('.js-history-group').selectOption('comments');
      await controls.locator('.js-history-search').fill(' ORIGINAL COMMENT ');
      await controls.locator('button[type="submit"]').click();
      await expect(row.locator('.history-content')).toHaveText(`Original comment → ${text}`);
      await expect(page.locator('.js-history-row')).toHaveCount(1);
      await row.locator('.js-history-select').check();
      await page.locator('.js-history-restore').click();
      await expect.poll(() => db.findOne('card_comments', { _id: commentId }).text).toBe(text);
      await expect.poll(() => db.findOne('changeHistory', { boardId, restoredFromId: rowId }))
        .toMatchObject({ cardId, entityId: commentId, changeType: 'restored', newContent: { field: 'text', value: text } });
    } finally {
      db.deleteMany('changeHistory', { boardId, entityId: commentId });
      db.deleteMany('card_comments', { _id: commentId });
    }
  });
}

test('Card History restores removed comments with their author and text', async ({ page, board, user }) => {
  const boardId = board.boardId;
  const cardId = db.findOne('cards', { boardId })._id;
  const commentId = db.uid('comment');
  const history = { boardId, cardId, entityId: commentId, entityType: 'comment' };
  const text = 'Comment before removal';
  try {
    db.insertOne('card_comments', {
      _id: commentId, boardId, cardId, userId: user.id, text,
      createdAt: new Date(), modifiedAt: new Date(),
    });
    const response = await page.request.delete(`/api/boards/${boardId}/cards/${cardId}/comments/${commentId}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status()).toBe(200);
    expect(db.findOne('card_comments', { _id: commentId })).toBeNull();
    const removal = db.findOne('changeHistory', { ...history, changeType: 'removed' });
    expect(removal?.previousContent.document).toMatchObject({ _id: commentId, boardId, cardId, userId: user.id, text });
    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const row = page.locator(`.js-history-row[data-id="${removal._id}"]`);
    await expect(row.locator('.history-content')).toContainText(text);
    await row.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('card_comments', { _id: commentId }))
      .toMatchObject({ boardId, cardId, userId: user.id, text });
    await expect.poll(() => db.findOne('changeHistory', { ...history, restoredFromId: removal._id }))
      .toMatchObject({ changeType: 'restored' });
    const removedAgain = await page.request.delete(`/api/boards/${boardId}/cards/${cardId}/comments/${commentId}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(removedAgain.status()).toBe(200);
    const undo = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect(await undo.json()).toMatchObject({ result: { undone: true } });
    expect(db.findOne('card_comments', { _id: commentId })).toMatchObject({ boardId, cardId, userId: user.id, text });
    db.updateOne('card_comments', { _id: commentId }, { $set: { text: 'New comment text' } });
    const conflict = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
    expect((await conflict.json()).result?.redone).not.toBe(true);
    expect(db.findOne('card_comments', { _id: commentId }).text).toBe('New comment text');
    db.updateOne('card_comments', { _id: commentId }, { $set: { text } });
    const redo = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
    expect(await redo.json()).toMatchObject({ result: { redone: true } });
    expect(db.findOne('card_comments', { _id: commentId })).toBeNull();
  } finally {
    db.deleteMany('changeHistory', history);
    db.deleteMany('card_comments', { _id: commentId });
  }
});

test('History undoes and redoes a comment edit', async ({ page, board, user }) => {
  const boardId = board.boardId;
  const cardId = db.findOne('cards', { boardId })._id;
  const commentId = db.uid('comment');
  const original = 'Original comment';
  const edited = 'Edited comment';
  try {
    db.insertOne('card_comments', {
      _id: commentId, boardId, cardId, userId: user.id, text: original, createdAt: new Date(),
    });
    const response = await page.request.put(`/api/boards/${boardId}/cards/${cardId}/comments/${commentId}`, {
      headers: { Authorization: `Bearer ${user.token}` },
      data: { comment: edited },
    });
    expect(response.status()).toBe(200);
    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
    for (const [method, result, text] of [
      ['undoLast', 'undone', original], ['redoLast', 'redone', edited],
    ]) {
      const selector = { _id: commentId };
      const expected = method === 'undoLast' ? edited : original;
      db.updateOne('card_comments', selector, { $set: { text: 'Newer comment' } });
      const blocked = await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] });
      const outcome = await blocked.json();
      if (outcome.error) expect(outcome.error).toBe('history-conflict');
      else expect(outcome.result[result]).toBe(false);
      expect(db.findOne('card_comments', selector).text).toBe('Newer comment');
      db.updateOne('card_comments', selector, { $set: { text: expected } });
      const replay = await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] });
      expect(replay.status()).toBe(200);
      expect(await replay.json()).toMatchObject({ result: { [result]: true } });
      await expect.poll(() => db.findOne('card_comments', { _id: commentId }).text).toBe(text);
    }
  } finally {
    db.deleteMany('changeHistory', { boardId, entityId: commentId });
    db.deleteMany('card_comments', { _id: commentId });
  }
});

test('Card History shows edits from and to empty comment text', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const commentId = db.uid('comment');
  const scope = { boardId, cardId, entityId: commentId, entityType: 'comment' };
  const rows = [
    { id: db.uid('comment-history'), before: '', after: 'Review complete', text: '— → Review complete' },
    { id: db.uid('comment-history'), before: 'Review complete', after: '', text: 'Review complete → —' },
  ];
  try {
    db.insertOne('card_comments', { _id: commentId, boardId, cardId, userId: user.id, text: 'Review complete' });
    for (const { id, before, after } of rows) {
      db.insertOne('changeHistory', { ...scope, _id: id, userId: user.id,
        group: 'comments', changeType: 'edited', createdAt: new Date(),
        previousContent: { field: 'text', value: before }, newContent: { field: 'text', value: after } });
    }
    await loginWithToken(page, user.id, user.token);
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    for (const { id, text } of rows) {
      await expect(page.locator(`.js-history-row[data-id="${id}"] .history-content`)).toHaveText(text);
    }
  } finally {
    db.deleteMany('changeHistory', scope);
    db.deleteOne('card_comments', { _id: commentId });
  }
});

test('Card History records comments added through REST and rules', async ({ page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const ruleId = db.uid('rule');
  const triggerId = db.uid('trigger');
  const actionId = db.uid('action');
  const messages = ['Comment from REST', 'Comment from rule'];
  const scope = { boardId, cardId, entityType: 'comment', changeType: 'added' };
  try {
    await loginWithToken(page, user.id, user.token);
    const rest = await page.request.post(`/api/boards/${boardId}/cards/${cardId}/comments`, {
      headers: { Authorization: `Bearer ${user.token}` },
      data: { comment: messages[0] },
    });
    expect(rest.status()).toBe(200);
    db.insertOne('triggers', { _id: triggerId, boardId, activityType: 'button', buttonType: 'card' });
    db.insertOne('actions', { _id: actionId, boardId, actionType: 'addComment', comment: messages[1] });
    db.insertOne('rules', { _id: ruleId, boardId, triggerId, actionId, title: 'Add comment', enabled: true });
    const button = await page.request.post('/_methods/rules.runButton', { data: [ruleId, cardId] });
    expect(button.status()).toBe(200);
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    for (const text of messages) {
      const comment = db.findOne('card_comments', { boardId, cardId, text });
      expect(comment).toMatchObject({ userId: user.id, text });
      const row = db.findOne('changeHistory', { ...scope, entityId: comment._id });
      expect(row?.newContent.document).toMatchObject({ _id: comment._id, boardId, cardId, userId: user.id, text });
      await expect(page.locator(`.js-history-row[data-id="${row._id}"] .history-content`)).toContainText(text);
    }
    const comment = db.findOne('card_comments', { boardId, cardId, text: messages[1] });
    db.updateOne('card_comments', { _id: comment._id }, { $set: { text: 'New text' } });
    const conflict = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect((await conflict.json()).result?.undone).not.toBe(true);
    expect(db.findOne('card_comments', { _id: comment._id }).text).toBe('New text');
    db.updateOne('card_comments', { _id: comment._id }, { $set: { text: messages[1] } });
    const undo = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect(await undo.json()).toMatchObject({ result: { undone: true } });
    expect(db.findOne('card_comments', { _id: comment._id })).toBeNull();
    const redo = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
    expect(await redo.json()).toMatchObject({ result: { redone: true } });
    expect(db.findOne('card_comments', { _id: comment._id })).toMatchObject({
      boardId, cardId, userId: user.id, text: messages[1],
    });
  } finally {
    db.deleteMany('changeHistory', scope);
    for (const text of messages) db.deleteMany('card_comments', { boardId, cardId, text });
    db.deleteOne('rules', { _id: ruleId });
    db.deleteOne('triggers', { _id: triggerId });
    db.deleteOne('actions', { _id: actionId });
  }
});
