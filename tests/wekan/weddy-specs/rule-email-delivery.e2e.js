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
    emailSubject: '  New\t card\r\n {card}  ', emailMsg: 'On {board}: {card}',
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

test('Rules email can include card checklists and comments', { tag: '@shared-smtp' }, async ({ request, user, user2, board }) => {
  const queueOnly = Boolean(process.env.WELITE_TEST_RESULTS) && !process.env.WEDDY_RECEIPT_URL;
  const sink = queueOnly ? null : await smtpSink(Number(process.env.WEKAN_TEST_SMTP_PORT));
  const boardId = board.boardId;
  const card = db.findOne('cards', { boardId });
  const triggerId = db.uid('discussionTrigger');
  const actionId = db.uid('discussionAction');
  const ruleId = db.uid('discussionRule');
  const checklistId = db.uid('discussionChecklist');
  const recipient = 'rule-discussion@example.invalid';
  const noFilesRecipient = 'rule-discussion-no-files@example.invalid';
  const unavailableRecipient = 'rule-discussion-unavailable-file@example.invalid';
  const fileData = Buffer.from('Release checklist attachment').toString('base64');
  const upload = await request.post('/api/attachment/upload', {
    headers: { Authorization: 'Bearer ' + user.token },
    data: { boardId, cardId: card._id, listId: card.listId, swimlaneId: card.swimlaneId,
      fileName: 'release.txt', fileType: 'text/plain', fileData },
  });
  expect(upload.status(), await upload.text()).toBe(200);
  const { ObjectId, Binary } = require('mongodb');
  const gridId = new ObjectId();
  const gridAttachment = db.uid('gridMailAttachment');
  const gridBytes = Buffer.from('GridFS release attachment');
  db.insertOne('attachments.files', { _id: gridId, length: gridBytes.length, chunkSize: 255,
    metadata: { fileId: gridAttachment, versionName: 'original' } });
  db.insertOne('attachments.chunks', { _id: new ObjectId(), files_id: gridId, n: 0, data: new Binary(gridBytes) });
  db.insertOne('attachments', { _id: gridAttachment, name: 'grid-release.txt', type: 'text/plain', size: gridBytes.length,
    uploadedAt: new Date('2026-03-04T05:06:07.123Z'),
    meta: { boardId, cardId: card._id, userId: user.id }, versions: { original: { storage: 'gridfs', meta: { gridFsFileId: gridId.toHexString() } } } });
  const objectAttachments = process.env.WELITE_RULE_OBJECT_FIXTURE ? ['s3', 'azure', 'gcs', 'webdav'].map(provider => ({
    id: db.uid('objectMailAttachment'), provider, name: provider + '-release.txt', bytes: Buffer.from('object ' + provider),
  })) : [];
  for (const { id, provider, name, bytes } of objectAttachments) {
    db.insertOne('attachments', { _id: id, name, type: 'text/plain', size: bytes.length,
      meta: { boardId, cardId: card._id }, versions: { original: { storage: provider, path: 'release.txt' } } });
  }
  db.updateOne('cards', { _id: card._id }, { $set: { coverId: gridAttachment } });
  db.insertOne('checklists', { _id: checklistId, boardId, cardId: card._id, title: 'Release checklist', sort: 0,
    resetInterval: 'weekly', lastResetAt: new Date('2026-01-02T03:04:05.000Z'),
  });
  const visible = db.findOne('cards', { boardId, title: 'Beta Card' });
  const outsider = db.seedUser();
  const privateBoard = db.seedBoard({ ownerId: outsider.id, title: 'Private subtask source', cardTitlesPerList: [['Private converted subtask']] });
  const hidden = db.findOne('cards', { boardId: privateBoard.boardId });
  db.insertOne('checklistItems', {
    _id: db.uid('discussionItem'), boardId, cardId: card._id, checklistId, title: 'Verify release', isFinished: true, sort: 0, linkedCardId: visible._id,
  });
  db.insertOne('checklistItems', {
    _id: db.uid('hiddenDiscussionItem'), boardId, cardId: card._id, checklistId,
    title: 'Hidden link', sort: 1, linkedCardId: hidden._id,
  });
  const label = { _id: db.uid('mailLabel'), name: 'Release label', color: 'green' };
  db.updateOne('boards', { _id: boardId }, { $push: { labels: label } });
  db.updateOne('cards', { _id: card._id }, { $set: { flowUserId: 'missingFlowUser', pomodoroUserId: 'missingPomodoroUser',
    labelIds: [label._id], dueAt: new Date('2026-01-03T03:04:05.000Z') } });
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.fullname': 'Release Coordinator' } });
  db.updateOne('cards', { _id: card._id }, { $set: {
    members: [user.id], assignees: [user.id], requesters: [user.id], assigners: [user.id],
    requestedBy: 'Release operations', assignedBy: 'Quality engineering',
    cardNumber: 42, dueComplete: true, spentTime: 2.5, lastMoveReason: 'Ready for review',
    listEnteredAt: new Date('2026-01-03T03:04:05.000Z'), flowInterruptions: 2, pomodoroCount: 3,
    parentId: visible._id, parentIds: [visible._id, hidden._id],
    cardDependencies: [{ cardId: visible._id, type: 'blocks' }, hidden._id],
    targetId_gantt: [visible._id], linkType_gantt: [2],
    locations: [{ name: 'Release office', address: '7 Harbor Road', latitude: 0, longitude: 24.5 }, { name: 'Warehouse' }],
    stickers: [{ name: 'Release badge', icon: 'star', highlight: false, position: 'top-right' }],
    vote: { question: 'Approve source card?', public: true, positive: [user.id] },
    poker: { question: true, end: new Date('2099-01-01T00:00:00Z'), five: [user.id] },
  } });
  db.insertOne('cards', { _id: db.uid('mailSubtask'), boardId, listId: card.listId,
    swimlaneId: card.swimlaneId, title: 'Release signoff', parentIds: [card._id] });
  db.insertOne('card_text_notes', { _id: db.uid('mailNote'), boardId, cardId: card._id,
    title: 'Release notes', text: 'Confirm rollout window', createdAt: new Date() });
  db.insertOne('card_text_notes', { _id: db.uid('removedMailNote'), boardId, cardId: card._id,
    title: 'Removed note', text: 'Discard old rollout window', createdAt: new Date(), deletedAt: new Date() });
  db.addBoardMember({ boardId, userId: user2.id, isAdmin: false });
  const publicField = db.uid('publicField');
  const privateField = db.uid('privateField');
  db.insertOne('customFields', { _id: publicField, boardIds: [boardId], name: 'Release channel', type: 'text' });
  db.insertOne('customFields', { _id: privateField, boardIds: [boardId], name: 'Internal code', type: 'text', adminOnly: true });
  const multiField = db.uid('multiField');
  const currencyField = db.uid('currencyField');
  db.insertOne('customFields', { _id: multiField, boardIds: [boardId], name: 'Release targets', type: 'dropdownMultiSelect',
    settings: { dropdownItems: [{ _id: 'web', name: 'Web' }, { _id: 'desktop', name: 'Desktop' }] } });
  db.insertOne('customFields', { _id: currencyField, boardIds: [boardId], name: 'Budget', type: 'currency',
    settings: { currencyCode: 'EUR' } });
  const checkboxField = db.uid('checkboxField');
  const dateField = db.uid('dateField');
  db.insertOne('customFields', { _id: checkboxField, boardIds: [boardId], name: 'Release approved', type: 'checkbox' });
  db.insertOne('customFields', { _id: dateField, boardIds: [boardId], name: 'Release window', type: 'date' });
  const templateField = db.uid('templateField');
  db.insertOne('customFields', { _id: templateField, boardIds: [boardId], name: 'Release refs', type: 'stringtemplate',
    settings: { stringtemplateFormat: '%{card.title}/%{value|urlencode}', stringtemplateSeparator: ' | ' } });
  db.updateOne('cards', { _id: card._id }, { $set: { customFields: [
    { _id: publicField, value: 'Stable' }, { _id: privateField, value: 'Private field value' },
    { _id: multiField, value: ['desktop', 'web'] }, { _id: currencyField, value: 42.5 },
    { _id: checkboxField, value: false }, { _id: dateField, value: new Date('2026-01-04T03:04:05.321Z') },
    { _id: templateField, value: ['A B', '', 'C&D'] },
  ] } });
  const wrapper = db.findOne('cards', { boardId, title: 'Gamma Card' });
  db.updateOne('cards', { _id: wrapper._id }, { $set: { type: 'cardType-linkedCard', linkedId: card._id, lastMoveReason: 'Wrapper moved separately',
    recurrenceInterval: 'weekly', flowStartAt: new Date('2026-01-05T03:04:05.321Z'),
    flowInterruptions: 2, pomodoroPhase: 'work', pomodoroCount: 3, pomodoroWorkMinutes: 25,
    locationName: 'Stale wrapper location', requestedBy: 'Stale wrapper requester', cardNumber: 9898, labelIds: [label._id],
    flowUserId: user.id, pomodoroUserId: user.id,
  } });
  const sprintId = db.uid('mailSprint');
  const pastId = db.uid('mailPastSprint');
  const releaseId = db.uid('mailRelease');
  const foreignReleaseId = db.uid('foreignMailRelease');
  db.insertOne('scrumSprints', { _id: sprintId, boardId, name: 'Local delivery sprint', state: 'active' });
  db.insertOne('scrumSprints', { _id: pastId, boardId, name: 'Local past sprint', state: 'closed' });
  db.insertOne('scrumReleases', { _id: releaseId, boardId, name: 'Local delivery release' });
  db.insertOne('scrumReleases', { _id: foreignReleaseId, boardId: privateBoard.boardId, name: 'Foreign release name' });
  db.updateOne('boards', { _id: boardId }, { $set: { 'scrum.visibility': { cardSprint: true, cardRelease: true, cardPastSprints: false,
    cardIssueType: true, cardAcceptanceCriteria: false, cardBacklogRank: true } } });
  db.updateOne('cards', { _id: wrapper._id }, { $set: {
    scrum: { sprintId, pastSprintIds: [pastId], releaseId, releaseIds: [releaseId, foreignReleaseId],
      issueType: 'bug', acceptanceCriteria: 'Hidden acceptance criteria', backlogRank: 7 },
  } });
  const reactedComment = db.uid('reactedComment');
  db.insertOne('card_comments', { _id: reactedComment, boardId, cardId: card._id,
    userId: user.id, text: 'Previous discussion', createdAt: new Date() });
  db.insertOne('card_comment_reactions', { _id: db.uid('reaction'), boardId, cardId: card._id,
    cardCommentId: reactedComment, reactions: [
      { reactionCodepoint: '&#128077;', userIds: [user.id, outsider.id, user.id] },
      { reactionCodepoint: '&#1;', userIds: [user.id] },
    ] });
  db.insertOne('triggers', { _id: triggerId, boardId, activityType: 'addComment', cardTitle: '*' });
  db.insertOne('actions', {
    _id: actionId, boardId, actionType: 'sendEmail', emailTo: recipient,
    emailSubject: 'Discussion for {card}', emailMsg: 'A new comment has been added.', includeChecklistsAndComments: true, includeAttachments: true, includeCardDetails: true,
  });
  db.insertOne('rules', { _id: ruleId, boardId, triggerId, actionId, title: 'Send discussion', enabled: true });
  try {
    const response = await request.post('/api/boards/' + boardId + '/cards/' + wrapper._id + '/comments', {
      headers: { Authorization: 'Bearer ' + user2.token }, data: { comment: 'Ready to deploy' },
    });
    expect(response.status(), await response.text()).toBe(200);
    if (process.env.WELITE_START_RECEIPT_WORKER) execFileSync(process.env.WELITE_START_RECEIPT_WORKER);
    const text = () => queueOnly
      ? db.findOne('ruleEmailJobs', { to: recipient })?.text
      : sink.messages.find(message => message.recipients.includes(recipient))?.data;
    await expect.poll(text).toContain('Previous discussion');
    expect(text()).toContain('File: release.txt');
    for (const { name, bytes } of objectAttachments) {
      expect(text()).toContain('File: ' + name);
      if (queueOnly) expect(db.findOne('ruleEmailJobs', { to: recipient }).attachments).toContainEqual(
        { filename: name, contenttype: 'text/plain', base64: bytes.toString('base64') });
      else expect(text()).toContain(bytes.toString('base64'));
    }
    expect(text()).toContain('File: grid-release.txt');
    const gridManifest = text().split('File: grid-release.txt')[1].split('File: ')[0];
    expect(gridManifest).toContain('Cover: true');
    expect(text().match(/Cover: true/g)).toHaveLength(1);
    expect(gridManifest).toContain('Uploaded: 2026-03-04T05:06:07.123Z');
    expect(gridManifest).toContain('Uploaded by: Release Coordinator');
    if (queueOnly) {
      expect(db.findOne('ruleEmailJobs', { to: recipient }).attachments).toEqual(expect.arrayContaining([
        { filename: 'release.txt', contenttype: 'text/plain', base64: fileData },
        { filename: 'grid-release.txt', contenttype: 'text/plain', base64: gridBytes.toString('base64') },
      ]));
    } else {
      expect(text()).toContain('multipart/mixed');
      expect(text()).toContain(fileData);
      expect(text()).toContain(gridBytes.toString('base64'));
    }
    expect(text()).toContain('Card: Alpha Card');
    const localDetails = text().split('Linked card local details:')[1];
    expect(localDetails).toContain('Last move reason: Wrapper moved separately');
    expect(localDetails).toContain('Scrum sprint: Local delivery sprint');
    expect(localDetails).toContain('Scrum issue type: bug');
    expect(localDetails).toContain('Scrum backlog rank: 7');
    expect(localDetails).not.toContain('Hidden acceptance criteria');
    expect(localDetails.match(/Local delivery release/g)).toHaveLength(1);
    expect(localDetails).not.toContain('Local past sprint');
    expect(localDetails).not.toContain('Foreign release name');
    for (const detail of ['Recurrence: weekly', 'Flowtime started: 2026-01-05T03:04:05.321Z', 'Flowtime interruptions: 2',
      'Pomodoro phase: work', 'Pomodoro completed intervals: 3', 'Pomodoro work interval (minutes): 25',
      'Flowtime user: Release Coordinator', 'Pomodoro user: Release Coordinator']) {
      expect(localDetails).toContain(detail);
    }
    expect(localDetails).not.toContain('Last move reason: Ready for review');
    const sourceDetails = text().split('Linked card local details:')[0];
    for (const stale of ['Stale wrapper location', 'Stale wrapper requester', 'Card number: 9898', 'Labels:']) {
      expect(localDetails).not.toContain(stale);
    }
    expect(sourceDetails).toContain('Flowtime user: Unknown user');
    expect(sourceDetails).toContain('Pomodoro user: Unknown user');
    expect(sourceDetails).not.toMatch(/missingFlowUser|missingPomodoroUser/);
    expect(sourceDetails).toContain('Requested by: Release operations');
    expect(sourceDetails).toContain('Assigned by: Quality engineering');
    expect(sourceDetails).toContain('Entered list: 2026-01-03T03:04:05.000Z');
    expect(sourceDetails).toContain('Flowtime interruptions: 2');
    expect(sourceDetails).toContain('Pomodoro completed intervals: 3');
    expect(sourceDetails.match(/Parent: Beta Card/g)).toHaveLength(1);
    expect(sourceDetails).toContain('Subtask: Release signoff');
    expect(sourceDetails).toContain('Release notes: Confirm rollout window');
    expect(sourceDetails).not.toContain('Discard old rollout window');
    expect(sourceDetails).toContain('blocks / Gantt finish-to-finish: Beta Card');
    expect(sourceDetails).not.toContain('related-to: Private converted subtask');
    expect(sourceDetails).not.toContain('Parent: Private converted subtask');
    expect(sourceDetails).toContain('Location: Release office, 7 Harbor Road, 0, 24.5');
    expect(sourceDetails).toContain('Location: Warehouse');
    expect(sourceDetails).toContain('Sticker: Release badge, star, false, top-right');
    expect(sourceDetails).toContain('Vote question: Approve source card?');
    expect(sourceDetails).toContain('For voters: Release Coordinator');
    expect(sourceDetails).toContain('Poker enabled: true');
    expect(sourceDetails).not.toContain('Poker 5 votes:');
    expect(sourceDetails).not.toContain('Poker 5 voters:');
    for (const fragment of ['Checklists:', 'Release checklist', 'Reset interval: weekly', 'Last reset: 2026-01-02T03:04:05.000Z', '[x] Verify release', 'Converted subtask: Beta Card', 'Comments:', 'Author:']) {
      expect(text()).toContain(fragment);
    }
    expect(text()).toContain('Labels: Release label');
    for (const role of ['Members', 'Assignees', 'Requesters', 'Assigners']) {
      expect(text()).toContain(role + ': Release Coordinator');
    }
    expect(text()).toContain('Due: 2026-01-03T03:04:05.000Z');
    for (const detail of ['Card number: 42', 'Due complete: true', 'Spent time (hours): 2.5', 'Last move reason: Ready for review']) {
      expect(text()).toContain(detail);
    }
    expect(text()).toContain('Release channel: Stable');
    expect(text().replace(/=\r?\n/g, '')).toContain('Release refs: Alpha Card/A%20B | Alpha Card/C%26D');
    expect(text()).toContain('Release targets: Desktop, Web');
    expect(text()).toContain('Budget: 42.5 EUR');
    expect(text()).toContain('Release approved: false');
    expect(text()).toContain('Release window: 2026-01-04T03:04:05.321Z');
    expect(text()).not.toContain('Private field value');
    expect(text()).not.toContain(user.email);
    expect(text()).not.toContain('Private converted subtask');
    expect(text()).toMatch(/Reactions: (?:👍|=F0=9F=91=8D) 2/);
    expect(text()).not.toContain(outsider.username);
    db.updateOne('actions', { _id: actionId }, { $set: { includeAttachments: false, emailTo: noFilesRecipient } });
    const withoutFiles = await request.post('/api/boards/' + boardId + '/cards/' + wrapper._id + '/comments', {
      headers: { Authorization: 'Bearer ' + user.token }, data: { comment: 'Send without attachments' },
    });
    expect(withoutFiles.status(), await withoutFiles.text()).toBe(200);
    const queued = () => db.findOne('ruleEmailJobs', { to: noFilesRecipient });
    const body = () => queueOnly ? queued()?.text
      : sink.messages.find(message => message.recipients.includes(noFilesRecipient))?.data;
    await expect.poll(body).toContain('Previous discussion');
    expect(body()).toContain('Internal code: Private field value');
    expect(body()).not.toContain('Attachments:');
    expect(body()).not.toContain('release.txt');
    expect(body()).not.toContain('multipart/mixed');
    expect(body()).not.toContain(fileData);
    expect(body()).not.toContain(gridBytes.toString('base64'));
    if (queueOnly) expect(queued()).not.toHaveProperty('attachments');
    if (queueOnly && objectAttachments.length) {
      db.updateOne('attachments', { _id: objectAttachments[0].id }, {
        $set: { 'versions.original.path': 'missing.txt' },
      });
      db.updateOne('actions', { _id: actionId }, { $set: { includeAttachments: true, emailTo: unavailableRecipient } });
      const missing = await request.post('/api/boards/' + boardId + '/cards/' + wrapper._id + '/comments', {
        headers: { Authorization: 'Bearer ' + user2.token }, data: { comment: 'Missing object attachment' },
      });
      expect(missing.status(), await missing.text()).toBe(200);
      expect(db.findOne('card_comments', { cardId: wrapper._id, text: 'Missing object attachment' })).toBeTruthy();
      expect(db.find('ruleEmailJobs', { to: unavailableRecipient })).toEqual([]);
    }
  } finally {
    for (const { id } of objectAttachments) db.deleteOne('attachments', { _id: id });
    db.deleteOne('attachments', { _id: gridAttachment });
    db.deleteOne('attachments.chunks', { files_id: gridId });
    db.deleteOne('attachments.files', { _id: gridId });
    db.deleteMany('rules', { _id: ruleId });
    db.deleteMany('actions', { _id: actionId });
    db.deleteMany('triggers', { _id: triggerId });
    if (queueOnly) db.deleteMany('ruleEmailJobs', { to: { $in: [recipient, noFilesRecipient, unavailableRecipient] } });
    db.cleanup({ boardIds: [privateBoard.boardId], userIds: [outsider.id] });
    if (sink) await sink.close();
  }
});

test('Rules email uses the linked board title and description', { tag: '@shared-smtp' }, async ({ request, user, user2, board }) => {
  const queueOnly = Boolean(process.env.WELITE_TEST_RESULTS) && !process.env.WEDDY_RECEIPT_URL;
  const sink = queueOnly ? null : await smtpSink(Number(process.env.WEKAN_TEST_SMTP_PORT));
  const target = db.seedBoard({ ownerId: user.id, title: 'Linked release board', cardTitlesPerList: [['Release goal']] });
  const localSprint = db.uid('linkedBoardSprint');
  const boardId = board.boardId;
  const card = db.findOne('cards', { boardId });
  const triggerId = db.uid('linkedBoardTrigger');
  const actionId = db.uid('linkedBoardAction');
  const ruleId = db.uid('linkedBoardRule');
  const recipient = 'linked-board-rule@example.invalid';
  try {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.fullname': 'Board Owner' } });
    db.updateOne('users', { _id: user2.id }, { $set: { 'profile.fullname': 'Inactive Board Member' } });
    db.updateOne('boards', { _id: target.boardId }, { $push: { members: { userId: user2.id, isActive: false } } });
    db.updateOne('boards', { _id: target.boardId }, { $set: { description: 'Source board notes', dueAt: new Date('2026-04-15T12:30:00Z'), spentTime: 2.5, isOvertime: true,
      vote: { question: 'Approve release?', public: false, positive: [user2.id] },
      poker: { question: true, end: new Date('2025-01-01T00:00:00Z'), estimation: 5, five: [user.id] },
    } });
    const targetCard = db.findOne('cards', { boardId: target.boardId });
    db.insertOne('card_comments', { _id: db.uid('boardDiscussion'), boardId: target.boardId,
      cardId: targetCard._id, userId: user.id, text: 'Schedule the linked release', createdAt: new Date() });
    const localLabel = { _id: db.uid('linkedBoardLabel'), name: 'Local planning', color: 'green' };
    db.updateOne('boards', { _id: boardId }, { $push: { labels: localLabel } });
    const localParent = db.findOne('cards', { boardId, title: 'Beta Card' });
    db.insertOne('card_text_notes', { _id: db.uid('linkedBoardLocalNote'), boardId, cardId: card._id,
      title: 'Link handover', text: 'Review at the planning meeting', createdAt: new Date() });
    db.insertOne('scrumSprints', { _id: localSprint, boardId, name: 'Link sprint', state: 'active' });
    db.updateOne('boards', { _id: boardId }, { $set: { 'scrum.visibility': {
      cardSprint: true, cardIssueType: true, cardAcceptanceCriteria: false,
    } } });
    const localField = db.uid('linkedBoardLocalField');
    db.insertOne('customFields', { _id: localField, boardIds: [boardId], name: 'Link context', type: 'text' });
    const localTemplate = db.uid('linkedBoardLocalTemplate');
    db.insertOne('customFields', { _id: localTemplate, boardIds: [boardId], name: 'Link reference', type: 'stringtemplate',
      settings: { stringtemplateFormat: '%{card.title}/%{value|urlencode}' } });
    db.updateOne('cards', { _id: card._id }, { $set: {
      type: 'cardType-linkedBoard', linkedId: target.boardId, title: 'Stale wrapper title', description: 'Stale wrapper notes',
      lastMoveReason: 'Link moved for planning', labelIds: [localLabel._id], cardNumber: 81,
      customFields: [{ _id: localField, value: 'Quarterly planning' }, { _id: localTemplate, value: ['Q 1'] }],
      stickers: [{ name: 'Link badge', icon: 'star', position: 'top-right' }],
      color: 'green', locationName: 'Main office', locationAddress: '7 Harbor Road', locationLatitude: 60, locationLongitude: 25,
      locations: [{ name: 'Planning room', latitude: 0, longitude: 24.5 }],
      requesters: [user.id], assigners: [user2.id],
      scrum: { sprintId: localSprint, issueType: 'bug', acceptanceCriteria: 'Hidden linked acceptance' },
      parentId: localParent._id, cardDependencies: [{ cardId: targetCard._id, type: 'blocks' }],
    } });
    db.insertOne('triggers', { _id: triggerId, boardId, activityType: 'addComment', cardTitle: '*' });
    db.insertOne('actions', { _id: actionId, boardId, actionType: 'sendEmail', emailTo: recipient,
      emailSubject: 'About {card}', emailMsg: 'Open {cardLink}', includeCardDetails: true, includeChecklistsAndComments: true });
    db.insertOne('rules', { _id: ruleId, boardId, triggerId, actionId, title: 'Send linked board', enabled: true });
    const response = await request.post('/api/boards/' + boardId + '/cards/' + card._id + '/comments', {
      headers: { Authorization: 'Bearer ' + user.token }, data: { comment: 'Trigger linked board mail' },
    });
    expect(response.status(), await response.text()).toBe(200);
    if (process.env.WELITE_START_RECEIPT_WORKER) execFileSync(process.env.WELITE_START_RECEIPT_WORKER);
    const mail = () => queueOnly
      ? db.findOne('ruleEmailJobs', { to: recipient })?.text
      : sink.messages.find(message => message.recipients.includes(recipient))?.data;
    await expect.poll(mail).toContain('Linked board: Linked release board');
    const rendered = mail().replace(/=\r?\n/g, '');
    const link = rendered.match(/^Link: (.+)$/m)?.[1]?.trim();
    expect(link).toBeTruthy();
    expect(rendered).toContain('Open ' + link);
    expect(rendered).toMatch(/^Description: Source board notes\r?$/m);
    expect(mail()).toContain('Due: 2026-04-15T12:30:00.000Z');
    expect(mail()).toContain('Spent time (hours): 2.5');
    expect(mail()).toContain('Overtime: true');
    expect(mail()).toContain('Vote question: Approve release?');
    expect(mail()).toContain('Votes for: 1');
    expect(mail()).not.toContain('For voters:');
    expect(mail()).toContain('Poker 5 votes: 1');
    expect(mail()).toContain('Poker 5 voters: Board Owner');
    const localDetails = mail().split('Linked card local details:')[1];
    expect(localDetails).toContain('Last move reason: Link moved for planning');
    expect(localDetails).toContain('Labels: Local planning');
    expect(localDetails).toContain('Card number: 81');
    expect(localDetails).toContain('Link context: Quarterly planning');
    expect(localDetails.replace(/=\r?\n/g, '')).toContain('Link reference: Linked release board/Q%201');
    expect(localDetails).toContain('Link handover: Review at the planning meeting');
    expect(localDetails).toContain('Sticker: Link badge, star, top-right');
    expect(localDetails).toContain('Location: Planning room, 0, 24.5');
    expect(localDetails).toContain('Color: green');
    expect(localDetails).toContain('Location: Main office');
    expect(localDetails).toContain('Address: 7 Harbor Road');
    expect(localDetails).toMatch(/Latitude: 60(?:\.0)?\b/);
    expect(localDetails).toContain('Scrum sprint: Link sprint');
    expect(localDetails).toContain('Scrum issue type: bug');
    expect(localDetails).not.toContain('Hidden linked acceptance');
    expect(localDetails).toContain('Requesters: Board Owner');
    expect(localDetails).toContain('Assigners: Inactive Board Member');
    expect(localDetails).toContain('Parent: Beta Card');
    expect(localDetails).toContain('blocks: Release goal');
    expect(localDetails).toContain('Created by: Board Owner');
    const [cardDiscussion, boardDiscussion] = mail().split('Linked board discussion:');
    expect(cardDiscussion).toContain('Trigger linked board mail');
    expect(boardDiscussion).toContain('Schedule the linked release');
    expect(mail()).toContain('Linked board discussion:');
    expect(mail()).toContain('Card: Release goal');
    expect(mail()).toContain('Schedule the linked release');
    expect(mail()).toContain('Members: Board Owner');
    expect(mail()).toContain('Assignees: Board Owner');
    expect(mail().split('Linked card local details:')[0]).not.toContain('Inactive Board Member');
    expect(mail()).not.toContain('Stale wrapper');
  } finally {
    db.deleteOne('scrumSprints', { _id: localSprint });
    db.deleteMany('rules', { _id: ruleId });
    db.deleteMany('actions', { _id: actionId });
    db.deleteMany('triggers', { _id: triggerId });
    if (queueOnly) db.deleteMany('ruleEmailJobs', { to: recipient });
    db.cleanup({ boardIds: [target.boardId] });
    if (sink) await sink.close();
  }
});

test('WeLite authorizes the entire invitation before queuing a registration code', { tag: '@site-wide' }, async ({ boardPage: page, user, user2, board }) => {
  test.skip(!process.env.WELITE_TEST_RESULTS, 'WeLite queues invitations for the mail worker');
  const settings = db.findOne('settings', {});
  const foreign = db.seedBoard({ ownerId: user2.id });
  const role = db.uid('customRole');
  const originalEmails = db.findOne('users', { _id: user.id }).emails;
  const email = db.uid('invite').toLowerCase() + '@example.invalid';
  const send = async (emails, boards) => {
    const response = await page.request.post('/_methods/sendInvitation', { data: [emails, boards] });
    return response.json();
  };
  const jobs = () => db.find('ruleEmailJobs', { to: email });
  try {
    db.updateOne('settings', { _id: settings._id }, { $set: {
      disableRegistration: true, allowDomainInvitations: false, mailDomainName: user.email.split('@')[1].toUpperCase(),
    } });
    expect(await send([email], [board.boardId])).toMatchObject({ error: 'not-allowed' });
    db.updateOne('settings', { _id: settings._id }, { $set: { allowDomainInvitations: true } });
    expect(await send([email], [board.boardId, foreign.boardId])).toMatchObject({ error: 'not-allowed' });
    db.updateOne('users', { _id: user.id }, { $set: { emails: [
      { address: user.email, verified: false }, { address: user.email.replace('@', '@other'), verified: true },
    ] } });
    expect(await send([email], [board.boardId])).toMatchObject({ error: 'not-allowed' });
    db.updateOne('users', { _id: user.id }, { $set: { emails: originalEmails } });
    db.insertOne('customBoardRoles', { _id: role, capabilities: { inviteToBoard: false } });
    db.updateOne('boards', { _id: foreign.boardId }, { $push: { members: {
      userId: user.id, isActive: true, isAdmin: false, customRoleId: role,
    } } });
    expect(await send([email], [foreign.boardId])).toMatchObject({ error: 'not-allowed' });
    expect(await send([email, user2.email], [board.boardId])).toMatchObject({ error: 'user-exist' });
    expect(db.find('invitation_codes', { email })).toHaveLength(0);
    expect(jobs()).toHaveLength(0);
    expect(await send([email.toUpperCase(), email], [board.boardId])).toEqual({ result: 0 });
    const first = db.findOne('invitation_codes', { email });
    expect(first).toMatchObject({ valid: true, boardsToBeInvited: [board.boardId], authorId: user.id });
    expect(first.code).toHaveLength(32);
    expect(jobs()).toHaveLength(1);
    expect(jobs()[0].text).toContain(first.code);
    expect(jobs()[0].text).toContain('/sign-up');
    expect(await send([email], [foreign.boardId])).toMatchObject({ error: 'not-allowed' });
    expect(db.findOne('invitation_codes', { email }).code).toBe(first.code);
    expect(jobs()).toHaveLength(1);
    db.updateOne('invitation_codes', { email }, { $set: { valid: false } });
    db.updateOne('customBoardRoles', { _id: role }, { $set: { 'capabilities.inviteToBoard': true } });
    expect(await send([email], [foreign.boardId])).toEqual({ result: 0 });
    const renewed = db.findOne('invitation_codes', { email });
    expect(renewed.valid).toBe(true);
    expect(renewed.boardsToBeInvited).toEqual([foreign.boardId]);
    expect(renewed.code).not.toBe(first.code);
    expect(jobs().some(job => job.text.includes(renewed.code))).toBe(true);
  } finally {
    const $set = {}, $unset = {};
    for (const key of ['disableRegistration', 'allowDomainInvitations', 'mailDomainName']) {
      if (key in settings) $set[key] = settings[key];
      else $unset[key] = '';
    }
    db.updateOne('settings', { _id: settings._id }, {
      ...Object.keys($set).length && { $set }, ...Object.keys($unset).length && { $unset },
    });
    db.deleteMany('ruleEmailJobs', { to: email });
    db.updateOne('users', { _id: user.id }, { $set: { emails: originalEmails } });
    db.deleteMany('customBoardRoles', { _id: role });
    db.deleteMany('invitation_codes', { email });
    db.cleanup({ boardIds: [foreign.boardId] });
  }
});
