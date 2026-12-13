'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('Jira direct import honors all people modes', async ({ loggedInPage: page, user }) => {
  const document = { issues: [{ key: 'PEOPLE-1', fields: {
    summary: 'Assigned issue', assignee: { name: 'jira-original', displayName: 'Jira Original' },
  } }] };
  for (const membersMode of ['me', 'placeholder', 'map']) {
    const options = { membersMode };
    if (membersMode === 'map') options.membersMapping = { 'jira-original': user.id };
    const id = await page.evaluate(({ document, options }) =>
      Meteor.callAsync('importBoard', document, options, 'jira'), { document, options });
    const placeholders = [];
    try {
      const card = db.findOne('cards', { boardId: id });
      const people = [...new Set([...(card.assignees || []), ...(card.members || [])])];
      expect(people).toHaveLength(1);
      if (membersMode !== 'placeholder') expect(people).toEqual([user.id]);
      else {
        expect(people[0]).not.toBe(user.id);
        placeholders.push(people[0]);
        const account = db.findOne('users', { _id: people[0] });
        expect(account.loginDisabled).toBe(true);
      }
    } finally { db.cleanup({ boardIds: [id], userIds: placeholders }); }
  }
});
