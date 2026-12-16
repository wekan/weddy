'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { smtpSink } = require('../tests/playwright/helpers/smtpSink');

test('Rules deliver expanded mail to an explicit address', { tag: '@shared-smtp' }, async ({ request, user, board }) => {
  const queueOnly = Boolean(process.env.WELITE_TEST_RESULTS) && !process.env.WEDDY_RECEIPT_URL;
  const sink = queueOnly ? null : await smtpSink(Number(process.env.WEKAN_TEST_SMTP_PORT));
  const boardId = board.boardId;
  const triggerId = db.uid('mailTrigger');
  const actionId = db.uid('mailAction');
  const ruleId = db.uid('mailRule');
  const recipient = 'rule-recipient@example.invalid';
  db.insertOne('triggers', { _id: triggerId, boardId, activityType: 'createCard', cardTitle: '*' });
  db.insertOne('actions', {
    _id: actionId, boardId, actionType: 'sendEmail', emailTo: recipient + ', ' + recipient,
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
      await expect.poll(() => db.find('ruleEmailJobs', { to: recipient })).toMatchObject([
        { state: 'pending', subject: 'New card Rule email example', text: expect.stringContaining('Card: Rule email example') },
      ]);
      return;
    }
    await expect.poll(() => sink.messages.filter(message => message.recipients.includes(recipient))).toHaveLength(1);
    const message = sink.messages.find(mail => mail.recipients.includes(recipient));
    expect(message.recipients).toEqual([recipient]);
    expect(message.data).toContain('New card Rule email example');
    expect(message.data).toContain('Card: Rule email example');
  } finally {
    db.deleteMany('rules', { _id: ruleId });
    db.deleteMany('actions', { _id: actionId });
    db.deleteMany('triggers', { _id: triggerId });
    if (queueOnly) db.deleteMany('ruleEmailJobs', { to: recipient });
    if (sink) await sink.close();
  }
});
