'use strict';
const { openRulesMenuEntry } = require('../tests/playwright/helpers/rulesMenu');
// Bots, server side, against the real binary: a board admin's bot to this
// machine is refused when added; handing a card to a bot makes its run, the
// runner reports with its API token - an unknown status refused - and a bot
// stored on this machine is never called (the SSRF guard). The dispatch's
// content is pinned by the plugin's TestBots.
const http = require('http');
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

const auth = token => ({ Authorization: `Bearer ${token}` });

test('Bots displays live board cards in their list columns', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const labelId = db.uid('label');
  db.updateOne('boards', { _id: board.boardId }, { $push: { labels: { _id: labelId, name: 'Review', color: 'green' } } });
  db.updateOne('cards', { _id: card._id }, { $set: {
    cardNumber: 73, createdAt: new Date(Date.now() - 3 * 86400000), labelIds: [labelId],
  } });
  await openRulesMenuEntry(page, 'js-open-rules-bots-view');
  await expect(page).toHaveURL(/rules\?view=bots/);
  const firstList = page.locator(`.js-bots-drop[data-list-id="${board.listIds[0]}"]`);
  const botCard = firstList.locator(`.js-bots-card[data-card-id="${card._id}"]`);
  await expect(botCard.locator('.bots-card-title')).toHaveText('Alpha Card');
  await expect(botCard.locator('.bots-card-top')).toContainText('#73');
  await expect(botCard.locator('.bots-tag.card-label-green')).toHaveText('Review');
  await expect(botCard.locator('.bots-card-meta')).toHaveText('3 d');
  await expect(page.locator(`.js-bots-drop[data-list-id="${board.listIds[1]}"]`)).toBeVisible();
});

test('Bots hides legacy cards from archived swimlanes', async ({ boardPage: page, board, user }) => {
  const lane = db.uid('swim');
  const id = db.uid('card');
  db.insertOne('swimlanes', { _id: lane, boardId: board.boardId, title: 'Archived lane',
    archived: true, type: 'swimlane', sort: 30, createdAt: new Date() });
  db.insertOne('cards', { _id: id, boardId: board.boardId, listId: board.listIds[0],
    swimlaneId: lane, title: 'Hidden legacy card', archived: false, type: 'cardType-card',
    sort: 30, userId: user.id, createdAt: new Date() });
  const run = db.uid('run');
  db.insertOne('botRuns', { _id: run, boardId: board.boardId, cardId: id, status: 'running',
    updatedAt: new Date(), events: [{ text: 'Archived run message' }] });
  try {
    await page.goto(`/b/${board.boardId}/${board.slug}/rules?view=bots`);
    await expect(page.locator('.bots-card-title').filter({ hasText: 'Alpha Card' })).toBeVisible();
    await expect(page.locator(`.js-bots-card[data-card-id="${id}"]`)).toHaveCount(0);
    await expect(page.locator('.bots-live a')).toHaveCount(0);
    await expect(page.locator('.bots-header .quiet')).toHaveText('0 running · 0 waiting for you');
    await expect(page.locator('.bots-activity')).not.toContainText('Archived run message');
    await page.goto(`/b/${board.boardId}/${board.slug}/rules?view=bots&card=${id}`);
    await expect(page.locator('.bots-view')).toBeVisible();
    await expect(page.locator('.bots-drawer')).toHaveCount(0);
  } finally {
    db.deleteMany('botRuns', { _id: run });
    db.deleteMany('cards', { _id: id });
    db.deleteMany('swimlanes', { _id: lane });
  }
});

test('Bots moves a card between list columns', async ({ boardPage: page, board, user }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const existingId = db.uid('card');
  db.insertOne('cards', { _id: existingId, boardId: board.boardId, listId: board.listIds[1],
    swimlaneId: card.swimlaneId, title: 'Destination card', sort: 30, archived: false,
    type: 'cardType-card', userId: user.id, createdAt: new Date() });
  try {
    await page.goto(`/b/${board.boardId}/${board.slug}/rules?view=bots`);
    const source = page.locator(`.js-bots-card[data-card-id="${card._id}"]`);
    const destination = page.locator(`.js-bots-drop[data-list-id="${board.listIds[1]}"]`);
    await source.dragTo(destination.locator('.bots-column-title'));
    await expect(destination.locator('.bots-card-title')).toHaveCount(3);
    await expect(destination.locator('.bots-card-title').last()).toHaveText('Alpha Card');
    const moved = db.findOne('cards', { _id: card._id });
    expect(moved).toMatchObject({ listId: board.listIds[1], swimlaneId: card.swimlaneId });
    expect(moved.sort).toBeGreaterThan(db.findOne('cards', { _id: existingId }).sort);
  } finally {
    db.deleteMany('cards', { _id: existingId });
  }
});

test('Bots reports a card move rejected by the server', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  await page.goto(`/b/${board.boardId}/${board.slug}/rules?view=bots`);
  const moveRoute = /\/(?:move|moveBoardObjects)$/;
  await page.route(moveRoute, route => route.fulfill({
    status: 403, contentType: 'application/json', body: JSON.stringify({ error: 'not-authorized' }),
  }));
  const source = page.locator(`.js-bots-card[data-card-id="${card._id}"]`);
  const destination = page.locator(`.js-bots-drop[data-list-id="${board.listIds[1]}"]`);
  await source.dragTo(destination.locator('.bots-column-title'));
  await expect(page.locator('.js-bots-error[role="alert"]')).toBeVisible();
  expect(db.findOne('cards', { _id: card._id }).listId).toBe(card.listId);
  await page.unroute(moveRoute);
  await source.dragTo(destination.locator('.bots-column-title'));
  await expect(destination.locator(`.js-bots-card[data-card-id="${card._id}"]`)).toBeVisible();
  await expect(page.locator('.js-bots-error')).toHaveCount(0);
  expect(db.findOne('cards', { _id: card._id }).listId).toBe(board.listIds[1]);
});

test('Bots displays board integrations without exposing credentials', async ({ boardPage: page, board }) => {
  const id = db.uid('bot');
  db.insertOne('integrations', { _id: id, boardId: board.boardId, bot: true, enabled: false,
    title: 'Review bot', url: 'https://example.com/private-bot-path', token: 'private-bot-token' });
  try {
    await page.goto(`/b/${board.boardId}/${board.slug}/rules?view=bots`);
    const bot = page.locator('.bots-bot.is-disabled').filter({ hasText: 'Review bot' });
    await expect(bot.locator('.bots-bot-host')).toHaveText('example.com');
    const html = await page.content();
    expect(html).not.toContain('private-bot-token');
    expect(html).not.toContain('private-bot-path');
  } finally {
    db.deleteMany('integrations', { _id: id });
  }
});

test('Bots lets a board admin add and remove a bot', async ({ boardPage: page, board }) => {
  await page.goto(`/b/${board.boardId}/${board.slug}/rules?view=bots`);
  const form = page.locator('.js-bots-add');
  await form.locator('.js-bots-title').fill('Review automation');
  await form.locator('.js-bots-url').fill('https://example.com/review');
  await form.locator('.js-bots-token').fill('private-test-token');
  await form.locator('button[type=submit]').click();
  const bot = page.locator('.bots-bot').filter({ hasText: 'Review automation' });
  await expect(bot).toBeVisible();
  const row = db.findOne('integrations', { boardId: board.boardId, title: 'Review automation' });
  expect(row.bot).toBe(true);
  expect(row.activities).toEqual(['bot-dispatch']);
  expect(await page.content()).not.toContain('private-test-token');
  await bot.locator('.js-bots-remove').click();
  await expect(bot).toHaveCount(0);
  expect(db.findOne('integrations', { _id: row._id })).toBeFalsy();
});

test('Bots displays an existing run on its card and in the live rail', async ({ boardPage: page, board, user }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const id = db.uid('run');
  db.insertOne('botRuns', { _id: id, boardId: board.boardId, cardId: card._id,
    status: 'running', tokens: 42, costUsd: 0.25, updatedAt: new Date(), events: [{ at: new Date('2026-01-02T03:05:00Z'), tool: 'Review', text: 'Opened the report' }] });
  const commentId = db.uid('comment');
  db.insertOne('card_comments', { _id: commentId, boardId: board.boardId, cardId: card._id,
    userId: user.id, text: 'Ready to review', createdAt: new Date('2026-01-02T03:04:00Z') });
  try {
    await page.goto(`/b/${board.boardId}/${board.slug}/rules?view=bots`);
    await expect(page.locator(`.js-bots-card[data-card-id="${card._id}"] .bots-pill.is-running`)).toBeVisible();
    await expect(page.locator('.bots-live a').filter({ hasText: 'Alpha Card' })).toBeVisible();
    await expect(page.locator(`.js-bots-card[data-card-id="${card._id}"] .bots-ticker`)).toContainText('Review: Opened the report');
    await expect(page.locator('.bots-live .bots-ticker')).toHaveText('Review: Opened the report');
    await expect(page.locator('.bots-activity li')).toContainText('Review: Opened the report');
    await page.locator('.bots-live a').filter({ hasText: 'Alpha Card' }).click();
    const drawer = page.locator('.bots-drawer');
    await expect(drawer.locator('h3')).toHaveText('Alpha Card');
    await expect(drawer).toContainText('42 tokens · $0.25');
    const entries = drawer.locator('.bots-thread-text');
    await expect(entries).toHaveText(['Ready to review', /Opened the report/]);
    await drawer.locator('.js-bots-stop').click();
    await expect(drawer.locator('.bots-pill.is-stopped')).toBeVisible();
    await expect(drawer.locator('.js-bots-stop')).toHaveCount(0);
    expect(db.findOne('botRuns', { _id: id }).status).toBe('stopped');
    const event = db.findOne('botRuns', { _id: id }).events.at(-1);
    expect(event).toMatchObject({ status: 'stopped', text: 'stopped' });
    expect(Number.isFinite(Date.parse(event.at))).toBe(true);
    await expect(drawer.locator('.bots-thread-text').last()).toHaveText('stopped');
    const retried = await page.evaluate(runId => Meteor.callAsync('botStop', runId), id);
    expect(retried).toBe('stopped');
    expect(db.findOne('botRuns', { _id: id }).events.filter(item => item.status === 'stopped')).toEqual([event]);
  } finally {
    db.deleteMany('botRuns', { _id: id });
    db.deleteMany('card_comments', { _id: commentId });
  }
});

test('Bots records one event for simultaneous stop requests', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const id = db.uid('run');
  db.insertOne('botRuns', { _id: id, boardId: board.boardId, cardId: card._id,
    status: 'running', updatedAt: new Date() });
  try {
    const results = await page.evaluate(runId =>
      Promise.all(Array.from({ length: 8 }, () => Meteor.callAsync('botStop', runId))), id);
    expect(results).toEqual(Array(8).fill('stopped'));
    const run = db.findOne('botRuns', { _id: id });
    expect(run.status).toBe('stopped');
    expect(run.events).toHaveLength(1);
    expect(run.events[0].status).toBe('stopped');
  } finally {
    db.deleteMany('botRuns', { _id: id });
  }
});

test('Bots preserves completed and failed runs when Stop arrives late', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  for (const status of ['done', 'failed']) {
    const id = db.uid('run');
    const finishedAt = new Date('2026-01-02T03:05:00Z');
    db.insertOne('botRuns', { _id: id, boardId: board.boardId, cardId: card._id,
      status, updatedAt: finishedAt, finishedAt,
      events: [{ status, text: 'Finished by runner', at: finishedAt }] });
    try {
      const before = db.findOne('botRuns', { _id: id });
      expect(await page.evaluate(runId => Meteor.callAsync('botStop', runId), id)).toBe(status);
      expect(db.findOne('botRuns', { _id: id })).toEqual(before);
    } finally {
      db.deleteMany('botRuns', { _id: id });
    }
  }
});

test('Bots displays a pending question and translated run status', async ({ boardPage: page, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const id = db.uid('run');
  db.insertOne('botRuns', { _id: id, boardId: board.boardId, cardId: card._id,
    status: 'awaiting_input', question: 'Which report should I open?', updatedAt: new Date() });
  try {
    await page.goto(`/b/${board.boardId}/${board.slug}/rules?view=bots`);
    const runCard = page.locator(`.js-bots-card[data-card-id="${card._id}"]`);
    await expect(runCard.locator('.bots-question')).toHaveText('Which report should I open?');
    await expect(runCard.locator('.bots-pill')).toHaveText('Waiting for you');
    await expect(page.locator('.bots-header .quiet')).toHaveText('0 running · 1 waiting for you');
  } finally {
    db.deleteMany('botRuns', { _id: id });
  }
});

test('Bots restricts stopping runs to board admins', async ({ page, board, user2 }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const id = db.uid('run');
  db.addBoardMember({ boardId: board.boardId, userId: user2.id });
  db.insertOne('botRuns', { _id: id, boardId: board.boardId, cardId: card._id,
    status: 'running', updatedAt: new Date() });
  try {
    const { loginWithToken, navigateInApp } = require('../tests/playwright/helpers/auth');
    await loginWithToken(page, user2.id, user2.token);
    await navigateInApp(page, `/b/${board.boardId}/${board.slug}/rules?view=bots`);
    await expect(page.locator('.rules-page')).toBeVisible();
    await expect(page.locator('.js-bots-stop')).toHaveCount(0);
    const error = await page.evaluate(runId =>
      Meteor.callAsync('botStop', runId).then(() => null, failure => failure.error), id);
    expect(error).toBe('not-authorized');
    expect(db.findOne('botRuns', { _id: id }).status).toBe('running');
  } finally {
    db.deleteMany('botRuns', { _id: id });
  }
});

test('Bots navigation follows the instance webhook switch', async ({ boardPage: page, board }) => {
  const previous = db.findOne('settings', {});
  const selector = previous ? { _id: previous._id } : { _id: db.uid('settings') };
  if (previous) db.updateOne('settings', selector, { $set: { webhooksDisabled: true } });
  else db.insertOne('settings', { ...selector, webhooksDisabled: true });
  try {
    await page.goto(`/b/${board.boardId}/${board.slug}`);
    await page.locator('.js-toggle-page-sidebar').first().click();
    await page.locator('.board-sidebar .js-open-board-menu').click();
    await expect(page.locator('.js-pop-over .js-open-rules-blocks-view')).toBeVisible();
    await expect(page.locator('.js-pop-over .js-open-rules-bots-view')).toHaveCount(0);
    await page.goto(`/b/${board.boardId}/${board.slug}/rules?view=bots`);
    await expect(page.locator('.js-rules-stage .rules-list')).toHaveCount(1);
    await expect(page.locator('.bots-view')).toHaveCount(0);
  } finally {
    if (!previous) db.deleteMany('settings', selector);
    else db.updateOne('settings', selector, previous.webhooksDisabled === undefined
      ? { $unset: { webhooksDisabled: '' } }
      : { $set: { webhooksDisabled: previous.webhooksDisabled } });
  }
});

test('bots: added, handed a card, reported to, and never called on this machine', async ({ boardPage: page, request, user, board }) => {
  const hits = [];
  const receiver = http.createServer((req, res) => { hits.push(req.url); res.end('ok'); });
  await new Promise(resolve => receiver.listen(0, '127.0.0.1', resolve));
  const target = `http://127.0.0.1:${receiver.address().port}/bot`;
  try {
    const refused = await page.evaluate(([boardId, url]) => Meteor.callAsync('/integrations/insert',
      { boardId, title: 'Local', url, bot: true }).then(() => 'added', e => e.error), [board.boardId, target]);
    expect(refused).toBe('invalid-webhook-url');

    const botId = `bot-${board.boardId}`;
    db.insertOne('integrations', { _id: botId, boardId: board.boardId, title: 'Coder', url: target, type: 'outgoing-webhooks',
      enabled: true, bot: true, activities: ['bot-dispatch'], userId: user.id, createdAt: new Date(), modifiedAt: new Date() });
    const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
    const runId = await page.evaluate(([cardId, id]) => Meteor.callAsync('botDispatch', cardId, id), [card._id, botId]);
    expect(db.findOne('botRuns', { _id: runId }).status).toBe('queued');

    const report = `/api/boards/${board.boardId}/cards/${card._id}/bot-runs/${runId}`;
    const ok = await request.post(report, { headers: auth(user.token), data: { status: 'running', tool: 'Bash', text: 'npm test' } });
    expect(ok.status()).toBe(200);
    expect(db.findOne('botRuns', { _id: runId }).events.at(-1).tool).toBe('Bash');
    expect((await request.post(report, { headers: auth(user.token), data: { status: 'hacked' } })).status()).toBe(400);
    expect((await request.post(report, { data: { status: 'done' } })).status()).not.toBe(200);

    await expect.poll(() => db.findOne('eventlog', { bleed: 'IntegrationBleed' })).toBeTruthy();
    expect(hits).toEqual([]);
  } finally {
    receiver.close();
    db.deleteMany('integrations', { boardId: board.boardId });
    db.deleteMany('botRuns', { boardId: board.boardId });
  }
});
