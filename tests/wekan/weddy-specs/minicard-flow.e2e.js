'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken } = require('../tests/playwright/helpers/auth');

test('minicards show enabled Flow badges from readable cards', async ({ boardPage: page, board, user2 }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  const reason = 'Waiting for <review>';
  db.updateOne('cards', selector, { $set: { flow: { blocked: true, blockedReason: reason, classOfService: 'expedite', moscow: 'must',
    wsjf: { businessValue: 8, timeCriticality: 3, riskReduction: 2, jobSize: 8 } } } });
  const badge = id => page.locator(`.js-minicard[data-card-id="${id}"] .js-minicard-flow-blocked`);
  await page.reload();
  const allFlowBadges = id => page.locator(`.js-minicard[data-card-id="${id}"] [class*=minicard-flow-]`);
  await expect(allFlowBadges(card._id)).toHaveCount(0);

  const linkedId = db.uid('link');
  db.insertOne('cards', { ...card, _id: linkedId, linkedId: card._id, type: 'cardType-linkedCard' });
  const hidden = db.seedBoard({ ownerId: user2.id, title: 'Private source', listCount: 1, cardTitlesPerList: [['Hidden']] });
  try {
    const source = db.findOne('cards', { boardId: hidden.boardId, title: 'Hidden' });
    db.updateOne('cards', { _id: source._id }, { $set: { flow: { blocked: true, blockedReason: 'Private reason' } } });
    const hiddenLink = db.uid('link');
    db.insertOne('cards', { ...card, _id: hiddenLink, linkedId: source._id, type: 'cardType-linkedCard' });
    db.updateOne('boards', { _id: board.boardId }, { $set: { allowsBlockedOnMinicard: true, allowsClassOfServiceOnMinicard: true,
      allowsMoscowOnMinicard: true, allowsWsjfOnMinicard: true } });
    await page.reload();
    for (const id of [card._id, linkedId]) {
      const mini = page.locator(`.js-minicard[data-card-id="${id}"]`);
      await expect(mini.locator('.minicard-flow-class')).toHaveText('Expedite');
      await expect(mini.locator('.minicard-flow-moscow')).toHaveText('Must have');
      await expect(mini.locator('.minicard-flow-wsjf')).toHaveText('1.6');
      await expect(badge(id)).toHaveText('Blocked');
      for (const [selector, glyph] of [
        ['.minicard-flow-class .fa-road', '🛣︎'],
        ['.minicard-flow-wsjf .fa-balance-scale', '⚖︎'],
      ]) {
        const icon = mini.locator(selector);
        await expect(icon).toBeVisible();
        await expect.poll(() => icon.evaluate(element => getComputedStyle(element, '::before').content)).toBe(JSON.stringify(glyph));
      }
      await expect(badge(id)).toHaveCSS('background-color', 'rgb(192, 57, 43)');
      await expect(mini.locator('.minicard-flow-class')).toHaveCSS('background-color', 'rgb(211, 84, 0)');
      await expect(badge(id)).toHaveAttribute('title', 'Blocked: ' + reason);
    }
    await expect(allFlowBadges(hiddenLink)).toHaveCount(0);
    await expect(page.locator('.board-wrapper')).not.toContainText('Private reason');

    db.updateOne('cards', selector, { $set: { 'flow.blocked': false, 'flow.classOfService': 'unknown',
      'flow.moscow': 'unknown', 'flow.wsjf.jobSize': 0 } });
    await page.reload();
    await expect(allFlowBadges(card._id)).toHaveCount(0);
    await expect(allFlowBadges(linkedId)).toHaveCount(0);
  } finally {
    db.cleanup({ boardIds: [hidden.boardId] });
  }
});

test('overdue minicards render the at-risk warning icon', async ({ boardPage: page, board }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  db.updateOne('cards', selector, { $set: { dueAt: new Date(Date.now() - 2 * 86400000) } });
  await page.reload();

  const mark = page.locator(`.js-minicard[data-card-id="${card._id}"] .js-minicard-at-risk`);
  await expect(mark).toHaveAttribute('title', /overdue/);
  const icon = mark.locator('.fa-exclamation-triangle');
  await expect(icon).toBeVisible();
  await expect.poll(() => icon.evaluate(element => getComputedStyle(element, '::before').content)).toBe(JSON.stringify('⚠︎'));

  db.updateOne('cards', selector, { $set: { dueComplete: true } });
  await page.reload();
  await expect(mark).toHaveCount(0);
});

test('active Flowtime minicards show an icon and the interruption count', async ({ boardPage: page, board }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  const badge = page.locator(`.js-minicard[data-card-id="${card._id}"] .minicard-flowtime`);

  db.updateOne('cards', selector, { $set: { flowStartAt: new Date(), flowInterruptions: 2 } });
  await page.reload();
  await expect(badge).toHaveCount(0);

  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsFlowtimeOnMinicard: true } });
  await page.reload();
  await expect(badge).toHaveText('2 interruptions');
  const icon = badge.locator('.fa-bolt');
  await expect(icon).toBeVisible();
  await expect.poll(() => icon.evaluate(element => getComputedStyle(element, '::before').content)).toBe(JSON.stringify('⚡︎'));

  db.updateOne('cards', selector, { $unset: { flowStartAt: 1 } });
  await page.reload();
  await expect(badge).toHaveCount(0);
});

test('minicards show the sort number and icon only when both sorting settings are enabled', async ({ boardPage: page, board }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
  const number = mini.locator('.check-list-sort');
  const boardSelector = { _id: board.boardId };
  db.updateOne('cards', selector, { $set: { sort: 42 } });
  db.updateOne('boards', boardSelector, { $set: { allowsCardSortingByNumber: true, allowsCardSortingByNumberOnMinicard: false } });
  await page.reload();
  await expect(number).toHaveCount(0);

  db.updateOne('boards', boardSelector, { $set: { allowsCardSortingByNumberOnMinicard: true } });
  await page.reload();
  await expect(number).toHaveText('42');
  const icon = mini.locator('.fa-sort-numeric-asc');
  await expect(icon).toBeVisible();
  await expect.poll(() => icon.evaluate(element => getComputedStyle(element, '::before').content)).toBe(JSON.stringify('1↓'));

  db.updateOne('boards', boardSelector, { $set: { allowsCardSortingByNumber: false } });
  await page.reload();
  await expect(number).toHaveCount(0);
});

test('minicards show the forecast icon when enough finished cards exist', async ({ boardPage: page, board }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  const badge = page.locator(`.js-minicard[data-card-id="${card._id}"] .js-minicard-forecast`);
  const day = 86400000;
  const now = Date.now();
  const samples = [2, 3, 4, 5, 6].map(days => ({
    ...card,
    _id: db.uid('forecast'),
    title: `Finished in ${days} days`,
    createdAt: new Date(now - 20 * day),
    endAt: new Date(now - (20 - days) * day),
    modifiedAt: new Date(now - 5 * day),
  }));
  db.insertMany('cards', samples);
  await page.reload();
  await expect(badge).toHaveCount(0);

  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsForecastOnMinicard: true } });
  await page.reload();
  await expect(badge).toHaveAttribute('title', /50 % by .+85 % by /);
  const icon = badge.locator('.fa-line-chart');
  await expect(icon).toBeVisible();
  await expect.poll(() => icon.evaluate(element => getComputedStyle(element, '::before').content)).toBe(JSON.stringify('📈︎'));

  db.updateOne('cards', selector, { $set: { dueComplete: true } });
  await page.reload();
  await expect(badge).toHaveCount(0);

  db.updateOne('cards', selector, { $set: { dueComplete: false } });
  await page.reload();
  await expect(badge).toHaveAttribute('title', /50 % by .+85 % by /);

  db.updateOne('cards', { _id: samples[0]._id }, { $unset: { endAt: 1 } });
  await page.reload();
  await expect(badge).toHaveCount(0);
});

test('linked minicard forecasts use the readable source board history', async ({ boardPage: page, board, user, user2 }) => {
  const target = db.seedBoard({ ownerId: user2.id, cardTitlesPerList: [['Source card']] });
  const source = db.findOne('cards', { boardId: target.boardId });
  const link = db.uid('linked-card');
  try {
    db.updateOne('boards', { _id: target.boardId }, { $set: { permission: 'private' } });
    db.addBoardMember({ boardId: target.boardId, userId: user.id });
    db.updateOne('cards', { _id: source._id }, { $set: { type: 'cardType-card', createdAt: new Date() } });
    const day = 86400000;
    const now = Date.now();
    db.insertMany('cards', [2, 3, 4, 5, 6].map(days => ({
      ...source, _id: db.uid('forecast'), title: 'Finished in ' + days + ' days',
      createdAt: new Date(now - 20 * day),
      endAt: new Date(now - (20 - days) * day),
      modifiedAt: new Date(now - 5 * day),
    })));
    db.insertOne('cards', {
      _id: link, boardId: board.boardId, listId: board.listIds[0], swimlaneId: board.swimlaneId,
      type: 'cardType-linkedCard', linkedId: source._id, title: 'Linked card', archived: false, sort: 900,
    });
    db.updateOne('boards', { _id: board.boardId }, { $set: { allowsForecastOnMinicard: true } });
    const mini = page.locator('.js-minicard[data-card-id="' + link + '"]');
    const badge = mini.locator('.js-minicard-forecast');
    await page.reload();
    await expect(badge).toHaveAttribute('title', /50 % by .+85 % by /);

    db.updateOne('boards', { _id: target.boardId }, { $pull: { members: { userId: user.id } } });
    await page.reload();
    await expect(mini).toBeVisible();
    await expect(badge).toHaveCount(0);
  } finally {
    db.cleanup({ boardIds: [target.boardId] });
  }
});

test('minicards show the dependency icon and count', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const cardId = db.findCardIdByTitle({ boardId, title: 'Alpha Card' });
  const targetId = db.findCardIdByTitle({ boardId, title: 'Beta Card' });
  const badge = page.locator(`.js-minicard[data-card-id="${cardId}"] .minicard-dependencies`);
  await expect(badge).toHaveCount(0);

  const url = `/api/boards/${boardId}/cards/${cardId}/dependencies`;
  const headers = { Authorization: `Bearer ${user.token}` };
  const added = await page.request.post(url, { headers, data: { cardId: targetId, type: 'blocks' } });
  expect(added.status()).toBe(200);
  await page.reload();
  await expect(badge).toHaveText('1');
  const icon = badge.locator('.fa-link');
  await expect(icon).toBeVisible();
  await expect.poll(() => icon.evaluate(element => getComputedStyle(element, '::before').content)).toBe(JSON.stringify('🔗︎'));

  for (const name of ['chain-broken', 'arrow-right', 'long-arrow-right', 'ban', 'lock',
    'check', 'bug', 'bolt', 'exclamation-triangle', 'flag', 'random',
    'sitemap', 'share-alt', 'code-fork', 'tasks']) {
    const changed = await page.request.put(`${url}/${targetId}`, { headers, data: { icon: name } });
    expect(changed.status()).toBe(200);
    await page.reload();
    const customIcon = badge.locator(`.fa-${name}`);
    await expect(customIcon).toBeVisible();
    await expect.poll(() => customIcon.evaluate(element => getComputedStyle(element, '::before').content))
      .toMatch(/^".+"$/u);
  }

  db.updateOne('boards', { _id: boardId }, { $set: { allowsDependenciesOnMinicard: false } });
  await page.reload();
  await expect(badge).toHaveCount(0);
  db.updateOne('boards', { _id: boardId }, { $set: { allowsDependenciesOnMinicard: true } });
  await page.reload();
  await expect(badge).toHaveText('1');
  await expect(badge.locator('.fa-tasks')).toBeVisible();

  const removed = await page.request.delete(`${url}/${targetId}`, { headers });
  expect(removed.status()).toBe(200);
  await page.reload();
  await expect(badge).toHaveCount(0);
});

test('minicards distinguish Story and Task with visible card-kind icons', async ({ boardPage: page, board }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  const badge = page.locator(`.js-minicard[data-card-id="${card._id}"] .card-kind-badge`);
  await expect(badge).toHaveCount(0);

  for (const [kind, title, iconClass, glyph] of [
    ['story', 'Story', 'fa-book', '📕︎'],
    ['task', 'Task', 'fa-check-square-o', '☑︎'],
  ]) {
    db.updateOne('cards', selector, { $set: { cardKind: kind } });
    await page.reload();
    await expect(badge).toHaveAttribute('title', title);
    const icon = badge.locator(`.${iconClass}`);
    await expect(icon).toBeVisible();
    await expect.poll(() => icon.evaluate(element => getComputedStyle(element, '::before').content)).toBe(JSON.stringify(glyph));
  }
});

test('minicards show location, recent activity and Planning Poker icons', async ({ boardPage: page, board }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
  db.updateOne('cards', selector, { $set: {
    locations: [{ name: 'Workshop' }, { name: 'Remote <lab>' }],
    dateLastActivity: new Date(),
    poker: { question: 'Estimate this', estimation: 8 },
  } });
  await page.reload();
  await expect(mini.locator('.minicard-location, .minicard-last-activity')).toHaveCount(0);

  db.updateOne('boards', { _id: board.boardId }, { $set: {
    allowsLocationOnMinicard: true,
    allowsActivitiesOnMinicard: true,
  } });
  await page.reload();
  await expect(mini.locator('.minicard-location')).toHaveText(['Workshop', 'Remote <lab>']);
  await expect(mini.locator('.minicard-poker')).toHaveAttribute('title', 'Estimate this');
  for (const [selector, glyph] of [
    ['.minicard-location .fa-map-marker', '📍︎'],
    ['.minicard-last-activity .fa-history', '↺'],
    ['.minicard-poker .fa-check-square', '☑︎'],
  ]) {
    const icon = mini.locator(selector).first();
    await expect(icon).toBeVisible();
    await expect.poll(() => icon.evaluate(element => getComputedStyle(element, '::before').content)).toBe(JSON.stringify(glyph));
  }

  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsLocationOnMinicard: false } });
  await page.reload();
  await expect(mini.locator('.minicard-location')).toHaveCount(0);
  await expect(mini.locator('.minicard-last-activity')).toBeVisible();

  db.updateOne('boards', { _id: board.boardId }, { $set: {
    allowsActivitiesOnMinicard: false,
    allowsLocationOnMinicard: true,
  } });
  await page.reload();
  await expect(mini.locator('.minicard-last-activity')).toHaveCount(0);
  await expect(mini.locator('.minicard-location')).toHaveText(['Workshop', 'Remote <lab>']);

  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsPokerOnMinicard: false } });
  await page.reload();
  await expect(mini.locator('.minicard-poker')).toHaveCount(0);
  await mini.locator('.minicard-title').click();
  await expect(page.locator('.card-details-group-poker')).toBeVisible();
  expect(db.findOne('cards', selector).poker).toMatchObject({ question: 'Estimate this', estimation: 8 });
});

test('minicards distinguish positive and negative vote counts with icons', async ({ boardPage: page, board, user }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  const badge = page.locator(`.js-minicard[data-card-id="${card._id}"] .minicard-vote`);
  await expect(badge).toHaveCount(0);

  db.updateOne('cards', selector, { $set: { vote: { question: 'Ready to ship?', positive: [user.id], negative: [] } } });
  await page.reload();
  await expect(badge).toHaveAttribute('title', 'Ready to ship?');
  await expect(badge.locator('.badge-text')).toHaveText(['1', '0']);
  for (const [direction, glyph] of [['up', '👍︎'], ['down', '👎︎']]) {
    const icon = badge.locator(`.fa-thumbs-${direction}`);
    await expect(icon).toBeVisible();
    await expect.poll(() => icon.evaluate(element => getComputedStyle(element, '::before').content)).toBe(JSON.stringify(glyph));
  }

  await expect(badge.locator('.fa-thumbs-up').locator('..')).toHaveClass(/text-green/);
  const updatedVote = { question: 'Ready to ship?', positive: [], negative: [user.id] };
  db.updateOne('cards', selector, { $set: { vote: updatedVote } });
  await page.reload();
  await expect(badge.locator('.badge-text')).toHaveText(['0', '1']);
  await expect(badge.locator('.fa-thumbs-down').locator('..')).toHaveClass(/text-red/);
  await expect(badge.locator('.fa-thumbs-up').locator('..')).not.toHaveClass(/text-green/);

  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsVoteOnMinicard: false } });
  await page.reload();
  await expect(badge).toHaveCount(0);
  expect(db.findOne('cards', selector).vote).toMatchObject(updatedVote);
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsVoteOnMinicard: true } });
  await page.reload();
  await expect(badge.locator('.badge-text')).toHaveText(['0', '1']);
});

test('minicard checklist counts show a checkbox icon and completion', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const cardId = db.findCardIdByTitle({ boardId, title: 'Alpha Card' });
  const checklistId = db.uid('checklist');
  const itemId = db.uid('item');
  db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Release checklist', sort: 0 });
  db.insertOne('checklistItems', { _id: itemId, boardId, cardId, checklistId, title: 'Verify package', isFinished: false, sort: 0 });
  const badge = page.locator(`.js-minicard[data-card-id="${cardId}"] .badge[title="Checklists"]`);
  await page.reload();
  await expect(badge).toHaveCount(0);

  db.updateOne('boards', { _id: boardId }, { $set: { allowsChecklistCountBadgeOnMinicard: true } });
  await page.reload();
  await expect(badge).toHaveText('0/1');
  const icon = badge.locator('.fa-check-square-o');
  await expect(icon).toBeVisible();
  await expect.poll(() => icon.evaluate(element => getComputedStyle(element, '::before').content)).toBe(JSON.stringify('☑︎'));

  db.updateOne('checklistItems', { _id: itemId }, { $set: { isFinished: true } });
  await page.reload();
  await expect(badge).toHaveText('1/1');
  await expect(badge).toHaveClass(/is-finished/);

  db.updateOne('checklists', { _id: checklistId }, {
    $set: { showChecklistAtMinicard: true, hideCheckedChecklistItems: true },
  });
  const mini = page.locator(`.js-minicard[data-card-id="${cardId}"]`);
  await page.reload();
  await expect(mini).not.toContainText('Verify package');
  await expect(badge).toHaveText('1/1');
  await expect(badge).toHaveClass(/is-finished/);

  db.updateOne('boards', { _id: boardId }, { $set: { allowsChecklistCountBadgeOnMinicard: false } });
  await page.reload();
  await expect(mini).toBeVisible();
  await expect(badge).toHaveCount(0);
});

test('an opened card can be blocked with a reason and unblocked', async ({ boardPage: page, board, user }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsBlockedOnCard: true, allowsBlockedOnMinicard: true } });
  await page.reload();
  const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
  await mini.locator('.minicard-title').click();
  const toggle = page.locator('.js-card-flow-blocked');
  const reason = page.locator('.js-card-flow-blocked-reason');
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await expect(reason).toBeVisible();
  await expect(page.locator('.card-flow-blocked-since')).toBeVisible();
  await reason.fill('Waiting for review');
  await reason.press('Tab');
  const badge = mini.locator('.js-minicard-flow-blocked');
  await expect(badge).toHaveAttribute('title', 'Blocked: Waiting for review');
  expect(db.findOne('cards', selector).flow).toMatchObject({ blocked: true, blockedBy: user.id, blockedReason: 'Waiting for review' });
  await toggle.uncheck();
  await expect(reason).toHaveCount(0);
  await expect(badge).toHaveCount(0);
  expect(db.findOne('cards', selector).flow).not.toHaveProperty('blockedAt');
});

test('an opened card can set and clear its MoSCoW priority', async ({ boardPage: page, board, user }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsMoscowOnCard: true, allowsMoscowOnMinicard: true } });
  await page.reload();
  const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
  await mini.locator('.minicard-title').click();
  const select = page.locator('.js-card-flow-moscow');
  const badge = mini.locator('.minicard-flow-moscow');
  await expect(select).toHaveValue('');

  const invalid = await page.request.post(`/b/${board.boardId}/cards/${card._id}/flow/moscow`, {
    headers: { Authorization: `Bearer ${user.token}` },
    form: { moscow: 'invalid' },
  });
  expect(invalid.status()).toBe(400);
  for (const [value, label] of [['must', 'Must have'], ['should', 'Should have'], ['could', 'Could have'], ['wont', "Won't have"]]) {
    await select.selectOption(value);
    await expect.poll(() => db.findOne('cards', selector).flow?.moscow).toBe(value);
    await expect(badge).toHaveText(label);
    await expect(select).toHaveValue(value);
  }

  await select.selectOption('');
  await expect(badge).toHaveCount(0);
  expect(db.findOne('cards', selector).flow).not.toHaveProperty('moscow');
});

test('an opened card can score and clear WSJF components', async ({ boardPage: page, board, user }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsWsjfOnCard: true, allowsWsjfOnMinicard: true } });
  await page.reload();
  const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
  await mini.locator('.minicard-title').click();
  const component = key => page.locator(`.js-card-flow-wsjf[data-part="${key}"]`);
  const score = page.locator('.card-flow-wsjf-score');
  const badge = mini.locator('.minicard-flow-wsjf');
  await expect(score).toHaveCount(0);

  const invalid = await page.request.post(`/b/${board.boardId}/cards/${card._id}/flow/wsjf`, {
    headers: { Authorization: `Bearer ${user.token}` },
    form: { component: 'jobSize', wsjf: '4' },
  });
  expect(invalid.status()).toBe(400);
  for (const [part, value] of [['businessValue', '8'], ['timeCriticality', '5'], ['riskReduction', '3'], ['jobSize', '2']]) {
    await component(part).selectOption(value);
    await expect.poll(() => db.findOne('cards', selector).flow?.wsjf?.[part]).toBe(Number(value));
    await expect(component(part)).toHaveValue(value);
  }
  await expect(score).toHaveText('8');
  await expect(badge).toHaveText('8');

  await component('jobSize').selectOption('13');
  await expect(score).toHaveText('1.2');
  await expect(badge).toHaveText('1.2');
  await component('jobSize').selectOption('');
  await expect(score).toHaveCount(0);
  await expect(badge).toHaveCount(0);
  expect(db.findOne('cards', selector).flow.wsjf).toEqual({ businessValue: 8, timeCriticality: 5, riskReduction: 3 });
});

test('an opened card refuses a second open Expedite and frees the slot when cleared', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const alpha = { boardId, title: 'Alpha Card' };
  const beta = { boardId, title: 'Beta Card' };
  db.updateOne('boards', { _id: boardId }, { $set: { allowsClassOfServiceOnCard: true, allowsClassOfServiceOnMinicard: true } });
  db.updateOne('cards', alpha, { $set: { flow: { classOfService: 'expedite' } } });
  await page.reload();
  const open = async filter => {
    const card = db.findOne('cards', filter);
    await page.locator(`.js-minicard[data-card-id="${card._id}"] .minicard-title`).click();
  };
  await open(beta);
  const select = page.locator('.js-card-flow-class');
  const dialog = page.waitForEvent('dialog').then(async alert => {
    const message = alert.message();
    await alert.accept();
    return message;
  });
  await select.selectOption('expedite');
  expect(await dialog).toContain('Expedite');
  await expect(select).toHaveValue('');
  expect(db.findOne('cards', beta).flow?.classOfService).toBeUndefined();

  await page.locator('.js-close-card-details').click();
  await open(alpha);
  await expect(select).toHaveValue('expedite');
  await select.selectOption('');
  await expect.poll(() => db.findOne('cards', alpha).flow?.classOfService).toBeUndefined();
  await page.locator('.js-close-card-details').click();
  await open(beta);
  await select.selectOption('expedite');
  await expect.poll(() => db.findOne('cards', beta).flow?.classOfService).toBe('expedite');
});

test('site admins can hide and restore Flow fields on an open board', { tag: '@site-wide' }, async ({ boardPage: page, board, browser, baseURL, adminUser }) => {
  const { boardId } = board;
  const selector = { boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  db.updateOne('boards', { _id: boardId }, { $set: {
    allowsBlockedOnCard: true, allowsBlockedOnMinicard: true,
    allowsClassOfServiceOnCard: true, allowsClassOfServiceOnMinicard: true,
    allowsMoscowOnCard: true, allowsMoscowOnMinicard: true,
    allowsWsjfOnCard: true, allowsWsjfOnMinicard: true,
  } });
  db.updateOne('cards', selector, { $set: { flow: {
    blocked: true, classOfService: 'standard', moscow: 'must',
    wsjf: { businessValue: 8, timeCriticality: 5, riskReduction: 3, jobSize: 2 },
  } } });
  await page.reload();
  const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
  await mini.locator('.minicard-title').click();
  const admin = await browser.newContext({ baseURL });
  const features = await admin.newPage();
  const settings = db.findOne('settings', {});
  try {
    await loginWithToken(features, adminUser.id, adminUser.token);
    await features.goto('/admin/settings/features');
    for (const [field, badgeKey] of [['blocked', 'blocked'], ['classOfService', 'class'], ['moscow', 'moscow'], ['wsjf', 'wsjf']]) {
      const toggle = features.locator(`.js-admin-minicard-control[data-field="${field}"]`);
      const badge = mini.locator(`.minicard-flow-${badgeKey}`);
      const row = page.locator(`.card-details-item-flow-${badgeKey}`);
      await expect(badge).toBeVisible();
      await expect(row).toBeVisible();
      await expect(toggle).toHaveAttribute('aria-checked', 'true');
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-checked', 'false');
      await expect.poll(() => db.findOne('settings', { _id: settings._id }).cardFieldStates?.[field]).toBe(false);
      await expect(badge).toHaveCount(0);
      await expect(row).toHaveCount(0);
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-checked', 'true');
      await expect(badge).toBeVisible();
      await expect(row).toBeVisible();
    }
  } finally {
    db.updateOne('settings', { _id: settings._id }, settings.cardFieldStates === undefined
      ? { $unset: { cardFieldStates: '' } }
      : { $set: { cardFieldStates: settings.cardFieldStates } });
    await admin.close();
  }
});

test('minicard completion control saves and clears completion', async ({ boardPage: page, board }) => {
  const selector = { boardId: board.boardId, title: 'Alpha Card' };
  const card = db.findOne('cards', selector);
  const control = page.locator('.js-minicard[data-card-id="' + card._id + '"] .js-toggle-card-complete');
  await expect(control).toHaveCount(0);
  db.updateOne('cards', selector, { $set: { dueComplete: false } });
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsDueCompleteOnMinicard: true } });
  await page.reload();
  for (const complete of [true, false]) {
    await expect(control).toHaveAttribute('data-complete', String(complete));
    await expect(control).toHaveAccessibleName(complete ? 'Mark as complete' : 'Mark as incomplete');
    await control.focus();
    await expect(control).toBeFocused();
    await page.keyboard.press('Enter');
    await expect.poll(() => db.findOne('cards', selector).dueComplete).toBe(complete);
    await expect.poll(() => db.findOne('changeHistory', {
      boardId: board.boardId, cardId: card._id, group: 'dates',
      'newContent.field': 'dueComplete', 'newContent.value': complete,
    })).toMatchObject({ changeType: 'edited', entityType: 'card', previousContent: { value: !complete } });
    await page.reload();
    await expect(control).toHaveAttribute('data-complete', String(!complete));
  }

  for (const [direction, key, complete] of [['undo', 'undone', true], ['redo', 'redone', false]]) {
    const response = await page.request.post('/_methods/changeHistory.' + direction + 'Last', {
      data: [board.boardId],
    });
    expect(response.ok()).toBe(true);
    expect(await response.json()).toMatchObject({ result: { [key]: true } });
    await expect.poll(() => db.findOne('cards', selector).dueComplete).toBe(complete);
    await page.reload();
    await expect(control).toHaveAttribute('data-complete', String(!complete));
  }

  const completed = db.findOne('changeHistory', {
    boardId: board.boardId, cardId: card._id, changeType: 'edited',
    'newContent.field': 'dueComplete', 'newContent.value': true,
  });
  const boardUrl = page.url();
  await page.goto('/b/' + board.boardId + '/history?card=' + card._id);
  await page.locator('.js-history-select[value="' + completed._id + '"]').check();
  await page.locator('.js-history-restore').click();
  await expect.poll(() => db.findOne('cards', selector).dueComplete).toBe(true);
  await page.goto(boardUrl);
  await expect(control).toHaveAttribute('data-complete', 'false');
});
