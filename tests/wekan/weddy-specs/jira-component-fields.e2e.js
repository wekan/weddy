'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('Jira label exports preserve issue component assignments', async ({ loggedInPage: page, request, user }) => {
  const document = {
    board: { name: 'Jira component field export', labels: ['API', 'Unused'] },
    jiraProjectComponents: [{ id: '31', name: 'API' }, { id: '32', name: 'Unused' }],
    issues: [{ key: 'COMP-1', fields: { summary: 'API issue', components: [{ name: 'API' }] } }],
  };
  const id = await page.evaluate(input => Meteor.callAsync('importBoard', input, {}, 'jira'), document);
  try {
    const response = await request.get(`/api/boards/${id}/export/jira?fields=labels`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status()).toBe(200);
    const exported = await response.json();
    expect(exported.board.labels).toEqual(['API', 'Unused', 'component:API']);
    expect(exported.issues[0].fields.components).toEqual([{ name: 'API', id: '31' }]);
    expect(exported.issues[0].fields.labels).toEqual([]);
  } finally {
    db.cleanup({ boardIds: [id] });
  }
});
