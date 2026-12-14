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

test('Jira label exports reconstruct label-only fix versions', async ({ loggedInPage: page, request, user }) => {
  const document = {
    board: { name: 'Jira fix version label export' },
    issues: [{ key: 'REL-1', fields: {
      summary: 'Versioned issue',
      fixVersions: [{ name: 'Release 2' }, { name: 'Release 1' }],
      labels: ['ordinary'],
    } }],
  };
  const id = await page.evaluate(input => Meteor.callAsync('importBoard', input, {}, 'jira'), document);
  try {
    const download = async fields => {
      const response = await request.get(`/api/boards/${id}/export/jira?fields=${fields}`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      expect(response.status()).toBe(200);
      return (await response.json()).issues[0].fields;
    };
    const fields = await download('labels');
    expect(fields.fixVersions).toEqual([{ name: 'Release 2' }, { name: 'Release 1' }]);
    expect(fields.labels).toEqual(['ordinary']);
    expect((await download('description')).fixVersions).toBeUndefined();
  } finally {
    db.cleanup({ boardIds: [id] });
  }
});
