'use strict';

const { execFileSync } = require('node:child_process');
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { smtpSink } = require('../tests/playwright/helpers/smtpSink');

test('Rules deliver expanded mail to an explicit address', { tag: '@shared-smtp' }, async ({ request, user, user2, board }) => {
  const queueOnly = Boolean(process.env.WELITE_TEST_RESULTS) && !process.env.WEDDY_RECEIPT_URL;
  const sink = queueOnly ? null : await smtpSink(Number(process.env.WEKAN_TEST_SMTP_PORT));
  const boardId = board.boardId;
  const triggerId = db.uid('mailTrigger');
  const actionId = db.uid('mailAction');
  const ruleId = db.uid('mailRule');
  const recipient = 'rule-recipient@example.invalid';
  const outsider = db.seedUser();
  db.addBoardMember({ boardId, userId: user2.id, isAdmin: false });
  const expected = [recipient, user.email, user2.email].sort();
  const recipients = [recipient, recipient, '{creator}', '@' + user2.username, '@' + outsider.username];
  db.insertOne('triggers', { _id: triggerId, boardId, activityType: 'createCard', cardTitle: '*' });
  db.insertOne('actions', {
    _id: actionId, boardId, actionType: 'sendEmail', emailTo: recipients.join(', '),
    emailSubject: 'New card {card}', emailMsg: 'On {board}: {card}',
  });
  db.insertOne('rules', { _id: ruleId, boardId, triggerId, actionId, title: 'Send mail', enabled: true });
  try {
    const response = await request.post('/api/boards/' + boardId + '/lists/' + board.listIds[0] + '/cards', {
      headers: { Authorization: 'Bearer ' + user.token },
      data: { title: 'Rule email example', swimlaneId: board.swimlaneId },
    });
    expect(response.status()).toBe(200);
    if (queueOnly) {
      const jobs = () => db.find('ruleEmailJobs', { to: { $in: [...expected, outsider.email] } });
      await expect.poll(() => jobs().map(job => job.to).sort()).toEqual(expected);
      for (const job of jobs()) {
        expect(job).toMatchObject({
          state: 'pending', subject: 'New card Rule email example', text: expect.stringContaining('Card: Rule email example'),
        });
      }
      return;
    }
    if (process.env.WELITE_START_RECEIPT_WORKER) execFileSync(process.env.WELITE_START_RECEIPT_WORKER);
    const messages = () => sink.messages.filter(message => message.data.includes('Card: Rule email example'));
    await expect.poll(() => messages().flatMap(message => message.recipients).sort()).toEqual(expected);
    for (const message of messages()) expect(message.data).toContain('New card Rule email example');
  } finally {
    db.deleteMany('rules', { _id: ruleId });
    db.deleteMany('actions', { _id: actionId });
    db.deleteMany('triggers', { _id: triggerId });
    if (queueOnly) db.deleteMany('ruleEmailJobs', { to: { $in: [...expected, outsider.email] } });
    db.cleanup({ userIds: [outsider.id] });
    if (sink) await sink.close();
  }
});
