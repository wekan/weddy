'use strict';

const { test, expect } = require('../fixtures');
const { loginWithToken, navigateInApp } = require('../helpers/auth');
const db = require('../helpers/db');
const { canonical, sha256 } = require('../../../models/lib/changeHistoryIntegrity');

for (const dataset of [
  { collection: 'notificationEmailJobs', report: 'emailRecoveryReport', slug: 'email-recovery',
    seed: id => ({ _id: id, userId: id, state: 'pending', attempts: 1, subject: 'PRIVATE RECOVERY CONTENT' }),
    id: row => row.userId },
  { collection: 'activityNotificationIntents', report: 'activityNotificationRecoveryReport',
    slug: 'activity-notification-recovery',
    seed: id => {
      const activity = { _id: id, boardId: 'recovery-report', createdAt: new Date(), text: 'PRIVATE RECOVERY CONTENT' };
      return { _id: sha256(canonical(['activity-notification-intent', id])), state: 'pending',
        version: 1, writerId: 'recovery-test', activityHash: sha256(canonical(activity)), activity };
    },
    id: row => row.activityId, status: 'missing' },
]) {
  test(`${dataset.slug} searches and pages through matching rows`, async ({ page, adminUser }) => {
    const prefix = db.uid('recovery-page') + '.*';
    const documents = Array.from({ length: 13 }, (_, index) => dataset.seed(prefix + '-' + index));
    const unrelated = dataset.seed(db.uid('unrelated-recovery'));
    const ids = [...documents.map(document => document._id), unrelated._id];
    try {
      for (const document of [...documents, unrelated]) db.insertOne(dataset.collection, document);
      await loginWithToken(page, adminUser.id, adminUser.token);
      await navigateInApp(page, '/admin/problems/recovery');
      const panel = page.locator(`#${dataset.slug}, .${dataset.slug}-reports`);
      const search = panel.getByRole('searchbox');
      const rows = panel.locator('tbody tr');
      await search.fill(db.uid('no-matching-recovery'));
      await search.press('Enter');
      await expect(panel.locator('.table-page-empty')).toBeVisible();
      await expect(rows).toHaveCount(0);
      await search.fill(prefix);
      await search.press('Enter');
      await expect(rows).toHaveCount(10);
      await panel.locator('.js-table-page-next').click();
      await expect(rows).toHaveCount(3);
      const added = dataset.seed(prefix + '-zz');
      ids.push(added._id);
      db.insertOne(dataset.collection, added);
      await panel.locator('[data-action^="refresh-"]').click();
      await expect(rows).toHaveCount(4);
      await panel.locator('.js-table-page-prev').click();
      await expect(rows).toHaveCount(10);

      if (process.env.WEKAN_PLAYWRIGHT_TARGET === 'welite-html5') {
        const url = new URL(page.url());
        const parameter = dataset.status ? 'activity' : 'email';
        const other = dataset.status ? 'email' : 'activity';
        const otherSearch = 'other report & filter';
        url.searchParams.set(parameter + 'Page', '99');
        url.searchParams.set(other + 'Search', otherSearch);
        url.searchParams.set(other + 'Page', '2');
        await page.goto(url.href);
        await expect(rows).toHaveCount(4);
        await panel.locator('.js-table-page-prev').click();
        await expect(rows).toHaveCount(10);
        expect(new URL(page.url()).searchParams.get(other + 'Search')).toBe(otherSearch);
        expect(new URL(page.url()).searchParams.get(other + 'Page')).toBe('2');
        await search.fill(prefix + '-zz');
        await search.press('Enter');
        await expect(rows).toHaveCount(1);
        expect(new URL(page.url()).searchParams.get(other + 'Search')).toBe(otherSearch);
        expect(new URL(page.url()).searchParams.get(other + 'Page')).toBe('2');
      }
    } finally {
      db.deleteMany(dataset.collection, { _id: { $in: ids } });
    }
  });

  test(`${dataset.slug} exposes only admin report summaries`, async ({ page, adminUser, user }) => {
    const prefix = db.uid('recovery') + '.*';
    const ids = Array.from({ length: 13 }, (_, index) => prefix + '-' + index);
    const documents = ids.map(dataset.seed);
    const legacyBoardId = db.uid('legacy-recovery-board');
    if (dataset.status) documents[1].boardId = legacyBoardId;
    const invalidActivityId = dataset.status ? ids[0] : null;
    if (invalidActivityId) documents[0].version = 2;
    const report = number => page.evaluate(async ({ method, search, number }) => {
      try { return await Meteor.callAsync(method, { search, page: number }); }
      catch (error) { return { error: error.error }; }
    }, { method: dataset.report, search: '  ' + prefix + '  ', number });
    try {
      for (const document of documents) db.insertOne(dataset.collection, document);
      await loginWithToken(page, adminUser.id, adminUser.token);
      await navigateInApp(page, '/admin/problems/recovery');

      if (dataset.status) {
        const legacy = await page.evaluate(search => Meteor.callAsync('activityNotificationRecoveryReport',
          { search, page: 1 }), legacyBoardId);
        expect(legacy.total).toBe(1);
        expect(legacy.rows.map(dataset.id)).toEqual([ids[1]]);
      }
      const first = await report(1);
      const last = await report(99);
      expect(first).toMatchObject({ total: 13, page: 1 });
      expect(last).toMatchObject({ total: 13, page: 2 });
      expect(first.rows).toHaveLength(10);
      expect(last.rows).toHaveLength(3);
      expect([...first.rows, ...last.rows].map(dataset.id).sort()).toEqual(ids.sort());
      if (dataset.status) {
        for (const row of [...first.rows, ...last.rows]) {
          expect(row.status).toBe(row.activityId === invalidActivityId ? 'invalid' : dataset.status);
          expect(row.canRetry).toBe(false);
        }
      }
      expect(JSON.stringify([...first.rows, ...last.rows])).not.toContain('PRIVATE RECOVERY CONTENT');

      const link = page.locator(`[data-dataset="${dataset.slug}"]`);
      await expect(link).toBeVisible();
      const url = new URL(await link.getAttribute('href'), page.url());
      const response = await page.request.get(url.href);
      expect(response.status()).toBe(200);
      const csv = await response.text();
      for (const id of ids) expect(csv).toContain(id);
      expect(csv).not.toContain('PRIVATE RECOVERY CONTENT');
      url.searchParams.set('authToken', user.token);
      expect((await page.request.get(url.href)).status()).toBe(403);

      await loginWithToken(page, user.id, user.token);
      expect(await report(1)).toEqual({ error: 'not-authorized' });
    } finally {
      db.deleteMany(dataset.collection, { _id: { $in: documents.map(document => document._id) } });
    }
  });
}

test('email Recovery replays a compact cancellation without changing newer mail', async ({ page, adminUser, user }) => {
  const requestId = sha256(db.uid('compact-email-cancel'));
  const jobId = db.uid('new-email');
  const args = { userId: user.id, action: 'cancel', requestId };
  const report = command => page.evaluate(async command => {
    try { return await Meteor.callAsync('controlEmailRecovery', command); }
    catch (error) { return { error: error.error }; }
  }, command);
  try {
    db.insertOne('notificationEmailCommands', {
      _id: requestId,
      compactReceiptVersion: 1,
      status: 'completed',
      identityHash: sha256(canonical([user.id, 'cancel', adminUser.id])),
    });
    db.insertOne('notificationEmailJobs', {
      _id: jobId, userId: user.id, state: 'pending', attempts: 0,
      createdAt: new Date(), nextAttemptAt: new Date(Date.now() + 86400000),
      subject: 'Newer mail',
    });
    await loginWithToken(page, adminUser.id, adminUser.token);
    await navigateInApp(page, '/admin/problems/recovery');

    expect(await report(args)).toEqual({ status: 'completed' });
    expect(await report({ ...args, action: 'retry' })).toEqual({ error: 'email-recovery-failed' });
    expect(db.findOne('notificationEmailJobs', { _id: jobId }))
      .toMatchObject({ state: 'pending', subject: 'Newer mail' });
    expect(db.findOne('notificationEmailControls', { _id: user.id })).toBeNull();
  } finally {
    db.deleteMany('notificationEmailCommands', { _id: requestId });
    db.deleteMany('notificationEmailJobs', { _id: jobId });
    db.deleteMany('notificationEmailControls', { _id: user.id });
  }
});

test('email Recovery retries failed mail and cancels only mail before its cutoff', async ({ page, adminUser, user }) => {
  const id = db.uid('email-failed');
  const recipient = user.id;
  const pause = { userId: recipient, action: 'pause', requestId: sha256(db.uid('pause-mail')) };
  const future = new Date(Date.now() + 3600000);
  const retry = { userId: recipient, action: 'retry', requestId: sha256(db.uid('retry-mail')) };
  const cancel = { userId: recipient, action: 'cancel', requestId: sha256(db.uid('cancel-mail')) };
  const command = args => page.evaluate(args => Meteor.callAsync('controlEmailRecovery', args), args);
  try {
    db.insertOne('notificationEmailJobs', {
      _id: id, userId: recipient, state: 'failed', attempts: 5, cycleAttempts: 5,
      createdAt: new Date(), lastFailure: 'retry-limit', subject: 'Remove on cancellation',
    });
    db.insertOne('notificationEmailJobs', {
      _id: id + '-new', userId: recipient, state: 'pending', attempts: 0,
      createdAt: future, nextAttemptAt: future, subject: 'Keep newer mail',
    });
    await loginWithToken(page, adminUser.id, adminUser.token);
    await navigateInApp(page, '/admin/problems/recovery');

    expect(await command(pause)).toEqual({ status: 'completed' });
    expect(await command(retry)).toEqual({ status: 'completed' });
    const report = await page.evaluate(userId => Meteor.callAsync('emailRecoveryReport', {
      search: userId, page: 1,
    }), recipient);
    expect(report.rows).toEqual([
      expect.objectContaining({ userId: recipient, lastAction: 'retry', changedBy: adminUser.id }),
    ]);
    expect(db.findOne('notificationEmailJobs', { _id: id }))
      .toMatchObject({ state: 'pending', attempts: 5, cycleAttempts: 0, retryRequestId: retry.requestId });
    expect(await command(cancel)).toEqual({ status: 'completed' });
    expect(await command(cancel)).toEqual({ status: 'completed' });
    if (process.env.WEKAN_PLAYWRIGHT_TARGET === 'welite-html5') {
      await page.reload();
      const row = page.locator('#email-recovery tbody tr').filter({
        has: page.getByRole('cell', { name: recipient, exact: true }),
      });
      await expect(row.getByRole('cell', { name: /^Cancel queued messages [(]/ })).toBeVisible();
    }

    const cancelled = db.findOne('notificationEmailJobs', { _id: id });
    expect(cancelled.state).toBe('cancelled');
    expect(cancelled.subject).toBeUndefined();
    expect(db.findOne('notificationEmailJobs', { _id: id + '-new' }))
      .toMatchObject({ state: 'pending', subject: 'Keep newer mail' });
  } finally {
    db.deleteMany('notificationEmailJobs', { userId: recipient });
    db.deleteMany('notificationEmailControls', { _id: recipient });
    db.deleteMany('notificationEmailCommands', { _id: { $in: [pause.requestId, retry.requestId, cancel.requestId] } });
  }
});

test('activity Recovery shows receipt IDs for cancelled intents', async ({ page, adminUser }) => {
  const marker = db.uid('cancelled-receipt');
  const intentId = sha256(canonical(['activity-notification-intent', marker]));
  db.insertOne('activityNotificationIntents', {
    _id: intentId, state: 'cancelled', activityId: marker, boardId: marker + '-board',
    cardId: marker + '-card', createdAt: new Date('2025-01-02T03:04:05Z'),
    activity: { _id: 'stale-activity', boardId: 'stale-board', cardId: 'stale-card',
      createdAt: new Date('2024-01-02T03:04:05Z') },
  });
  db.insertOne('activityNotificationControls', {
    _id: intentId, revision: 1, paused: true, cancelled: true, actorId: adminUser.id,
    changedAt: new Date(), requestId: sha256(marker + '-cancel'),
  });
  try {
    await loginWithToken(page, adminUser.id, adminUser.token);
    await navigateInApp(page, '/admin/problems/recovery');
    const report = await page.evaluate(search => Meteor.callAsync('activityNotificationRecoveryReport',
      { search, page: 1 }), marker);
    expect(report.total).toBe(1);
    expect(report.rows[0]).toMatchObject({
      activityId: marker, boardId: marker + '-board', cardId: marker + '-card',
      status: 'cancelled', canRetry: false,
    });
    expect(new Date(report.rows[0].createdAt).toISOString()).toBe('2025-01-02T03:04:05.000Z');
  } finally {
    db.deleteMany('activityNotificationControls', { _id: intentId });
    db.deleteMany('activityNotificationIntents', { _id: intentId });
  }
});

test('activity Recovery pauses, resumes and compacts a cancelled intent', async ({ page, adminUser, user }) => {
  const activity = {
    _id: db.uid('activity-control'), boardId: 'recovery-report',
    createdAt: new Date(), text: 'PRIVATE RECOVERY CONTENT',
  };
  const intentId = sha256(canonical(['activity-notification-intent', activity._id]));
  const planId = sha256(canonical(['activity-notification-plan', activity._id]));
  const call = (method, args) => page.evaluate(async ({ method, args }) => {
    try { return await Meteor.callAsync(method, args); }
    catch (error) { return { error: error.error }; }
  }, { method, args });
  const control = (paused, revision) => call('controlActivityNotificationRecovery', {
    intentId, paused, expectedRevision: revision, requestId: sha256(db.uid('hold-activity')),
  });
  const cancel = { intentId, expectedRevision: 2, requestId: sha256(db.uid('cancel-activity')) };
  try {
    db.insertOne('activityNotificationIntents', {
      _id: intentId, state: 'pending', version: 1, writerId: user.id,
      activityHash: sha256(canonical(activity)), activity,
    });
    await loginWithToken(page, adminUser.id, adminUser.token);
    await navigateInApp(page, '/admin/problems/recovery');

    db.insertOne('activityNotificationLeases', {
      _id: intentId, owner: 'test-worker', expiresAt: new Date(Date.now() + 60000),
    });
    try {
      expect(await control(true, 0)).toEqual({ error: 'activity-recovery-busy' });
      expect(db.findOne('activityNotificationControls', { _id: intentId })).toBeFalsy();
    } finally {
      db.deleteMany('activityNotificationLeases', { _id: intentId, owner: 'test-worker' });
    }
    expect(await control(true, 0)).toEqual({ revision: 1, paused: true });
    expect(await control(false, 0)).toMatchObject({ error: 'activity-recovery-control-conflict' });
    const panel = page.locator('#activity-notification-recovery, .activity-notification-recovery-reports');
    await panel.getByRole('button', { name: 'Pause delivery' }).click();
    await expect(panel.getByRole('alert')).toContainText('changed since it was loaded');
    await expect(panel.getByRole('button', { name: 'Resume delivery' })).toBeVisible();
    expect(await control(false, 1)).toEqual({ revision: 2, paused: false });
    expect(await call('cancelActivityNotificationRecovery', cancel))
      .toMatchObject({ revision: 3, paused: true, cancelled: true });
    expect(await call('cancelActivityNotificationRecovery', cancel))
      .toMatchObject({ revision: 3, paused: true, cancelled: true });
    expect(await control(false, 3)).toHaveProperty('error');

    const receipt = db.findOne('activityNotificationIntents', { _id: intentId });
    expect(receipt).toMatchObject({ state: 'cancelled', activityId: activity._id, boardId: activity.boardId });
    expect(receipt.activity).toBeUndefined();
    expect(db.findOne('activityNotificationPlans', { _id: planId }))
      .toMatchObject({ cancelled: true, compactReceiptVersion: 1 });
  } finally {
    db.deleteMany('activityNotificationPlans', { _id: planId });
    for (const collection of ['activityNotificationIntents', 'activityNotificationControls', 'activityNotificationLeases']) {
      db.deleteMany(collection, { _id: intentId });
    }
  }
});

test('activity Recovery cancels only intents older than the selected age', async ({ page, adminUser, user }) => {
  const collection = 'activityNotificationIntents';
  const makeIntent = days => {
    const activity = {
      _id: db.uid('age-cancel'), boardId: 'recovery-report',
      createdAt: new Date(Date.now() - days * 86400000),
    };
    return {
      _id: sha256(canonical(['activity-notification-intent', activity._id])),
      state: 'pending', version: 1, writerId: 'recovery-test',
      activityHash: sha256(canonical(activity)), activity,
    };
  };
  const old = makeIntent(2);
  const leased = makeIntent(2);
  const recent = makeIntent(0);
  const ids = { _id: { $in: [old._id, leased._id, recent._id] } };
  try {
    db.insertOne('activityNotificationControls', { _id: old._id, paused: true, revision: 1,
      actorId: adminUser.id, changedAt: new Date(), requestId: sha256(db.uid('pause-old')) });
    db.insertOne(collection, old);
    db.insertOne('activityNotificationLeases', {
      _id: leased._id, owner: 'recovery-test-worker', expiresAt: new Date(Date.now() + 60000),
    });
    db.insertOne(collection, leased);
    db.insertOne(collection, recent);
    await loginWithToken(page, user.id, user.token);
    expect(await page.evaluate(async () => {
      try { await Meteor.callAsync('cancelActivityNotificationsOlderThan', { days: 1 }); }
      catch (error) { return error.error; }
    })).toBe('not-authorized');
    await loginWithToken(page, adminUser.id, adminUser.token);
    await navigateInApp(page, '/admin/problems/recovery');
    page.once('dialog', dialog => dialog.accept('1'));
    await page.getByRole('button', { name: /Cancel older/ }).click();
    await expect.poll(() => db.findOne(collection, { _id: old._id })?.state).toBe('cancelled');
    expect(db.findOne(collection, { _id: old._id }).activity).toBeUndefined();
    await expect(page.getByText('Cancelled 1, delivered 0, 1 older still pending.')).toBeVisible();
    expect(db.findOne(collection, { _id: leased._id }).state).toBe('pending');
    expect(db.findOne(collection, { _id: recent._id }).state).toBe('pending');
  } finally {
    db.deleteMany(collection, ids);
    db.deleteMany('activityNotificationControls', ids);
    db.deleteMany('activityNotificationLeases', ids);
    db.deleteMany('activityNotificationPlans', { activityId: { $in: [old.activity._id, leased.activity._id, recent.activity._id] } });
  }
});

test('email Recovery can resume a paused recipient with an empty queue after a busy delivery', async ({ page, adminUser, user }) => {
  const selector = { _id: user.id };
  try {
    db.insertOne('notificationEmailControls', { ...selector, paused: true, lastAction: 'pause' });
    await loginWithToken(page, adminUser.id, adminUser.token);
    await navigateInApp(page, '/admin/problems/recovery');
    const panel = page.locator('#email-recovery, .email-recovery-reports');
    const search = panel.getByRole('searchbox');
    await search.fill(user.id);
    await search.press('Enter');
    await expect(panel.locator('tbody tr')).toHaveCount(1);
    const report = await page.evaluate(userId => Meteor.callAsync('emailRecoveryReport', {
      search: userId, page: 1,
    }), user.id);
    expect(report.rows).toEqual([
      expect.objectContaining({ userId: user.id, lastAction: 'pause', changedAt: null, changedBy: null }),
    ]);
    if (process.env.WEKAN_PLAYWRIGHT_TARGET === 'welite-html5') {
      await expect(panel.getByRole('cell', { name: 'Pause delivery', exact: true })).toBeVisible();
    }
    await expect(panel.getByRole('button', { name: 'Cancel queued messages' })).toHaveCount(0);
    const resume = panel.getByRole('button', { name: 'Resume delivery' });
    db.insertOne('notificationEmailLeases', { ...selector, owner: 'test-worker', expiresAt: new Date(Date.now() + 60000) });
    await resume.click();
    await expect(panel.getByRole('alert')).toContainText('in progress');
    expect(db.findOne('notificationEmailControls', selector)?.paused).toBe(true);
    db.deleteMany('notificationEmailLeases', selector);
    await resume.click();
    await expect.poll(() => db.findOne('notificationEmailControls', selector)?.paused).toBe(false);
    await expect(panel.locator('.table-page-empty')).toBeVisible();
    expect(db.findOne('notificationEmailJobs', { userId: user.id })).toBeFalsy();
  } finally {
    db.deleteMany('notificationEmailLeases', selector);
    db.deleteMany('notificationEmailControls', selector);
    db.deleteMany('notificationEmailCommands', { userId: user.id });
  }
});
