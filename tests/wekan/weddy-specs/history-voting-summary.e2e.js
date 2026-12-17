'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken } = require('../tests/playwright/helpers/auth');

test('History shows vote questions and poker estimate transitions without voter lists', async ({ boardPage: page, board, user }) => {
  const boardId = board.boardId;
  const card = db.findOne('cards', { boardId });
  const fixtures = [
    ['vote', { question: 'Ready?', public: false, positive: ['hidden-voter'], allowNonBoardMembers: true },
      { question: 'Ready?', public: true, negative: ['hidden-voter'], allowNonBoardMembers: false },
      'Ready? · Show who voted what — No → Yes · Allow all logged in users — Yes → No', 'Voting question'],
    ['poker', { question: true, allowNonBoardMembers: false, three: ['hidden-voter'] },
      { question: true, allowNonBoardMembers: true }, 'Yes · Allow all logged in users — No → Yes', 'Planning Poker'],
    ['vote', { public: true }, { public: false }, 'Show who voted what — Yes → No', 'Voting question'],
    ['vote', { question: 'Start?', public: 'hidden-voter' }, { question: 'Now?', public: true, allowNonBoardMembers: true },
      'Start? → Now?', 'Voting question'],
    ['vote', { question: 'Ship <today>?', positive: ['hidden-voter'] },
      { question: 'Ship tomorrow?', negative: ['hidden-voter'] }, 'Ship <today>? → Ship tomorrow?', 'Voting question'],
    ['poker', { question: 'Size A', zero: ['hidden-voter'] },
      { question: 'Size B' }, 'Size A → Size B', 'Planning Poker'],
    ['poker', { question: false, estimation: 5 }, { question: true, estimation: 5 }, 'No → Yes', 'Planning Poker'],
    ['poker', { estimation: 0, zero: ['hidden-voter'] },
      { estimation: 3.5 }, '0 → 3.5', 'Planning poker estimate'],
    ['poker', { question: true, estimation: 0 }, { question: true }, '0 → —', 'Planning poker estimate'],
    ['poker', { question: true }, { question: true, estimation: 8 }, '— → 8', 'Planning poker estimate'],
    ['poker', { estimation: 5 }, null, '5 → —', 'Planning poker estimate', 'removed'],
    ['poker', null, { estimation: 0 }, '— → 0', 'Planning poker estimate', 'added'],
    ['vote', { question: 'Ready?' }, null, 'Ready? → —', 'Voting question', 'removed'],
    ['vote', null, { question: 'Ready?' }, '— → Ready?', 'Voting question', 'added'],
    ['vote', { question: 'Known' }, null, 'Known', 'Voting question'],
    ['poker', null, { question: false }, 'No', 'Planning Poker'],
  ];
  const ids = [];
  try {
    for (const [field, before, after, , , changeType = 'edited'] of fixtures) {
      const id = db.uid('voting-history');
      ids.push(id);
      db.insertOne('changeHistory', {
        _id: id, boardId, entityType: 'card', entityId: card._id, cardId: card._id,
        group: 'customFields', changeType, userId: user.id, createdAt: new Date(),
        previousContent: before && { field, value: before }, newContent: after && { field, value: after },
      });
    }
    await page.goto(`/b/${boardId}/history?card=${card._id}`);
    for (const [index, id] of ids.entries()) {
      const row = page.locator(`.js-history-row[data-id="${id}"]`);
      await expect(row.locator('.history-content')).toHaveText(fixtures[index][3]);
      await expect(row.locator('.history-group')).toHaveText(fixtures[index][4]);
    }
    await expect(page.locator('.history-rows')).not.toContainText('hidden-voter');
  } finally {
    db.deleteMany('changeHistory', { _id: { $in: ids } });
  }
});

test('History replays a vote question without changing current ballots', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const scope = { boardId, cardId, entityType: 'card', entityId: cardId, group: 'customFields' };
  const initial = 'Ship today?';
  const revised = 'Ship tomorrow?';
  const readVote = () => db.findOne('cards', { _id: cardId }).vote;
  try {
    db.updateOne('cards', { _id: cardId }, { $set: { vote: { question: initial, positive: [user.id], negative: [] } } });
    await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
    await expect(page.locator('.vote-positive-voter')).toHaveCount(0);
    const editor = page.locator('.js-vote-setup');
    const question = editor.getByRole('textbox', { name: 'Voting question' });
    await expect(question).toHaveValue(initial);
    await question.fill(revised);
    await editor.getByRole('checkbox', { name: 'Show who voted what' }).check();
    await Promise.all([page.waitForEvent('load'), editor.getByRole('button', { name: 'Edit voting' }).click()]);
    await expect(page.locator('.vote-positive-voter')).toHaveText(user.username);
    await expect(question).toHaveValue(revised);
    await expect(editor.getByRole('checkbox', { name: 'Show who voted what' })).toBeChecked();
    expect(readVote()).toMatchObject({ question: revised, public: true, allowNonBoardMembers: false, positive: [user.id] });
    const recorded = db.findOne('changeHistory', { ...scope, changeType: 'edited' });
    expect(recorded.previousContent.value).toEqual({ question: initial });
    expect(recorded.newContent.value).toEqual({ question: revised });
    const rowId = recorded._id;
    const replay = async direction => (await page.request.post(`/_methods/changeHistory.${direction}Last`, {
      data: [boardId],
    })).json();
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    expect(readVote()).toMatchObject({ question: initial, positive: [user.id], negative: [] });
    expect(await replay('redo')).toMatchObject({ result: { redone: true } });
    expect(readVote()).toMatchObject({ question: revised, positive: [user.id], negative: [] });
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    db.updateOne('cards', { _id: cardId }, { $set: { 'vote.question': 'Ship next week?' } });
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    await page.locator(`.js-history-row[data-id="${rowId}"] .js-history-select`).check();
    await page.locator('.js-history-restore').click();
    await expect.poll(readVote).toMatchObject({ question: revised, positive: [user.id], negative: [] });
    expect(db.findOne('changeHistory', { ...scope, restoredFromId: rowId })).toMatchObject({
      previousContent: { field: 'vote', value: { question: 'Ship next week?' } },
      newContent: { field: 'vote', value: { question: revised } },
    });
  } finally {
    db.deleteMany('changeHistory', scope);
    db.updateOne('cards', { _id: cardId }, { $unset: { vote: '' } });
  }
});

test('History undoes and redoes the first saved vote question', async ({ boardPage: page, board, user }) => {
  const { boardId, slug } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const scope = { boardId, cardId, entityType: 'card', entityId: cardId, group: 'customFields' };
  const question = 'Ready to ship?';
  const readVote = () => db.findOne('cards', { _id: cardId }).vote;
  const cardUrl = `/b/${boardId}/${slug}/${cardId}`;
  try {
    db.updateOne('boards', { _id: boardId }, { $set: { allowsVote: false } });
    await page.goto(cardUrl);
    await expect(page.locator('.js-vote-setup')).toHaveCount(0);
    db.updateOne('boards', { _id: boardId }, { $set: { allowsVote: true } });
    await page.goto(cardUrl);
    const setup = page.locator('.js-vote-setup');
    await setup.getByRole('textbox', { name: 'Voting question' }).fill(question);
    await setup.getByRole('checkbox', { name: 'Show who voted what' }).check();
    await setup.getByRole('button', { name: 'Edit voting' }).click();
    await expect(page.locator('.js-vote-positive')).toBeVisible();
    const row = db.findOne('changeHistory', scope);
    expect(row.previousContent.value).toEqual({ question: '' });
    expect(row.newContent.value).toEqual({ question });

    db.updateOne('cards', { _id: cardId }, { $set: { 'vote.positive': [user.id] } });
    const replay = async direction => (await page.request.post(`/_methods/changeHistory.${direction}Last`, {
      data: [boardId],
    })).json();
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    expect(readVote()).toHaveProperty('question', '');
    expect(readVote()).toMatchObject({ positive: [user.id], public: true, allowNonBoardMembers: false });
    await page.goto(cardUrl);
    await expect(page.locator('.js-vote-positive')).toHaveCount(0);

    expect(await replay('redo')).toMatchObject({ result: { redone: true } });
    expect(readVote()).toMatchObject({ question, positive: [user.id] });
    await page.reload();
    await expect(page.locator('.card-details-group-vote')).toContainText(question);
    const cleared = await page.request.post('/_methods/cards.setVoteQuestion', {
      data: [cardId, '', true, false],
    });
    expect(await cleared.json()).toMatchObject({ result: 1 });
    expect(readVote()).toMatchObject({ question: '', positive: [user.id] });
    await page.reload();
    await expect(page.locator('.js-vote-positive')).toHaveCount(0);

    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    expect(readVote()).toMatchObject({ question, positive: [user.id] });
    await page.reload();
    await expect(page.locator('.card-details-group-vote')).toContainText(question);
  } finally {
    db.deleteMany('changeHistory', scope);
    db.updateOne('cards', { _id: cardId }, { $unset: { vote: '' } });
  }
});

test('Removing a vote records the question without retaining ballots in History', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const scope = { boardId, cardId, entityType: 'card', entityId: cardId, group: 'customFields' };
  const question = 'Ship this week?';
  const readVote = () => db.findOne('cards', { _id: cardId }).vote;
  try {
    db.updateOne('cards', { _id: cardId }, { $set: { vote: { question, positive: [user.id], negative: [] } } });
    await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
    const remove = page.locator('.card-details-group-vote').getByRole('button', { name: 'Delete', exact: true });
    const confirmation = new Promise(resolve => page.once('dialog', async dialog => {
      const message = dialog.message();
      await dialog.dismiss();
      resolve(message);
    }));
    await remove.click();
    expect(await confirmation).toContain('Deleting is permanent.');
    expect(readVote()).toMatchObject({ question, positive: [user.id] });
    page.once('dialog', dialog => dialog.accept());
    await remove.click();
    await expect(remove).toHaveCount(0);
    expect(readVote()).toBeUndefined();
    const row = db.findOne('changeHistory', scope);
    expect(row.previousContent.value).toEqual({ question });
    expect(row.newContent.value).toEqual({ question: null });
    const replay = async direction => (await page.request.post(`/_methods/changeHistory.${direction}Last`, {
      data: [boardId],
    })).json();
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    expect(readVote()).toEqual({ question });
    expect(await replay('redo')).toMatchObject({ result: { redone: true } });
    expect(readVote()).not.toHaveProperty('question');
  } finally {
    db.deleteMany('changeHistory', scope);
    db.updateOne('cards', { _id: cardId }, { $unset: { vote: '' } });
  }
});

test('History replays a Planning Poker estimate without changing current ballots', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const scope = { boardId, cardId, entityType: 'card', entityId: cardId, group: 'customFields' };
  const poker = () => db.findOne('cards', { _id: cardId }).poker;
  try {
    db.updateOne('cards', { _id: cardId }, { $set: { poker: { question: 'Estimate', estimation: 0, zero: [user.id] } } });
    const save = async estimate => (await page.request.post('/_methods/cards.setPokerEstimation', {
      data: [cardId, estimate],
    })).json();
    expect(await save(null)).toMatchObject({ error: 'Match.Error' });
    expect(await save(3.5)).toHaveProperty('result');
    expect(poker()).toMatchObject({ estimation: 3.5, zero: [user.id] });
    const recorded = db.findOne('changeHistory', { ...scope, changeType: 'edited' });
    expect(recorded.previousContent.value).toEqual({ estimation: 0 });
    expect(recorded.newContent.value).toEqual({ estimation: 3.5 });
    const rowId = recorded._id;
    const replay = async direction => (await page.request.post(`/_methods/changeHistory.${direction}Last`, {
      data: [boardId],
    })).json();
    db.updateOne('cards', { _id: cardId }, { $set: { 'poker.estimation': 8 } });
    expect((await replay('undo')).result?.undone).not.toBe(true);
    expect(poker()).toMatchObject({ estimation: 8, zero: [user.id] });
    db.updateOne('cards', { _id: cardId }, { $set: { 'poker.estimation': 3.5 } });
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    expect(poker()).toMatchObject({ question: 'Estimate', estimation: 0, zero: [user.id] });
    db.updateOne('cards', { _id: cardId }, { $set: { 'poker.estimation': 13 } });
    expect((await replay('redo')).result?.redone).not.toBe(true);
    expect(poker()).toMatchObject({ estimation: 13, zero: [user.id] });
    db.updateOne('cards', { _id: cardId }, { $set: { 'poker.estimation': 0 } });
    expect(await replay('redo')).toMatchObject({ result: { redone: true } });
    expect(poker()).toMatchObject({ question: 'Estimate', estimation: 3.5, zero: [user.id] });
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    db.updateOne('cards', { _id: cardId }, { $set: { 'poker.estimation': 13 } });
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    await page.locator(`.js-history-row[data-id="${rowId}"] .js-history-select`).check();
    await page.locator('.js-history-restore').click();
    await expect.poll(poker).toMatchObject({ question: 'Estimate', estimation: 3.5, zero: [user.id] });
    const restored = db.findOne('changeHistory', { ...scope, restoredFromId: rowId });
    expect(restored).toMatchObject({
      previousContent: { field: 'poker', value: { estimation: 13 } },
      newContent: { field: 'poker', value: { estimation: 3.5 } },
    });
    expect(restored.previousContent.value).not.toHaveProperty('zero');
    const cleared = await page.request.post('/_methods/cards.unsetPokerEstimation', { data: [cardId] });
    expect(await cleared.json()).toMatchObject({ result: 1 });
    expect(poker()).not.toHaveProperty('estimation');
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    expect(poker()).toMatchObject({ estimation: 3.5, zero: [user.id] });
    expect(await replay('redo')).toMatchObject({ result: { redone: true } });
    expect(poker()).not.toHaveProperty('estimation');
    expect(poker()).toMatchObject({ zero: [user.id] });
  } finally {
    db.deleteMany('changeHistory', scope);
    db.updateOne('cards', { _id: cardId }, { $unset: { poker: '' } });
  }
});

test('History replays a Planning Poker question without changing the estimate or ballots', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const scope = { boardId, cardId, entityType: 'card', entityId: cardId, group: 'customFields' };
  const poker = () => db.findOne('cards', { _id: cardId }).poker;
  const previous = null;
  const revised = true;
  const current = false;
  const settings = { estimation: 8, zero: [user.id] };
  try {
    db.updateOne('cards', { _id: cardId }, { $set: { poker: settings } });
    const boardUrl = `/b/${boardId}/${board.slug}`;
    await page.goto(`${boardUrl}/${cardId}`);
    await page.locator('.card-details-group-poker').getByRole('checkbox', { name: 'Allow all logged in users' }).check();
    await page.getByRole('button', { name: 'Edit Planning Poker', exact: true }).click();
    await expect(page.locator('.js-poker-vote-five')).toBeVisible();
    expect(poker()).toMatchObject({ ...settings, question: revised, allowNonBoardMembers: true });
    const recorded = db.findOne('changeHistory', { ...scope, changeType: 'edited' });
    expect(recorded.previousContent.value).toEqual({ question: previous });
    expect(recorded.newContent.value).toEqual({ question: revised });
    const rowId = recorded._id;
    const guests = page.locator('.card-details-group-poker').getByRole('checkbox', { name: 'Allow all logged in users' });
    await expect(guests).toBeChecked();
    await Promise.all([page.waitForEvent('load'), guests.uncheck()]);
    await expect.poll(poker).toMatchObject({ ...settings, question: revised, allowNonBoardMembers: false });
    expect(db.find('changeHistory', { ...scope, changeType: 'edited' }).map(row => row._id)).toEqual([rowId]);
    await page.goto(boardUrl);
    await expect(page.locator('.minicard-poker')).toHaveAttribute('title', 'Planning Poker');
    await page.goto(`${boardUrl}/${cardId}`);
    await expect(page.locator('.card-details-group-poker')).toBeVisible();

    const replay = async direction => (await page.request.post(`/_methods/changeHistory.${direction}Last`, {
      data: [boardId],
    })).json();
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    expect(poker()).toMatchObject(settings);
    expect(poker()).not.toHaveProperty('question');
    await page.goto(boardUrl);
    await expect(page.locator('.minicard-poker')).toHaveCount(0);
    await page.goto(`${boardUrl}/${cardId}`);
    await expect(page.locator('.js-poker-vote-five')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Edit Planning Poker', exact: true })).toBeVisible();
    expect(await replay('redo')).toMatchObject({ result: { redone: true } });
    expect(poker()).toMatchObject({ ...settings, question: revised });
    await page.goto(boardUrl);
    await expect(page.locator('.minicard-poker')).toHaveAttribute('title', 'Planning Poker');
    await page.goto(`${boardUrl}/${cardId}`);
    await expect(page.locator('.card-details-group-poker')).toBeVisible();
    db.updateOne('cards', { _id: cardId }, { $set: { 'poker.question': current } });
    expect((await replay('undo')).result?.undone).not.toBe(true);
    expect(poker()).toMatchObject({ ...settings, question: current });
    await page.goto(boardUrl);
    await expect(page.locator('.minicard-poker')).toHaveCount(0);
    await page.goto(`${boardUrl}/${cardId}`);
    await expect(page.locator('.js-poker-vote-five')).toHaveCount(0);
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    await page.locator(`.js-history-row[data-id="${rowId}"] .js-history-select`).check();
    await page.locator('.js-history-restore').click();
    await expect.poll(poker).toMatchObject({ ...settings, question: revised });
    const restored = db.findOne('changeHistory', { ...scope, restoredFromId: rowId });
    expect(restored.previousContent.value).toEqual({ question: current });
    expect(restored.newContent.value).toEqual({ question: revised });
    await page.goto(boardUrl);
    await expect(page.locator('.minicard-poker')).toHaveAttribute('title', 'Planning Poker');
    await page.goto(`${boardUrl}/${cardId}`);
    await expect(page.locator('.card-details-group-poker')).toBeVisible();
  } finally {
    db.deleteMany('changeHistory', scope);
    db.updateOne('cards', { _id: cardId }, { $unset: { poker: '' } });
  }
});
test('Removing Planning Poker records enablement without retaining ballots in History', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const scope = { boardId, cardId, entityType: 'card', entityId: cardId, group: 'customFields' };
  const question = true;
  const readPoker = () => db.findOne('cards', { _id: cardId }).poker;
  try {
    db.updateOne('cards', { _id: cardId }, { $set: { poker: { question, estimation: 8, five: [user.id] } } });
    await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
    const remove = page.locator('.card-details-group-poker').getByRole('button', { name: 'Delete', exact: true });
    const confirmation = new Promise(resolve => page.once('dialog', async dialog => {
      const message = dialog.message();
      await dialog.dismiss();
      resolve(message);
    }));
    await remove.click();
    expect(await confirmation).toContain('Deleting is permanent.');
    expect(readPoker()).toMatchObject({ question, estimation: 8, five: [user.id] });
    page.once('dialog', dialog => dialog.accept());
    await remove.click();
    await expect(page.getByRole('button', { name: 'Edit Planning Poker', exact: true })).toBeVisible();
    expect(readPoker()).toBeUndefined();
    const row = db.findOne('changeHistory', scope);
    expect(row.previousContent.value).toEqual({ question });
    expect(row.newContent.value).toEqual({ question: null });
    const replay = async direction => (await page.request.post(`/_methods/changeHistory.${direction}Last`, {
      data: [boardId],
    })).json();
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    expect(readPoker()).toEqual({ question });
    expect(await replay('redo')).toMatchObject({ result: { redone: true } });
    expect(readPoker()).not.toHaveProperty('question');
  } finally {
    db.deleteMany('changeHistory', scope);
    db.updateOne('cards', { _id: cardId }, { $unset: { poker: '' } });
  }
});

test('Removing estimate-only Planning Poker records its estimate', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const scope = { boardId, cardId, entityType: 'card', entityId: cardId, group: 'customFields' };
  const estimation = 0;
  const readPoker = () => db.findOne('cards', { _id: cardId }).poker;
  try {
    db.updateOne('cards', { _id: cardId }, { $set: { poker: { estimation, five: [user.id] } } });
    const removed = await page.request.post('/_methods/cards.unsetPoker', { data: [cardId] });
    expect(await removed.json()).toMatchObject({ result: 1 });
    expect(readPoker()).toBeUndefined();
    const row = db.findOne('changeHistory', scope);
    expect(row.previousContent.value).toEqual({ estimation });
    expect(row.newContent.value).toEqual({ estimation: null });
    const replay = async direction => (await page.request.post(`/_methods/changeHistory.${direction}Last`, {
      data: [boardId],
    })).json();
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    expect(readPoker()).toEqual({ estimation });
    expect(await replay('redo')).toMatchObject({ result: { redone: true } });
    expect(readPoker()).not.toHaveProperty('estimation');
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const historyRow = page.locator(`.js-history-row[data-id="${row._id}"]`);
    await expect(historyRow.locator('.history-content')).toHaveText('0 → —');
    db.updateOne('cards', { _id: cardId }, { $set: { 'poker.estimation': 13, 'poker.five': [user.id] } });
    await historyRow.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => readPoker()?.estimation).toBeUndefined();
    expect(readPoker()).toMatchObject({ five: [user.id] });
    expect(db.findOne('changeHistory', { ...scope, restoredFromId: row._id })).toMatchObject({
      previousContent: { field: 'poker', value: { estimation: 13 } },
      newContent: { field: 'poker', value: { estimation: null } },
    });
  } finally {
    db.deleteMany('changeHistory', scope);
    db.updateOne('cards', { _id: cardId }, { $unset: { poker: '' } });
  }
});

test('Setting and clearing voting deadlines preserves existing ballots', async ({ boardPage: page, board, user }) => {
  const { boardId, slug } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const scope = { boardId, cardId, entityType: 'card', entityId: cardId, group: 'customFields' };
  const filter = { _id: cardId };
  const end = new Date('2020-06-17T13:45:00Z');
  const cardUrl = `/b/${boardId}/${slug}/${cardId}`;
  try {
    db.updateOne('cards', filter, { $set: {
      vote: { question: 'Ship this week?', positive: [user.id], negative: [] },
      poker: { question: true, five: [user.id], estimation: 5 },
    } });
    const invalid = await page.request.post('/_methods/cards.setPokerEnd', { data: [cardId, { $date: null }] });
    expect(await invalid.json()).toMatchObject({ error: 'Match.Error' });
    const deadlines = [['setVoteEnd', end.toISOString()], ['setPokerEnd', { $date: end.getTime() }]];
    for (const [method, value] of deadlines) {
      const response = await page.request.post(`/_methods/cards.${method}`, { data: [cardId, value] });
      expect(await response.json()).toMatchObject({ result: 1 });
    }
    await page.goto(cardUrl);
    await expect(page.locator('.js-poker-vote-five')).toHaveCount(0);
    for (const [method, value] of deadlines) {
      const repeated = await page.request.post(`/_methods/cards.${method}`, { data: [cardId, value] });
      expect(await repeated.json()).toHaveProperty('result');
    }
    expect(db.find('changeHistory', scope)).toHaveLength(2);
    db.updateOne('cards', filter, { $set: { 'vote.end': end } });
    for (const method of ['unsetVoteEnd', 'unsetPokerEnd']) {
      const response = await page.request.post(`/_methods/cards.${method}`, { data: [cardId] });
      expect(await response.json()).toMatchObject({ result: 1 });
    }
    const { vote, poker } = db.findOne('cards', filter);
    expect(vote).toMatchObject({ question: 'Ship this week?', positive: [user.id] });
    expect(poker).toMatchObject({ question: true, estimation: 5, five: [user.id] });
    expect(vote).not.toHaveProperty('end');
    expect(poker).not.toHaveProperty('end');
    const rows = db.find('changeHistory', scope);
    expect(rows).toHaveLength(4);
    for (const field of ['vote.end', 'poker.end']) {
      const changes = rows.filter(row => row.newContent.field === field);
      expect(changes).toEqual(expect.arrayContaining([
        expect.objectContaining({ previousContent: { field, value: null },
          newContent: { field, value: end.getTime(), isDate: true } }),
        expect.objectContaining({ previousContent: { field, value: end.getTime(), isDate: true },
          newContent: { field, value: null } }),
      ]));
    }
    await page.reload();
    await expect(page.locator('.js-poker-vote-five')).toBeVisible();
    const replay = async direction => (await page.request.post(`/_methods/changeHistory.${direction}Last`, {
      data: [boardId],
    })).json();
    const newerEnd = new Date(Date.now() + 86400000);
    db.updateOne('cards', filter, { $set: { 'poker.end': newerEnd } });
    expect((await replay('undo')).result?.undone).not.toBe(true);
    expect(new Date(db.findOne('cards', filter).poker.end).getTime()).toBe(newerEnd.getTime());
    db.updateOne('cards', filter, { $unset: { 'poker.end': '' } });
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    await page.reload();
    await expect(page.locator('.js-poker-vote-five')).toHaveCount(0);
    db.updateOne('cards', filter, { $set: { 'poker.end': end } });
    expect(await replay('redo')).toMatchObject({ result: { redone: true } });
    db.updateOne('cards', filter, { $set: { 'vote.end': newerEnd } });
    db.updateOne('boards', { _id: boardId }, { $set: { dateFormatOverride: true, dateFormat: 'DD-MM-YYYY-date-only' } });
    const savedVoteEnd = rows.find(row => row.newContent.field === 'vote.end' && row.newContent.isDate);
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const labels = {
      'vote.end': 'Change vote end date',
      'poker.end': 'Change Planning Poker vote end date',
    };
    for (const row of rows) {
      const rendered = page.locator(`.js-history-row[data-id="${row._id}"]`);
      await expect(rendered).toContainText(labels[row.newContent.field]);
      await expect(rendered).toContainText(row.newContent.value === null ? '17-06-2020 → —' : '— → 17-06-2020');
      await expect(rendered).not.toContainText(user.id);
    }
    await page.locator(`.js-history-row[data-id="${savedVoteEnd._id}"] .js-history-select`).check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => new Date(db.findOne('cards', filter).vote.end).getTime()).toBe(end.getTime());
    expect(db.findOne('changeHistory', { ...scope, restoredFromId: savedVoteEnd._id })).toMatchObject({
      previousContent: { field: 'vote.end', value: newerEnd.getTime(), isDate: true },
      newContent: { field: 'vote.end', value: end.getTime(), isDate: true },
    });
    expect(db.findOne('cards', filter).vote.positive).toEqual([user.id]);
  } finally {
    db.updateOne('boards', { _id: boardId }, { $unset: { dateFormatOverride: '', dateFormat: '' } });
    db.deleteMany('changeHistory', scope);
    db.updateOne('cards', filter, { $unset: { vote: '', poker: '' } });
  }
});

test('Replaying Planning Poker starts a round and records the cleared deadline', async ({ boardPage: page, board, user }) => {
  const { boardId, slug } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const scope = { boardId, cardId, entityType: 'card', entityId: cardId, group: 'customFields' };
  const filter = { _id: cardId };
  const end = new Date(Date.now() - 86400000);
  const choices = ['one', 'two', 'three', 'five', 'eight', 'thirteen', 'twenty', 'forty', 'oneHundred', 'unsure'];
  try {
    db.updateOne('cards', filter, { $set: { poker: {
      question: true, estimation: 5, allowNonBoardMembers: true, end,
      ...Object.fromEntries(choices.map(choice => [choice, [user.id]])),
    } } });
    const response = await page.request.post('/_methods/cards.replayPoker', { data: [cardId] });
    expect(await response.json()).toMatchObject({ result: 1 });
    const { poker } = db.findOne('cards', filter);
    expect(poker).toMatchObject({ question: true, estimation: 5, allowNonBoardMembers: true });
    expect(poker).not.toHaveProperty('end');
    for (const choice of choices) expect(poker[choice]).toEqual([]);
    const rows = db.find('changeHistory', scope);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      previousContent: { field: 'poker.end', value: end.getTime(), isDate: true },
      newContent: { field: 'poker.end', value: null },
    });
    await page.goto(`/b/${boardId}/${slug}/${cardId}`);
    await expect(page.locator('.js-poker-vote-five')).toBeVisible();
    db.updateOne('cards', filter, { $set: { 'poker.five': [user.id] } });
    const replayWithoutDeadline = await page.request.post('/_methods/cards.replayPoker', { data: [cardId] });
    expect(await replayWithoutDeadline.json()).toMatchObject({ result: 1 });
    expect(db.findOne('cards', filter).poker).toMatchObject({ five: [], estimation: 5 });
    expect(db.find('changeHistory', scope).map(row => row._id)).toEqual([rows[0]._id]);
    db.updateOne('cards', filter, { $set: { 'poker.end': end, 'poker.five': [user.id], 'poker.three': [user.id], 'poker.unsure': [user.id] } });
    await page.reload();
    await expect(page.locator('.poker-tally [data-choice="five"] .poker-count')).toHaveText('1');
    await expect(page.locator('.poker-tally [data-choice="eight"] .poker-count')).toHaveText('0');
    await expect(page.locator('.poker-tally [data-choice="five"] .poker-voter')).toHaveText(user.username);
    await expect(page.locator('.poker-tally [data-winner="true"]')).toHaveAttribute('data-choice', 'five');
    await page.getByRole('button', { name: 'Replay', exact: true }).click();
    await expect(page.locator('.js-poker-vote-five')).toBeVisible();
    await expect(page.locator('.poker-tally')).toHaveCount(0);
    const restarted = db.findOne('cards', filter).poker;
    expect(restarted.five).toEqual([]);
    expect(restarted).not.toHaveProperty('end');
    expect(restarted).not.toHaveProperty('estimation');
    await page.getByRole('button', { name: 'Finish', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Replay', exact: true })).toBeVisible();
    await expect(page.locator('.js-poker-vote-five')).toHaveCount(0);
    await expect(page.locator('.poker-tally dd')).toHaveText(Array(choices.length).fill('0'));
    await expect(page.locator('.poker-tally [data-winner="true"]')).toHaveCount(0);
    expect(db.findOne('cards', filter).poker.end).toBeTruthy();
    await page.getByRole('spinbutton', { name: 'Set Estimation' }).fill('3.5');
    await page.getByRole('button', { name: 'Set Estimation' }).click();
    await expect.poll(() => db.findOne('cards', filter).poker.estimation).toBe(3.5);
    await expect(page.getByRole('spinbutton', { name: 'Set Estimation' })).toHaveValue('3.5');
    await expect(page.locator('.poker-estimate-value')).toHaveText('3.5');
    expect(db.find('changeHistory', scope)).toContainEqual(expect.objectContaining({
      newContent: { field: 'poker', value: { estimation: 3.5 } },
    }));
    const finishedAt = db.findOne('cards', filter).poker.end;
    await page.locator('.js-poker-estimation').getByRole('button', { name: 'Clear', exact: true }).click();
    await expect(page.locator('.poker-estimate-value')).toHaveCount(0);
    const cleared = db.findOne('cards', filter).poker;
    expect(cleared.end).toEqual(finishedAt);
    expect(cleared.five).toEqual([]);
    expect(cleared).not.toHaveProperty('estimation');
    expect(db.find('changeHistory', scope)).toContainEqual(expect.objectContaining({
      previousContent: { field: 'poker', value: { estimation: 3.5 } },
      newContent: { field: 'poker', value: { estimation: null } },
    }));
  } finally {
    db.deleteMany('changeHistory', scope);
    db.updateOne('cards', filter, { $unset: { poker: '' } });
  }
});

test('Casting, switching and retracting a card vote updates the tally without a History row', async ({ boardPage: page, board, user }) => {
  const { boardId, slug } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const filter = { _id: cardId };
  const ballots = () => db.findOne('cards', filter).vote;
  try {
    db.updateOne('cards', filter, { $set: { vote: { question: 'Ship today?', public: true, positive: [], negative: [] } } });
    await page.goto(`/b/${boardId}/${slug}/${cardId}`);
    const tally = page.locator('.vote-result');
    const positive = page.locator('.js-vote-positive');
    const negative = page.locator('.js-vote-negative');
    await positive.click();
    await expect(tally.locator('.vote-positive-voter')).toHaveText(user.username);
    expect(ballots()).toMatchObject({ positive: [user.id], negative: [] });
    await negative.click();
    await expect(tally.locator('.vote-negative-voter')).toHaveText(user.username);
    await expect(tally.locator('.vote-positive-voter')).toHaveCount(0);
    expect(ballots()).toMatchObject({ positive: [], negative: [user.id] });
    await negative.click();
    await expect(tally.locator('.card-label-red')).toHaveText('0');
    await expect(tally.locator('.vote-negative-voter')).toHaveCount(0);
    expect(ballots()).toMatchObject({ positive: [], negative: [] });
    expect(db.find('changeHistory', { boardId, cardId, group: 'customFields' })).toHaveLength(0);
  } finally {
    db.updateOne('cards', filter, { $unset: { vote: '' } });
  }
});

test('Public card votes hide voter names from non-members', async ({ browser, baseURL, board, user, user2 }) => {
  const { boardId, slug } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  db.updateOne('boards', { _id: boardId }, { $set: { permission: 'public' } });
  db.updateOne('cards', { _id: cardId }, { $set: { vote: {
    question: 'Ship today?', public: true, allowNonBoardMembers: true,
    positive: [], negative: [user.id],
  } } });
  const readerContext = await browser.newContext({ baseURL });
  try {
    const reader = await readerContext.newPage();
    await loginWithToken(reader, user2.id, user2.token);
    await reader.goto(`/b/${boardId}/${slug}/${cardId}`);
    const tally = reader.locator('.vote-result');
    await expect(tally.locator('.card-label-red')).toHaveText('1');
    await expect(tally).not.toContainText(user.username);
    db.addBoardMember({ boardId, userId: user2.id });
    await reader.reload();
    await expect(tally.locator('.vote-negative-voter')).toHaveText(user.username);
  } finally {
    await readerContext.close();
  }
});

test('Finished Planning Poker hides voter names from non-members', async ({ browser, baseURL, board, user, user2 }) => {
  const { boardId, slug } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  db.updateOne('boards', { _id: boardId }, { $set: { permission: 'public' } });
  db.updateOne('cards', { _id: cardId }, { $set: { poker: {
    question: true, allowNonBoardMembers: true, five: [user.id], estimation: 0, end: new Date(Date.now() - 86400000),
  } } });
  const readerContext = await browser.newContext({ baseURL });
  try {
    const reader = await readerContext.newPage();
    await loginWithToken(reader, user2.id, user2.token);
    await reader.goto(`/b/${boardId}/${slug}/${cardId}`);
    const tally = reader.locator('.poker-tally');
    await expect(tally.locator('[data-choice="five"] .poker-count')).toHaveText('1');
    await expect(reader.locator('.poker-estimate-value')).toHaveText('0');
    await expect(tally.locator('.poker-voter')).toHaveCount(0);
    await expect(tally).not.toContainText(user.username);
    db.addBoardMember({ boardId, userId: user2.id });
    await reader.reload();
    await expect(tally.locator('[data-choice="five"] .poker-voter')).toHaveText(user.username);
    db.updateOne('cards', { _id: cardId }, { $unset: { 'poker.end': '' } });
    await reader.reload();
    await expect(reader.locator('.js-poker-vote-five')).toBeVisible();
    await expect(reader.locator('.js-poker-vote-five')).not.toHaveClass(/poker-voted/);
    await expect(tally).toHaveCount(0);
    await expect(reader.getByRole('button', { name: 'Replay', exact: true })).toHaveCount(0);
  } finally {
    await readerContext.close();
  }
});

test('Planning Poker setup can save a deadline', async ({ boardPage: page, board }) => {
  const { boardId, slug } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const scope = { boardId, cardId, entityType: 'card', entityId: cardId, group: 'customFields' };
  try {
    await page.goto(`/b/${boardId}/${slug}/${cardId}`);
    const deadline = page.getByLabel('Change Planning Poker vote end date');
    const localDate = '2099-06-15T12:30';
    const millis = await page.evaluate(value => new Date(value).getTime(), localDate);
    await deadline.fill(localDate);
    await page.getByRole('button', { name: 'Edit Planning Poker', exact: true }).click();
    await expect(page.locator('.js-poker-vote-five')).toBeVisible();
    expect(db.find('changeHistory', scope)).toContainEqual(expect.objectContaining({
      newContent: { field: 'poker.end', value: millis, isDate: true },
    }));
    const editor = page.locator('.js-poker-deadline');
    await expect(editor.locator('input')).toHaveValue(localDate);
    const revisedLocal = '2099-06-16T13:45';
    const revisedMillis = await page.evaluate(value => new Date(value).getTime(), revisedLocal);
    await editor.locator('input').fill(revisedLocal);
    await editor.getByRole('button', { name: 'Save', exact: true }).click();
    await expect.poll(() => new Date(db.findOne('cards', { _id: cardId }).poker.end).getTime()).toBe(revisedMillis);
    await expect(editor.locator('input')).toHaveValue(revisedLocal);
    const guests = page.locator('.card-details-group-poker').getByRole('checkbox', { name: 'Allow all logged in users' });
    await expect(guests).not.toBeChecked();
    await Promise.all([page.waitForEvent('load'), guests.check()]);
    await expect(guests).toBeChecked();
    await expect(editor.locator('input')).toHaveValue(revisedLocal);
    const poker = db.findOne('cards', { _id: cardId }).poker;
    expect(new Date(poker.end).getTime()).toBe(revisedMillis);
    expect(poker.allowNonBoardMembers).toBe(true);
    await editor.getByRole('button', { name: 'Clear', exact: true }).click();
    await expect.poll(() => db.findOne('cards', { _id: cardId }).poker.end).toBeUndefined();
    expect(db.find('changeHistory', scope)).toContainEqual(expect.objectContaining({
      previousContent: { field: 'poker.end', value: revisedMillis, isDate: true },
      newContent: { field: 'poker.end', value: null },
    }));
  } finally {
    db.deleteMany('changeHistory', scope);
    db.updateOne('cards', { _id: cardId }, { $unset: { poker: '' } });
  }
});

test('The card vote deadline editor closes and reopens voting', async ({ boardPage: page, board, user }) => {
  const { boardId, slug } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const scope = { boardId, cardId, entityType: 'card', entityId: cardId, group: 'customFields' };
  try {
    db.updateOne('cards', { _id: cardId }, { $set: { vote: { question: 'Ready?', positive: [user.id] } } });
    await page.goto(`/b/${boardId}/${slug}/${cardId}`);
    const editor = page.locator('.js-vote-deadline');
    const localDate = '2020-06-15T12:30';
    const millis = await page.evaluate(value => new Date(value).getTime(), localDate);
    await editor.getByLabel('Change vote end date').fill(localDate);
    await Promise.all([page.waitForEvent('load'), editor.getByRole('button', { name: 'Save', exact: true }).click()]);
    await expect(editor.locator('input')).toHaveValue(localDate);
    await expect(page.locator('.js-vote-positive')).toHaveCount(0);
    await editor.getByRole('button', { name: 'Clear', exact: true }).click();
    await expect(page.locator('.js-vote-positive')).toBeVisible();
    expect(db.findOne('cards', { _id: cardId }).vote.positive).toEqual([user.id]);
    expect(db.find('changeHistory', scope)).toContainEqual(expect.objectContaining({
      previousContent: { field: 'vote.end', value: millis, isDate: true },
      newContent: { field: 'vote.end', value: null },
    }));
  } finally {
    db.deleteMany('changeHistory', scope);
    db.updateOne('cards', { _id: cardId }, { $unset: { vote: '' } });
  }
});

test('Card vote setup records an optional deadline', async ({ boardPage: page, board }) => {
  const { boardId, slug } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const scope = { boardId, cardId, entityType: 'card', entityId: cardId, group: 'customFields' };
  try {
    await page.goto(`/b/${boardId}/${slug}/${cardId}`);
    const setup = page.locator('.js-vote-setup');
    const question = 'Ready for review?';
    const localDate = '2099-06-15T12:30';
    const millis = await page.evaluate(value => new Date(value).getTime(), localDate);
    await setup.getByRole('textbox', { name: 'Voting question' }).fill(question);
    await setup.getByLabel('Change vote end date').fill(localDate);
    await setup.getByRole('button', { name: 'Edit voting' }).click();
    await expect(page.locator('.js-vote-positive')).toBeVisible();
    await expect(page.locator('.js-vote-deadline input')).toHaveValue(localDate);
    expect(db.find('changeHistory', scope)).toEqual(expect.arrayContaining([
      expect.objectContaining({ newContent: { field: 'vote', value: { question } } }),
      expect.objectContaining({ newContent: { field: 'vote.end', value: millis, isDate: true } }),
    ]));
  } finally {
    db.deleteMany('changeHistory', scope);
    db.updateOne('cards', { _id: cardId }, { $unset: { vote: '' } });
  }
});
