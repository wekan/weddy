'use strict';
// Admin Panel -> Problems -> Recovery, for a notification that automatic
// recovery is delivering at that moment ("Delivery reservation active", its
// lease held): its buttons are disabled, and they come back when the lease
// is released WITHOUT reloading the page, as WeKan's reactive report does.
// Before, the report was asked once, so a row loaded while recovery held
// the lease kept Retry disabled - WeKan's manual-retry spec failed whenever
// the recovery pass happened to hold it as the page loaded the report.
const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithToken, navigateInApp } = require('../tests/playwright/helpers/auth');
const { smtpSink } = require('../tests/playwright/helpers/smtpSink');
const db = require('../tests/playwright/helpers/db');
const { canonical, sha256 } = require('../models/lib/changeHistoryIntegrity');
const { planId } = require('../server/lib/activityNotificationPlan');

// A pending notification with its plan, for a disabled recipient, so automatic
// recovery does not deliver it during the test (as WeKan's spec seeds it).
function seed(id, recipientId, fields = {}, recipients, dispatchUserId = null, removedCardRecipients, mismatchedField) {
  const activity = { _id: id, activityType: 'createCard', createdAt: new Date(), modifiedAt: new Date(), ...fields };
  const activityHash = sha256(canonical(activity));
  const intentId = sha256(canonical(['activity-notification-intent',
    mismatchedField === 'intentId' ? id + '-other' : id]));
  if (mismatchedField !== 'missingActivity') db.insertOne('activities',
    mismatchedField === 'changedActivity' ? { ...activity, activityType: 'archivedCard' } : activity);
  const plan = { version: 1, activityId: id, activityHash, dispatchUserId,
    recipients: recipients ?? (recipientId ? [{ userId: recipientId, tray: false, email: { userId: recipientId, eventId: id, boardId: null, cardId: null,
      language: 'en', subject: 'S', html: 'H' } }] : []) };
  if (mismatchedField === 'version') plan.version = 2;
  if (mismatchedField === 'recipients') plan.recipients = [...recipients, ...recipients];
  if (mismatchedField === 'activityHash') plan.activityHash = sha256('different activity');
  if (mismatchedField === 'dispatchUserId') plan.dispatchUserId = recipients[0].userId;
  if (['eventId', 'boardId', 'cardId'].includes(mismatchedField)) {
    plan.recipients[0].email[mismatchedField] = 'unrelated-item';
  }
  if (recipients !== null) db.insertOne('activityNotificationPlans', { _id: planId(id), checksum: sha256(canonical(plan)), plan });
  db.insertOne('activityNotificationIntents', {
    _id: intentId, activityHash, state: 'pending', activity, dispatchUserId,
    version: mismatchedField === 'intentVersion' ? 2 : 1,
    ...(mismatchedField !== 'intentWriter' && { writerId: 'test-writer' }),
    ...(removedCardRecipients && { removedCardRecipients }),
  });
  return intentId;
}

function cleanup(id, intentId) {
  db.deleteMany('activityNotificationIntents', { _id: intentId });
  db.deleteMany('activityNotificationLeases', { _id: intentId });
  db.deleteMany('activityNotificationControls', { _id: intentId });
  db.deleteMany('activityNotificationPlans', { _id: planId(id) });
  db.deleteMany('activities', { _id: id });
}

async function retryOrWaitForCompletion(page, adminUser, intentId) {
  await loginWithToken(page, adminUser.id, adminUser.token);
  await navigateInApp(page, '/admin/problems/recovery');
  await page.evaluate(id => Meteor.callAsync('retryActivityNotification', { intentId: id }), intentId)
    .catch(error => {
      if (!String(error).includes('activity-recovery-busy')) throw error;
    });
  await expect.poll(() => db.findOne('activityNotificationIntents', { _id: intentId })?.state).toBe('completed');
}

async function openReport(page, adminUser, id) {
  await loginWithToken(page, adminUser.id, adminUser.token);
  await navigateInApp(page, '/admin/problems/recovery');
  const panel = page.locator('.activity-notification-recovery-reports, #activity-notification-recovery');
  await panel.locator('.js-table-page-search').fill(id);
  await panel.locator('.js-table-page-search').press('Enter');
  await expect(panel.locator('tbody tr')).toHaveCount(1);
  return panel;
}

test('a row being delivered turns back by itself when the delivery lease is released', async ({ page, adminUser, user2 }) => {
  const id = db.uid('processing-activity');
  db.updateOne('users', { _id: user2.id }, { $set: { loginDisabled: true } });
  const intentId = seed(id, user2.id);
  // Keep the reservation active until the browser has rendered it.
  try {
    db.insertOne('activityNotificationLeases', {
      _id: intentId, owner: 'another-worker', expiresAt: new Date(Date.now() + 60_000),
    });
    const panel = await openReport(page, adminUser, id);
    await expect(panel).toContainText('Delivery reservation active');
    await expect(panel.getByRole('button', { name: 'Pause delivery' }).filter({ visible: true }).and(panel.locator(':enabled'))).toHaveCount(0);
    db.deleteMany('activityNotificationLeases', { _id: intentId, owner: 'another-worker' });
    // The report asks again while the row is processing.
    await expect(panel.getByRole('button', { name: 'Pause delivery' })).toBeEnabled({ timeout: 15_000 });
    await expect(panel).not.toContainText('Delivery reservation active');
  } finally {
    cleanup(id, intentId);
    db.updateOne('users', { _id: user2.id }, { $unset: { loginDisabled: 1 } });
  }
});

test('negative: a report with nothing being delivered is asked for once', async ({ page, adminUser, user2 }) => {
  const id = db.uid('idle-activity');
  db.updateOne('users', { _id: user2.id }, { $set: { loginDisabled: true } });
  const intentId = seed(id, user2.id);
  let asked = 0;
  page.on('request', req => { if (req.url().includes('/_methods/activityNotificationRecoveryReport') || new URL(req.url()).pathname === '/admin/problems/recovery') asked++; });
  try {
    const panel = await openReport(page, adminUser, id);
    await expect(panel.getByRole('button', { name: 'Pause delivery' })).toBeEnabled();
    const after = asked;
    await page.waitForTimeout(3000);
    expect(asked).toBe(after);
  } finally {
    cleanup(id, intentId);
    db.updateOne('users', { _id: user2.id }, { $unset: { loginDisabled: 1 } });
  }
});

test('recovery completes an empty saved activity plan', async ({ page, adminUser }) => {
  const id = db.uid('empty-activity');
  const intentId = seed(id);
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    expect(db.findOne('activityNotificationIntents', { _id: intentId })).toMatchObject({ state: 'completed' });
    expect(db.findOne('activityNotificationPlans', { _id: planId(id) })).toMatchObject({ compactReceiptVersion: 1 });
  } finally {
    cleanup(id, intentId);
  }
});

test('bulk activity retry completes eligible plans and skips paused plans', async ({ page, adminUser }) => {
  const id = db.uid('bulk-activity');
  const pausedId = id + '-paused';
  const pausedIntentId = sha256(canonical(['activity-notification-intent', pausedId]));
  let intentId;
  const invalidIds = Array.from({ length: 100 }, (_, index) => '!' + index);
  try {
    for (const _id of invalidIds) db.insertOne('activityNotificationIntents', { _id, state: 'pending' });
    db.insertOne('activityNotificationControls', { _id: pausedIntentId, revision: 1, paused: true,
      actorId: adminUser.id, changedAt: new Date(), requestId: 'BulkPauseRequest123456' });
    seed(pausedId);
    const panel = await openReport(page, adminUser, pausedId);
    intentId = seed(id);
    const response = page.waitForResponse(res => new URL(res.url()).pathname === '/_methods/retryAllActivityNotifications');
    await panel.locator('.js-welite-activity-retry-all, [data-action="retry-all-activity-notifications"]').click();
    expect(await (await response).json()).toMatchObject({ result: { skipped: 1, failed: 100, remaining: 101 } });
    if (process.env.WELITE_TEST_RESULTS) {
      await expect(panel.locator('.js-welite-activity-bulk-result')).toHaveText('Completed (1) · Pending (101)');
    } else {
      await expect(panel.locator('.js-recovery-error')).toContainText('101 older still pending');
    }
    expect(db.findOne('activityNotificationIntents', { _id: intentId })).toMatchObject({ state: 'completed' });
    expect(db.findOne('activityNotificationIntents', { _id: pausedIntentId })).toMatchObject({ state: 'pending' });
  } finally {
    db.deleteMany('activityNotificationIntents', { _id: { $in: invalidIds } });
    if (intentId) cleanup(id, intentId);
    cleanup(pausedId, pausedIntentId);
  }
});

test('recovery retries a saved tray plan without duplicating its notification', async ({ page, adminUser, user2 }) => {
  const id = db.uid('tray-activity');
  db.updateOne('users', { _id: user2.id }, { $set: { 'profile.notifications': [{ activity: id, read: null }] } });
  const recipients = [{ userId: user2.id, tray: true }, { userId: adminUser.id, tray: true }];
  const intentId = seed(id, null, {}, recipients);
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    expect(db.findOne('users', { _id: user2.id }).profile.notifications.filter(row => row.activity === id)).toHaveLength(1);
    expect(db.findOne('users', { _id: adminUser.id }).profile.notifications).toContainEqual({ activity: id, read: null });
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('completed');
  } finally {
    cleanup(id, intentId);
  }
});

test('Weddy retries a failed tray write without repeating an earlier delivery', async ({ page, adminUser, user2 }) => {
  test.skip(Boolean(process.env.WELITE_TEST_RESULTS), 'Exercises Weddy’s MongoDB write error handling');
  const id = db.uid('tray-write-failure');
  db.updateOne('users', { _id: user2.id }, { $set: { 'profile.notifications': 'invalid array' } });
  const recipients = [{ userId: adminUser.id, tray: true }, { userId: user2.id, tray: true }];
  const intentId = seed(id, null, {}, recipients);
  const selector = { _id: planId(id) };
  const { plan } = db.findOne('activityNotificationPlans', selector);
  const deliveries = userId => (db.findOne('users', { _id: userId }).profile?.notifications ?? [])
    .filter(row => row.activity === id);
  try {
    const panel = await openReport(page, adminUser, id);
    const retry = panel.locator('.js-retry-activity-notification');
    const response = page.waitForResponse(res => new URL(res.url()).pathname === '/_methods/retryActivityNotification');
    await retry.click();
    expect(await (await response).text()).toContain('activity-recovery-failed');
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('pending');
    expect(db.findOne('activityNotificationPlans', selector).plan).toEqual(plan);
    expect(deliveries(adminUser.id)).toEqual([{ activity: id, read: null }]);
    db.updateOne('users', { _id: user2.id }, { $set: { 'profile.notifications': [] } });
    await retry.click();
    await expect.poll(() => db.findOne('activityNotificationIntents', { _id: intentId })?.state).toBe('completed');
    for (const userId of [adminUser.id, user2.id]) {
      expect(deliveries(userId)).toEqual([{ activity: id, read: null }]);
    }
  } finally {
    cleanup(id, intentId);
  }
});

for (const preference of ['tray opt-out', 'card creation mute']) test('recovery checks a saved tray plan for ' + preference, async ({ page, adminUser, user2 }) => {
  const id = db.uid('tray-opt-out');
  const recipients = [{ userId: adminUser.id, tray: true }, { userId: user2.id, tray: true }];
  const field = preference === 'tray opt-out' ? 'profile.notifyOverrideTray' : 'profile.notifyMutedActivities';
  const value = preference === 'tray opt-out' ? false : ['created'];
  db.updateOne('users', { _id: user2.id }, { $set: { [field]: value } });
  const intentId = seed(id, null, {}, recipients);
  const { plan } = db.findOne('activityNotificationPlans', { _id: planId(id) });
  const notifications = userId => db.findOne('users', { _id: userId }).profile?.notifications ?? [];
  try {
    const panel = await openReport(page, adminUser, id);
    const retry = panel.locator('.js-welite-activity-retry, .js-retry-activity-notification');
    const response = page.waitForResponse(res => new URL(res.url()).pathname === '/_methods/retryActivityNotification');
    await retry.click();
    expect(await (await response).text()).toContain('activity-recovery-denied');
    expect(notifications(adminUser.id)).not.toContainEqual({ activity: id, read: null });
    expect(notifications(user2.id)).not.toContainEqual({ activity: id, read: null });
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('pending');
    expect(db.findOne('activityNotificationPlans', { _id: planId(id) }).plan).toEqual(plan);

    db.updateOne('users', { _id: user2.id }, { $unset: { [field]: 1 } });
    await retry.click();
    await expect(panel.locator('tbody tr')).toHaveCount(0);
    for (const userId of [adminUser.id, user2.id]) {
      expect(notifications(userId).filter(row => row.activity === id)).toEqual([{ activity: id, read: null }]);
    }
  } finally {
    cleanup(id, intentId);
  }
});

for (const source of ['missing', 'changed', 'misbound']) test('recovery rejects a ' + source + ' source activity', async ({ page, adminUser, user2 }) => {
  const id = db.uid('missing-source-activity');
  const intentId = seed(id, null, {}, [{ userId: user2.id, tray: true }], null, undefined, source === 'misbound' ? 'intentId' : source + 'Activity');
  try {
    await loginWithToken(page, adminUser.id, adminUser.token);
    await navigateInApp(page, '/admin/problems/recovery');
    const error = await page.evaluate(id => Meteor.callAsync('retryActivityNotification', { intentId: id })
      .then(() => null, result => result.error || result.message), intentId);
    expect(error).toContain('activity-recovery-source-unavailable');
    const activity = db.findOne('activities', { _id: id });
    if (source === 'missing') expect(activity).toBeFalsy();
    else expect(activity.activityType).toBe(source === 'changed' ? 'archivedCard' : 'createCard');
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('pending');
    expect(db.findOne('users', { _id: user2.id }).profile?.notifications ?? []).not.toContainEqual({ activity: id, read: null });
    expect(db.findOne('activityNotificationPlans', { _id: planId(id) }).plan.activityId).toBe(id);
  } finally {
    cleanup(id, intentId);
  }
});

for (const field of ['intentVersion', 'intentWriter']) test('recovery rejects invalid intent metadata: ' + field, async ({ page, adminUser, user2 }) => {
  const id = db.uid('invalid-intent-meta');
  const intentId = seed(id, null, {}, [{ userId: user2.id, tray: true }], null, undefined, field);
  try {
    await loginWithToken(page, adminUser.id, adminUser.token);
    await navigateInApp(page, '/admin/problems/recovery');
    const error = await page.evaluate(id => Meteor.callAsync('retryActivityNotification', { intentId: id })
      .then(() => null, result => result.error || result.message), intentId);
    expect(error).toContain('activity-recovery-failed');
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('pending');
    expect(db.findOne('users', { _id: user2.id }).profile?.notifications ?? []).not.toContainEqual({ activity: id, read: null });
    db.updateOne('activityNotificationIntents', { _id: intentId }, { $set: { version: 1, writerId: 'test-writer' } });
    await retryOrWaitForCompletion(page, adminUser, intentId);
    expect(db.findOne('users', { _id: user2.id }).profile.notifications.filter(row => row.activity === id))
      .toEqual([{ activity: id, read: null }]);
  } finally {
    cleanup(id, intentId);
  }
});

for (const field of ['activityHash', 'dispatchUserId', 'version', 'recipients']) test('recovery rejects a saved plan with mismatched ' + field, async ({ page, adminUser, user2 }) => {
  const id = db.uid('mismatched-plan');
  const intentId = seed(id, null, {}, [{ userId: user2.id, tray: true }], null, undefined, field);
  const selector = { _id: planId(id) };
  const { plan } = db.findOne('activityNotificationPlans', selector);
  const { activityHash, dispatchUserId } = db.findOne('activityNotificationIntents', { _id: intentId });
  const original = { ...plan, version: 1, activityHash, dispatchUserId, recipients: [{ userId: user2.id, tray: true }] };
  try {
    await loginWithToken(page, adminUser.id, adminUser.token);
    await navigateInApp(page, '/admin/problems/recovery');
    const error = await page.evaluate(id => Meteor.callAsync('retryActivityNotification', { intentId: id })
      .then(() => null, result => result.error || result.message), intentId);
    expect(error).toContain('activity-recovery-failed');
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('pending');
    expect(db.findOne('users', { _id: user2.id }).profile?.notifications ?? []).not.toContainEqual({ activity: id, read: null });
    db.updateOne('activityNotificationPlans', selector, { $set: { plan: original, checksum: sha256(canonical(original)) } });
    await retryOrWaitForCompletion(page, adminUser, intentId);
    expect(db.findOne('users', { _id: user2.id }).profile.notifications.filter(row => row.activity === id))
      .toEqual([{ activity: id, read: null }]);
  } finally {
    cleanup(id, intentId);
  }
});

for (const field of ['eventId', 'boardId', 'cardId']) test('recovery rejects saved email scope mismatch for ' + field, async ({ page, adminUser, user2 }) => {
  const id = db.uid('wrong-email-scope');
  const email = {
    userId: user2.id, eventId: id, boardId: null, cardId: null,
    language: 'en', subject: 'S', html: 'H', deliverAt: Date.now() + 600000,
  };
  const recipients = [{ userId: user2.id, tray: false, email }];
  const intentId = seed(id, null, {}, [{ ...recipients[0], email: { ...email } }], null, undefined, field);
  const selector = { _id: planId(id) };
  try {
    await loginWithToken(page, adminUser.id, adminUser.token);
    await navigateInApp(page, '/admin/problems/recovery');
    const error = await page.evaluate(id => Meteor.callAsync('retryActivityNotification', { intentId: id })
      .then(() => null, result => result.error || result.message), intentId);
    expect(error).toContain('activity-recovery-failed');
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('pending');
    expect(db.find('notificationEmailJobs', { userId: user2.id })).toHaveLength(0);
    const plan = { ...db.findOne('activityNotificationPlans', selector).plan, recipients };
    db.updateOne('activityNotificationPlans', selector, { $set: { plan, checksum: sha256(canonical(plan)) } });
    await retryOrWaitForCompletion(page, adminUser, intentId);
    const jobs = db.find('notificationEmailJobs', { userId: user2.id });
    expect(jobs).toHaveLength(1);
    expect(jobs[0].eventId).toBe(id);
  } finally {
    db.deleteMany('notificationEmailJobs', { userId: user2.id });
    cleanup(id, intentId);
  }
});

test('recovery waits for a saved email recipient to opt back in', async ({ page, adminUser, user2 }) => {
  const id = db.uid('saved-email-opt-out');
  db.updateOne('users', { _id: user2.id }, { $set: { 'profile.notifyOverrideEmail': false } });
  const intentId = seed(id, null, {}, [{ userId: user2.id, tray: false, email: {
    userId: user2.id, eventId: id, boardId: null, cardId: null,
    language: 'en', subject: 'S', html: 'H', deliverAt: Date.now() + 600000,
  } }]);
  try {
    const panel = await openReport(page, adminUser, id);
    const retry = panel.locator('.js-welite-activity-retry, .js-retry-activity-notification');
    const response = page.waitForResponse(res => new URL(res.url()).pathname === '/_methods/retryActivityNotification');
    await retry.click();
    expect(await (await response).text()).toContain('activity-recovery-denied');
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('pending');
    expect(db.find('notificationEmailJobs', { eventId: id })).toHaveLength(0);
    db.updateOne('users', { _id: user2.id }, { $set: { 'profile.notifyOverrideEmail': true } });
    await retryOrWaitForCompletion(page, adminUser, intentId);
    expect(db.find('notificationEmailJobs', { eventId: id })).toHaveLength(1);
  } finally {
    db.deleteMany('notificationEmailJobs', { eventId: id });
    cleanup(id, intentId);
  }
});

for (const existing of ['missing', 'pending', 'sent']) test('recovery preserves the email outbox when job is ' + existing, async ({ page, adminUser, user2 }) => {
  const id = db.uid('email-activity');
  const deliverAt = Date.now() + 600000;
  const jobId = sha256(JSON.stringify([user2.id, id]));
  const nextAttemptAt = existing === 'pending' ? deliverAt + 600000 : deliverAt;
  const attempts = existing === 'pending' ? 2 : 0;
  if (existing === 'pending') db.insertOne('notificationEmailJobs', {
    _id: jobId, userId: user2.id, eventId: id, boardId: null, cardId: null,
    state: 'pending', attempts, cycleAttempts: attempts, language: 'en', subject: 'Existing subject', html: 'Existing body',
    createdAt: new Date(), nextAttemptAt: new Date(nextAttemptAt),
  });
  if (existing === 'sent') db.insertOne('notificationEmailJobs', {
    _id: jobId, userId: user2.id, eventId: id, state: 'sent', attempts: 1, finishedAt: new Date(),
  });
  const intentId = seed(id, null, {}, [{ userId: user2.id, tray: false, email: {
    userId: user2.id, eventId: id, boardId: null, cardId: null,
    language: 'en', subject: 'S', html: 'H', deliverAt,
  } }]);
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    const jobs = db.find('notificationEmailJobs', { eventId: id });
    expect(jobs).toHaveLength(1);
    if (existing === 'sent') {
      expect(jobs[0]).toMatchObject({ _id: jobId, state: 'sent', attempts: 1 });
      expect(jobs[0].html).toBeUndefined();
      expect(jobs[0].nextAttemptAt).toBeUndefined();
    } else {
      expect(jobs[0]).toMatchObject({
        _id: jobId, userId: user2.id,
        state: 'pending', attempts, subject: attempts ? 'Existing subject' : 'S', html: attempts ? 'Existing body' : 'H',
      });
      expect(Date.parse(jobs[0].nextAttemptAt)).toBe(nextAttemptAt);
    }
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('completed');
  } finally {
    db.deleteMany('notificationEmailJobs', { eventId: id });
    cleanup(id, intentId);
  }
});

test('recovered activity email reaches local SMTP', { tag: '@shared-smtp' }, async ({ page, adminUser, user2 }) => {
  test.skip(Boolean(process.env.WELITE_TEST_RESULTS) && !process.env.WEDDY_RECEIPT_URL, 'Requires the shared worker and local SMTP capture');
  const sink = await smtpSink(Number(process.env.WEKAN_TEST_SMTP_PORT));
  const id = db.uid('recovered-smtp');
  const intentId = seed(id, null, {}, [{ userId: user2.id, tray: false, email: {
    userId: user2.id, eventId: id, boardId: null, cardId: null,
    language: 'en', subject: 'S', html: 'H', deliverAt: Date.now(),
  } }]);
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    const jobId = sha256(JSON.stringify([user2.id, id]));
    await expect.poll(() => db.findOne('notificationEmailJobs', { _id: jobId })?.state, { timeout: 15000 }).toBe('sent');
    expect(sink.messages.filter(mail => mail.recipients.includes(user2.email))).toHaveLength(1);
    expect(db.findOne('notificationEmailJobs', { _id: jobId }).html).toBeUndefined();
  } finally {
    db.deleteMany('notificationEmailJobs', { eventId: id });
    cleanup(id, intentId);
    await sink.close();
  }
});

test('recovery retries an activity without a board or saved plan', async ({ page, adminUser }) => {
  const id = db.uid('unplanned-activity');
  const intentId = seed(id, null, {}, null);
  const { activityHash } = db.findOne('activityNotificationIntents', { _id: intentId });
  const checksum = sha256(canonical({ version: 1, activityId: id, activityHash, dispatchUserId: null, recipients: [] }));
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('completed');
    expect(db.findOne('activityNotificationPlans', { _id: planId(id) })).toMatchObject({
      checksum, compactReceiptVersion: 1,
    });
  } finally {
    cleanup(id, intentId);
  }
});

test('recovery rebuilds plans for watchers within their assigned-card scope', async ({ page, adminUser, user, user2, board }) => {
  const id = db.uid('unplanned-board-activity');
  db.updateOne('boards', { _id: board.boardId }, { $set: { watchers: [{ userId: user.id, level: 'watching' }] } });
  db.updateOne('boards', { _id: board.boardId }, { $push: {
    members: { userId: user2.id, isActive: true },
    watchers: { userId: user2.id, level: 'watching' },
  } });
  db.updateOne('users', { _id: user2.id }, { $set: { 'profile.notifyOverrideTray': false } });
  const intentId = seed(id, null, { boardId: board.boardId }, null);
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    expect(db.findOne('users', { _id: user.id }).profile.notifications).toContainEqual({ activity: id, read: null });
    expect(db.findOne('users', { _id: user2.id }).profile?.notifications ?? []).not.toContainEqual({ activity: id, read: null });
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('completed');
    db.updateOne('boards', { _id: board.boardId, 'members.userId': user2.id }, {
      $set: { 'members.$.isReadAssignedOnly': true },
    });
    db.updateOne('users', { _id: user2.id }, { $set: { 'profile.notifyOverrideTray': true } });
    const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
    db.updateOne('cards', { _id: card._id }, { $addToSet: { assignees: user2.id } });
    const otherCard = db.findOne('cards', { boardId: board.boardId, listId: board.listIds[1] });
    for (const { cardId, expectedDeliveries, deletionChange } of [
      { expectedDeliveries: 0 },
      { cardId: otherCard._id, expectedDeliveries: 0 },
      { cardId: card._id, expectedDeliveries: 1 },
      { cardId: card._id, expectedDeliveries: 0, deletionChange: { $set: { deletedAt: new Date() } } },
      { cardId: card._id, expectedDeliveries: 1, deletionChange: { $unset: { deletedAt: 1 } } },
    ]) {
      if (deletionChange) db.updateOne('cards', { _id: cardId }, deletionChange);
      const scopedId = db.uid('assigned-only-activity');
      const scopedIntent = seed(scopedId, null, { boardId: board.boardId, ...(cardId ? { cardId } : {}) }, null);
      try {
        await retryOrWaitForCompletion(page, adminUser, scopedIntent);
        expect(db.findOne('users', { _id: user.id }).profile.notifications).toContainEqual({ activity: scopedId, read: null });
        const scopedNotifications = db.findOne('users', { _id: user2.id }).profile?.notifications ?? [];
        expect(scopedNotifications.filter(row => row.activity === scopedId)).toHaveLength(expectedDeliveries);
      } finally {
        cleanup(scopedId, scopedIntent);
      }
    }
  } finally {
    cleanup(id, intentId);
  }
});

test('recovery notifies a watcher of the previous list', async ({ page, adminUser, user, board }) => {
  const id = db.uid('unplanned-list-move');
  const [oldListId, listId] = board.listIds;
  db.updateOne('lists', { _id: oldListId }, { $set: { watchers: [user.id] } });
  const intentId = seed(id, null, { boardId: board.boardId, listId, oldListId, activityType: 'moveCard' }, null);
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    expect(db.findOne('users', { _id: user.id }).profile.notifications).toContainEqual({ activity: id, read: null });
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('completed');
  } finally {
    cleanup(id, intentId);
  }
});

test('recovery retries an unplanned removed card activity using saved watchers', async ({ page, adminUser, user, board }) => {
  const id = db.uid('removed-card-activity');
  const cardId = db.uid('removed-card');
  const intentId = seed(id, null, { boardId: board.boardId, cardId, activityType: 'deleteCard' }, null, null, { watchers: [user.id] });
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    const notifications = db.findOne('users', { _id: user.id }).profile.notifications ?? [];
    expect(notifications.some(entry => entry.activity === id)).toBe(true);
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('completed');
  } finally {
    cleanup(id, intentId);
  }
});

for (const scope of ['matching', 'different-card', 'different-board']) test(`recovery retries an unplanned removed card activity with a ${scope} card-member mention`, async ({ page, adminUser, user, user2, board }) => {
  const id = db.uid('removed-card-activity');
  const cardId = db.uid('removed-card');
  const commentId = db.uid('removed-card-comment');
  db.insertOne('card_comments', {
    _id: commentId,
    boardId: scope === 'different-board' ? db.uid('other-board') : board.boardId,
    cardId: scope === 'different-card' ? db.uid('other-card') : cardId,
    userId: adminUser.id,
    text: '@card_members',
  });
  db.updateOne('boards', { _id: board.boardId }, { $push: { members: { userId: user2.id, isActive: true } }, $set: { watchers: [{ userId: user.id, level: 'tracking' }, { userId: user2.id, level: 'watching' }] } });
  const intentId = seed(id, null, { boardId: board.boardId, cardId, commentId, activityType: 'deleteCard' }, null, null, { members: [user.id] });
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    const notifications = db.findOne('users', { _id: user.id }).profile.notifications ?? [];
    expect(notifications.some(entry => entry.activity === id)).toBe(true);
    const boardNotifications = db.findOne('users', { _id: user2.id }).profile.notifications ?? [];
    expect(boardNotifications.some(entry => entry.activity === id)).toBe(scope !== 'matching');
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('completed');
  } finally {
    db.deleteMany('card_comments', { _id: commentId });
    cleanup(id, intentId);
  }
});

for (const schedule of ['interval', 'daily', 'daily with quiet hours', 'daily with overnight quiet hours', 'daily in a timezone', 'daily in a timezone with quiet hours', 'daily with board timezone fallback']) test(`recovery retries an unplanned board activity with email enabled and ${schedule} scheduling`, async ({ page, adminUser, user, board }) => {
  const overnight = schedule === 'daily with overnight quiet hours';
  const boardFallback = schedule === 'daily with board timezone fallback';
  const zoned = schedule.includes('in a timezone') || boardFallback;
  const id = db.uid('unplanned-email');
  const settings = db.findOne('settings', {});
  db.updateOne('settings', { _id: settings._id }, { $set: { 'mailServer.host': 'localhost' } });
  db.updateOne('users', { _id: user.id }, { $set: {
    'profile.notifyOverrideEmail': true, 'profile.notifyOverrideTray': false,
    'profile.notificationDelivery.email.grouping': 'card',
    'profile.notificationDelivery.email.schedule': schedule.startsWith('daily') ? 'daily' : schedule,
    'profile.notificationDelivery.email.timezone': boardFallback ? 'Invalid/Timezone' : zoned ? 'Asia/Kolkata' : 'UTC',
    'profile.notificationDelivery.email.dailyTime': overnight ? '23:30' : '13:37',
    'profile.notificationDelivery.email.intervalMinutes': 60,
  } });
  if (schedule.includes('quiet hours')) db.updateOne('users', { _id: user.id }, { $set: {
    'profile.notificationDelivery.email.quietStart': overnight ? '22:00' : '12:00',
    'profile.notificationDelivery.email.quietEnd': overnight ? '06:00' : '14:00',
  } });
  db.updateOne('boards', { _id: board.boardId }, { $set: { watchers: [{ userId: user.id, level: 'watching' }] } });
  if (boardFallback) db.updateOne('boards', { _id: board.boardId }, { $set: {
    'notificationDelivery.email.timezone': 'Asia/Kolkata',
  } });
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  db.updateOne('cards', { _id: card._id }, { $set: { title: 'Alpha <Review>' } });
  const intentId = seed(id, null, { boardId: board.boardId, cardId: card._id, listId: card.listId }, null);
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    const jobs = db.find('notificationEmailJobs', { eventId: id });
    expect(jobs).toEqual([
      expect.objectContaining({ userId: user.id, boardId: board.boardId, state: 'pending', subject: 'Activity Notification',
        groupKey: 'card:' + card._id, text: expect.stringContaining('Alpha <Review>'), html: expect.stringContaining('Alpha &lt;Review&gt;') }),
    ]);
    const start = Date.parse(jobs[0].createdAt);
    const offset = zoned ? 330 * 60000 : 0;
    const daily = Math.floor((start + offset) / 86400000) * 86400000 + (overnight ? 23 * 60 + 30 : 13 * 60 + 37) * 60000 - offset;
    const due = schedule === 'interval' ? (Math.floor(start / 3600000) + 1) * 3600000
      : daily < start ? daily + 86400000 : daily;
    const quietDelay = overnight ? 390 * 60000 : schedule.includes('quiet hours') ? 23 * 60000 : 0;
    expect(Date.parse(jobs[0].nextAttemptAt)).toBe(due + quietDelay);
    expect(db.findOne('users', { _id: user.id }).profile.notifications ?? []).not.toContainEqual({ activity: id, read: null });
  } finally {
    db.deleteMany('notificationEmailJobs', { eventId: id });
    if (settings.mailServer) db.updateOne('settings', { _id: settings._id }, { $set: { mailServer: settings.mailServer } });
    else db.updateOne('settings', { _id: settings._id }, { $unset: { mailServer: 1 } });
    cleanup(id, intentId);
  }
});

test('recovery ignores previous-list watchers across boards', async ({ page, adminUser, user, board }) => {
  const id = db.uid('cross-board-list-history');
  const oldListId = db.uid('foreign-list');
  db.insertOne('lists', { _id: oldListId, boardId: db.uid('foreign-board'), title: 'Foreign list', watchers: [user.id] });
  const intentId = seed(id, null, { boardId: board.boardId, listId: board.listIds[0], oldListId, activityType: 'moveCard' }, null);
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    expect(db.findOne('users', { _id: user.id }).profile?.notifications ?? []).not.toContainEqual({ activity: id, read: null });
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('completed');
  } finally {
    db.deleteMany('lists', { _id: oldListId });
    cleanup(id, intentId);
  }
});

test('recovery notifies eligible previous swimlane watchers', async ({ page, adminUser, user, user2, board }) => {
  const lane = db.findOne('swimlanes', { boardId: board.boardId });
  db.updateOne('swimlanes', { _id: lane._id }, { $set: { watchers: [user.id, user2.id] } });
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [{ userId: user.id, level: 'tracking' }, { userId: user2.id, level: 'muted' }] },
  });
  const id = db.uid('previous-swimlane');
  const intentId = seed(id, null, { boardId: board.boardId, oldSwimlaneId: lane._id, activityType: 'moveCard' }, null);
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    for (const recipient of [user, user2]) {
      const notifications = db.findOne('users', { _id: recipient.id }).profile?.notifications ?? [];
      expect(notifications.some(entry => entry.activity === id)).toBe(recipient === user);
    }
  } finally {
    cleanup(id, intentId);
  }
});

test('recovery ignores card watchers across boards', async ({ page, adminUser, user, board }) => {
  const id = db.uid('cross-board-card-history');
  const foreignBoard = db.seedBoard({ ownerId: user.id, cardTitlesPerList: [["Foreign card"]] });
  const foreign = db.findOne('cards', { boardId: foreignBoard.boardId });
  db.updateOne('cards', { _id: foreign._id }, { $set: { watchers: [user.id] } });
  const intentId = seed(id, null, { boardId: board.boardId, listId: board.listIds[0], cardId: foreign._id, activityType: 'moveCard' }, null);
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    expect(db.findOne('users', { _id: user.id }).profile?.notifications ?? []).not.toContainEqual({ activity: id, read: null });
    await expect.poll(() => db.findOne('activityNotificationIntents', { _id: intentId })?.state).toBe('completed');
  } finally {
    db.cleanup({ boardIds: [foreignBoard.boardId] });
    cleanup(id, intentId);
  }
});

for (const withMention of [false, true]) test(`recovery rebuilds an unplanned assignment ${withMention ? 'with' : 'without'} an empty card-group mention`, async ({ page, adminUser, user, user2, board }) => {
  const id = db.uid('unplanned-assignment');
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [user, user2].map(recipient => ({ userId: recipient.id, level: 'tracking' })) },
  });
  const cardId = db.uid('assignment-card');
  const commentId = db.uid('assignment-comment');
  if (withMention) {
    db.insertOne('card_comments', {
      _id: commentId, boardId: board.boardId, cardId, userId: adminUser.id, text: '@card_assignees',
    });
  }
  const intentId = seed(id, null, {
    boardId: board.boardId, cardId, commentId: withMention ? commentId : '',
    activityType: 'joinAssignee', memberId: user.id, assigneeId: user2.id,
  }, null);
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    for (const recipient of [user, user2]) {
      const notifications = db.findOne('users', { _id: recipient.id }).profile?.notifications ?? [];
      expect(notifications.some(entry => entry.activity === id)).toBe(true);
    }
  } finally {
    db.deleteMany('card_comments', { _id: commentId });
    cleanup(id, intentId);
  }
});

test('recovery retains the dispatch user selected by a board mention', async ({ page, adminUser, user, user2, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const assignedCard = db.findOne('cards', { boardId: board.boardId, listId: board.listIds[1] });
  db.updateOne('cards', { _id: assignedCard._id }, { $set: { assignees: [user.id] } });
  db.updateOne('lists', { _id: card.listId }, { $set: { watchers: [user.id] } });
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [user, user2].map(member => ({ userId: member.id, level: 'watching' })) },
  });
  for (const [text, expected, otherBoardAssignment] of [
    ['ordinary comment', false],
    ['@"board_members!"', false],
    ['@"board_members"', true],
    ['@board_members', true],
    ['@' + user2.username, true],
    ['@board_assignees', true],
    ['@board_assignees', false, true],
    ['@card_assignees', false],
    ['mail@board_members', false],
    ['@""@board_members', true],
  ]) {
    const otherBoard = otherBoardAssignment && db.seedBoard({ ownerId: user.id, cardTitlesPerList: [['Assigned elsewhere']] });
    if (otherBoard) {
      db.updateOne('cards', { _id: assignedCard._id }, { $set: { assignees: [] } });
      db.updateOne('cards', { boardId: otherBoard.boardId }, { $set: { assignees: [user.id] } });
    }
    const id = db.uid('dispatch-mention');
    const commentId = db.uid('dispatch-comment');
    db.insertOne('card_comments', { _id: commentId, boardId: board.boardId, cardId: card._id, userId: user.id, text });
    const intentId = seed(id, null, {
      boardId: board.boardId, listId: text === '@' + user2.username ? card.listId : '',
      cardId: card._id, commentId, userId: user.id, activityType: 'addComment',
    }, null, user.id);
    try {
      await loginWithToken(page, adminUser.id, adminUser.token);
      await navigateInApp(page, '/admin/problems/recovery');
      await page.evaluate(id => Meteor.callAsync('retryActivityNotification', { intentId: id }), intentId)
        .catch(async error => {
          if (!String(error).includes('activity-recovery-busy')) throw error;
          // Weddy's background worker may already be retrying this intent.
        });
      await expect.poll(() => db.findOne('activityNotificationIntents', { _id: intentId })?.state).toBe('completed');
      const notifications = db.findOne('users', { _id: user.id }).profile?.notifications ?? [];
      expect(notifications.some(entry => entry.activity === id), text).toBe(expected);
    } finally {
      db.deleteMany('card_comments', { _id: commentId });
      cleanup(id, intentId);
      if (otherBoard) {
        db.cleanup({ boardIds: [otherBoard.boardId] });
        db.updateOne('cards', { _id: assignedCard._id }, { $set: { assignees: [user.id] } });
      }
    }
  }
});

for (const [flag, savedPlan] of [
  ['disableNotifications', false],
  ['disableActivities', false],
  ['disableNotifications', true],
  ['disableActivities', true],
]) test(`recovery waits while ${flag} is enabled ${savedPlan ? 'with' : 'without'} a saved plan`, async ({ page, adminUser, user, board }) => {
  const settings = db.findOne('settings', {});
  const selector = { _id: settings._id };
  const id = db.uid('recovery-disabled');
  db.updateOne('boards', { _id: board.boardId }, { $set: { watchers: [{ userId: user.id, level: 'watching' }] } });
  db.updateOne('settings', selector, { $set: { [flag]: true } });
  const intentId = seed(id, null, { boardId: board.boardId });
  const planSelector = { _id: planId(id) };
  let savedChecksum;
  if (savedPlan) {
    const { plan } = db.findOne('activityNotificationPlans', planSelector);
    plan.recipients = [{ userId: user.id, tray: true, email: null }];
    savedChecksum = sha256(canonical(plan));
    db.updateOne('activityNotificationPlans', planSelector, { $set: { plan, checksum: savedChecksum } });
  } else {
    db.deleteMany('activityNotificationPlans', planSelector);
  }
  try {
    const panel = await openReport(page, adminUser, id);
    const retry = panel.locator('.js-welite-activity-retry, .js-retry-activity-notification');
    const response = page.waitForResponse(res => new URL(res.url()).pathname === '/_methods/retryActivityNotification');
    await retry.click();
    expect(await (await response).text()).toContain('activity-recovery-disabled');
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('pending');
    expect(db.findOne('activityNotificationPlans', planSelector)?.checksum).toBe(savedChecksum);
    expect(db.findOne('users', { _id: user.id }).profile?.notifications ?? []).not.toContainEqual({ activity: id, read: null });
    db.updateOne('settings', selector, { $set: { [flag]: false } });
    await retry.click();
    await expect.poll(() => db.findOne('activityNotificationIntents', { _id: intentId })?.state).toBe('completed');
    expect(db.findOne('users', { _id: user.id }).profile.notifications).toContainEqual({ activity: id, read: null });
  } finally {
    db.updateOne('settings', selector, settings[flag] === undefined
      ? { $unset: { [flag]: 1 } } : { $set: { [flag]: settings[flag] } });
    cleanup(id, intentId);
  }
});

test('recovery skips disabled watchers when rebuilding a plan', async ({ page, adminUser, user, user2, board }) => {
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [user, user2].map(member => ({ userId: member.id, level: 'watching' })) },
  });
  db.updateOne('users', { _id: user2.id }, { $set: { loginDisabled: true } });
  const id = db.uid('disabled-watchers');
  const intentId = seed(id, null, { boardId: board.boardId }, null);
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('completed');
    for (const recipient of [user, user2]) {
      const notifications = db.findOne('users', { _id: recipient.id }).profile?.notifications ?? [];
      expect(notifications.some(entry => entry.activity === id)).toBe(recipient === user);
    }
  } finally {
    cleanup(id, intentId);
  }
});

test('recovery skips watchers who muted card creation when rebuilding a plan', async ({ page, adminUser, user, user2, board }) => {
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [user, user2].map(member => ({ userId: member.id, level: 'watching' })) },
  });
  db.updateOne('users', { _id: user2.id }, { $set: { 'profile.notifyMutedActivities': ['created'] } });
  const id = db.uid('muted-activity-group');
  const intentId = seed(id, null, { boardId: board.boardId }, null);
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('completed');
    for (const recipient of [user, user2]) {
      const notifications = db.findOne('users', { _id: recipient.id }).profile?.notifications ?? [];
      expect(notifications.some(entry => entry.activity === id)).toBe(recipient === user);
    }
  } finally {
    cleanup(id, intentId);
  }
});

test('an inactive member mention suppresses board-watch delivery during recovery', async ({ page, adminUser, user, user2, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: false } },
    $set: { watchers: [user, user2].map(member => ({ userId: member.id, level: 'watching' })) },
  });
  for (const [name, expected] of [
    ['not-a-board-member', true],
    [adminUser.username, true],
    [user2.username, false],
  ]) {
    const id = db.uid('inactive-mention');
    const commentId = db.uid('inactive-comment');
    db.insertOne('card_comments', { _id: commentId, boardId: board.boardId, cardId: card._id,
      userId: adminUser.id, text: `@"${name}"` });
    const intentId = seed(id, null, { boardId: board.boardId, cardId: card._id,
      commentId, activityType: 'addComment' }, null);
    try {
      await retryOrWaitForCompletion(page, adminUser, intentId);
      for (const recipient of [user, user2, adminUser]) {
        const notifications = db.findOne('users', { _id: recipient.id }).profile?.notifications ?? [];
        expect(notifications.some(entry => entry.activity === id)).toBe(expected && recipient === user);
      }
    } finally {
      db.deleteMany('card_comments', { _id: commentId });
      cleanup(id, intentId);
    }
  }
});

test('recovery applies the big event pattern to eligible tracking members', async ({ page, adminUser, user, user2, board }) => {
  test.skip(process.env.BIGEVENTS_PATTERN !== '^moveCard$', 'Requires the moveCard event pattern');
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [{ userId: user.id, level: 'tracking' }, { userId: user2.id, level: 'muted' }] },
  });
  for (const activityType of ['moveCard', 'moveCardOther']) {
    const id = db.uid('big-event');
    const intentId = seed(id, null, { boardId: board.boardId, activityType }, null);
    try {
      await retryOrWaitForCompletion(page, adminUser, intentId);
      for (const recipient of [user, user2]) {
        const notifications = db.findOne('users', { _id: recipient.id }).profile?.notifications ?? [];
        expect(notifications.some(entry => entry.activity === id)).toBe(activityType === 'moveCard' && recipient === user);
      }
    } finally {
      cleanup(id, intentId);
    }
  }
});

test('recovery honors the exact assignment opt-out', async ({ page, adminUser, user2, board }) => {
  const id = db.uid('assignment-opt-out');
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [{ userId: user2.id, level: 'tracking' }] },
  });
  const intentId = seed(id, null, {
    boardId: board.boardId, activityType: 'joinAssignee', assigneeId: user2.id,
  }, null);
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    const notifications = db.findOne('users', { _id: user2.id }).profile?.notifications ?? [];
    const delivered = notifications.some(entry => entry.activity === id);
    expect(delivered).toBe(process.env.NOTIFY_ON_ASSIGN !== 'false');
  } finally {
    cleanup(id, intentId);
  }
});

for (const watchingCard of [false, true]) test(`recovery handles muted assignment with card watch ${watchingCard}`, async ({ page, adminUser, user2, board }) => {
  const id = db.uid('assignment-opt-out');
  db.updateOne('boards', { _id: board.boardId }, {
    $push: { members: { userId: user2.id, isActive: true } },
    $set: { watchers: [{ userId: user2.id, level: 'muted' }] },
  });
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  if (watchingCard) db.updateOne('cards', { _id: card._id }, { $set: { watchers: [user2.id] } });
  const intentId = seed(id, null, {
    boardId: board.boardId, cardId: card._id, activityType: 'joinAssignee', assigneeId: user2.id,
  }, null);
  try {
    await retryOrWaitForCompletion(page, adminUser, intentId);
    const notifications = db.findOne('users', { _id: user2.id }).profile?.notifications ?? [];
    const delivered = notifications.some(entry => entry.activity === id);
    expect(delivered).toBe(watchingCard);
  } finally {
    cleanup(id, intentId);
  }
});

for (const scope of ['list', 'card', 'previous list', 'foreign previous list', 'board tracking']) test('recovery rechecks board and ' + scope + ' watches on a saved plan', async ({ page, adminUser, user, board }) => {
  const id = db.uid('saved-watch-change');
  const [listId, localPreviousList] = board.listIds;
  const foreignBoard = scope === 'foreign previous list' ? db.seedBoard({ ownerId: user.id }) : null;
  const oldListId = foreignBoard ? foreignBoard.listIds[0] : localPreviousList;
  if (foreignBoard) db.updateOne('lists', { _id: oldListId }, { $set: { watchers: [user.id] } });
  const card = db.findOne('cards', { boardId: board.boardId, listId });
  db.updateOne('boards', { _id: board.boardId }, { $set: { watchers: [{ userId: user.id, level: 'muted' }] } });
  const intentId = seed(id, null, { boardId: board.boardId, listId, oldListId, cardId: card._id }, [{ userId: user.id, tray: true }]);
  try {
    const panel = await openReport(page, adminUser, id);
    const retry = panel.locator('.js-welite-activity-retry, .js-retry-activity-notification');
    const response = page.waitForResponse(res => new URL(res.url()).pathname === '/_methods/retryActivityNotification');
    await retry.click();
    expect(await (await response).text()).toContain('activity-recovery-denied');
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('pending');
    expect(db.findOne('users', { _id: user.id }).profile?.notifications ?? []).not.toContainEqual({ activity: id, read: null });
    if (foreignBoard) return;
    if (scope === 'board tracking') {
      db.updateOne('boards', { _id: board.boardId }, { $set: { watchers: [{ userId: user.id, level: 'tracking' }] } });
    } else {
      db.updateOne(scope === 'card' ? 'cards' : 'lists', { _id: scope === 'card' ? card._id : scope === 'list' ? listId : oldListId },
        { $set: { watchers: [user.id] } });
    }
    await retry.click();
    await expect.poll(() => db.findOne('activityNotificationIntents', { _id: intentId })?.state).toBe('completed');
    expect(db.findOne('users', { _id: user.id }).profile.notifications).toContainEqual({ activity: id, read: null });
  } finally {
    cleanup(id, intentId);
    if (foreignBoard) db.cleanup({ boardIds: [foreignBoard.boardId] });
  }
});

test('recovery retries a saved assigned-only plan after card access is restored', async ({ page, adminUser, user, board }) => {
  const id = db.uid('deleted-assigned-card');
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  db.updateOne('boards', { _id: board.boardId, 'members.userId': user.id }, {
    $set: { 'members.$.isReadAssignedOnly': true },
  });
  db.updateOne('boards', { _id: board.boardId }, { $set: { watchers: [{ userId: user.id, level: 'watching' }] } });
  db.updateOne('cards', { _id: card._id }, {
    $set: { deletedAt: new Date(), assignees: [user.id] },
  });
  const intentId = seed(id, null, { boardId: board.boardId, cardId: card._id },
    [{ userId: user.id, tray: true }]);
  const saved = db.findOne('activityNotificationPlans', { _id: planId(id) });
  try {
    const panel = await openReport(page, adminUser, id);
    const response = page.waitForResponse(res => new URL(res.url()).pathname === '/_methods/retryActivityNotification');
    const retry = panel.locator('.js-welite-activity-retry, .js-retry-activity-notification');
    await retry.click();
    expect(await (await response).text()).toContain('activity-recovery-denied');
    expect(db.findOne('activityNotificationIntents', { _id: intentId }).state).toBe('pending');
    expect(db.findOne('users', { _id: user.id }).profile?.notifications ?? []).not.toContainEqual({ activity: id, read: null });
    expect(db.findOne('activityNotificationPlans', { _id: planId(id) })).toEqual(saved);
    db.updateOne('cards', { _id: card._id }, { $unset: { deletedAt: 1 } });
    await retry.click();
    await expect.poll(() => db.findOne('activityNotificationIntents', { _id: intentId })?.state).toBe('completed');
    expect(db.findOne('users', { _id: user.id }).profile.notifications.filter(row => row.activity === id))
      .toEqual([{ activity: id, read: null }]);
  } finally {
    cleanup(id, intentId);
  }
});
