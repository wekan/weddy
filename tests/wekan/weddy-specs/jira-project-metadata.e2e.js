'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('empty Jira projects retain identity, category and status metadata', async ({ loggedInPage: page, request, user }) => {
  const identity = { key: 'DEMO', id: '10010', projectTypeKey: 'software',
    previousKeys: ['OLDTEAM'], simplified: false, leadDisplayName: 'Casey Patel',
    url: 'https://projects.example.test/demo',
    insight: { totalIssueCount: 0, lastIssueUpdateTime: '2021-04-22T05:37:05.000+0000' },
    prioritySchemeId: '51', priorityCatalogName: 'Engineering priorities',
    workflowScheme: { id: '42', name: 'Engineering workflow', description: 'Project workflow',
      defaultWorkflow: 'Default workflow', issueTypeMappings: [{ issueTypeId: '7', workflow: 'Delivery workflow' }] },
    issueTypeScheme: { id: '99', name: 'Engineering issue types', description: 'Project scheme',
      defaultIssueTypeId: '7', isDefault: false, issueTypeIds: ['7', '9'] },
    issueTypes: [{ id: '7', name: 'Initiative', description: 'Portfolio objectives',
      subtask: false, hierarchyLevel: 2, avatarId: '10325', entityId: '9d7dd6f7-e8b6-4247-954b-7b2c9b2a5ba2',
      scope: { type: 'PROJECT', project: { id: '10010' } } }, { id: '9', name: 'Subtask', subtask: true, hierarchyLevel: -1 }],
    hierarchy: [{ level: 1, name: 'Epic', issueTypes: [{ id: '12', name: 'Delivery epic', avatarId: '10324' }] }],
    issueTypeScreenScheme: { id: '98', name: 'Engineering screens', description: 'Project screens',
      issueTypeMappings: [{ issueTypeId: 'default', screenSchemeId: '10' }, { issueTypeId: '7', screenSchemeId: '11' }],
      screenSchemes: [{ id: '10', name: 'Default scheme', screens: { default: '101' } },
        { id: '11', name: 'Review scheme', screens: { default: '101', edit: '102' } }],
      screens: [{ id: '101', name: 'General', tabs: [{ id: '9', name: 'Overview',
        fields: [{ id: 'summary', name: 'Summary' }, { id: 'customfield_51', name: 'Risk' }] }] },
        { id: '102', name: 'Review' }] },
    fieldScheme: { id: '77', name: 'Engineering fields', description: 'Project fields', fieldsCount: 2, isDefault: false,
      fields: [{ id: 'customfield_51', restrictedToWorkTypes: ['7'], allowedOperations: ['REMOVE', 'CHANGE_REQUIRED'],
        parameters: { description: 'Project risk', isRequired: false, rendererType: 'jira-text-renderer' },
        workTypeParameters: [{ workTypeId: '7', isRequired: true }] }, { id: 'summary' }] },
    priorities: [{ id: '1', name: 'Urgent', statusColor: '#ff0000' }, { id: '2', name: 'Normal', isDefault: true }],
    roles: [{ id: '20', name: 'Reviewers', description: 'Reviews changes',
      type: 'DEFAULT', admin: false, default: true, roleConfigurable: true }],
  };
  const category = { id: '36', name: 'Research', description: 'Internal programs' };
  const statuses = [{ id: '18', name: 'Released', category: 'done',
    categoryName: 'Done', description: 'Release shipped' }];
  const ids = [];
  const importBoard = async (document, format) => {
    const result = await page.evaluate(({ document, format }) =>
      Meteor.callAsync('importBoard', document, {}, format), { document, format });
    const id = typeof result === 'string' ? result : result.boardId;
    ids.push(id);
    return id;
  };
  const checkBoard = id => {
    expect(db.findOne('boards', { _id: id })).toMatchObject({
      jiraProjectIdentity: identity, jiraProjectCategory: category, jiraProjectStatuses: statuses,
    });
    expect(db.countDocuments('cards', { boardId: id })).toBe(0);
  };
  try {
    const { leadDisplayName, ...projectIdentity } = identity;
    const id = await importBoard({
      board: { name: 'Empty Jira project', projectCategory: { ...category, self: 'https://example.test/category' },
        projectIdentity: { ...projectIdentity, workflowScheme: { ...identity.workflowScheme,
          issueTypeMappings: { '7': 'Delivery workflow' } }, lead: { displayName: leadDisplayName, emailAddress: 'private@example.test' } } },
      jiraProjectStatuses: statuses, issues: [],
    }, 'jira');
    checkBoard(id);
    const { slug } = db.findOne('boards', { _id: id });
    await page.goto(`/b/${id}/${slug}`);
    const sidebar = page.locator('.board-sidebar');
    if (!await sidebar.evaluate(element => element.classList.contains('is-open'))) {
      const BoardPage = require('../tests/playwright/pages/BoardPage');
      await new BoardPage(page).openSidebar();
    }
    await expect(sidebar.locator('.jira-project-identity')).toHaveText('Jira · DEMO (OLDTEAM)');
    await expect(sidebar.locator('.jira-project-lead')).toHaveText('Casey Patel');
    await expect(sidebar.locator('.jira-project-homepage')).toHaveAttribute('href', identity.url);
    await expect(sidebar.locator('.jira-project-issue-count')).toHaveText('Issues · 0');
    await expect(sidebar.locator('.jira-project-last-issue-update time'))
      .toHaveAttribute('datetime', identity.insight.lastIssueUpdateTime);
    const priorities = sidebar.locator('.jira-project-priorities');
    await priorities.locator('summary').click();
    await expect(priorities.locator('li')).toHaveText(['Urgent', 'Normal (Default)']);
    const roles = sidebar.locator('.jira-project-roles');
    await roles.locator('summary').click();
    await expect(roles.locator('li')).toHaveAttribute('title', 'Reviews changes');
    const workflow = sidebar.locator('.jira-project-workflow-scheme');
    await workflow.locator('summary').click();
    await expect(workflow.locator('li')).toHaveText('Initiative · Delivery workflow');
    const scheme = sidebar.locator('.jira-project-scheme-details');
    await scheme.locator('summary').click();
    await expect(scheme.locator('li')).toHaveText(['Initiative', 'Subtask']);
    const issueTypes = sidebar.locator('.jira-project-issue-types');
    await issueTypes.locator('summary').click();
    await expect(issueTypes.locator('li').first()).toHaveAttribute('title', 'Portfolio objectives');
    await expect(issueTypes.locator('.jira-project-issue-type-scope')).toHaveText('(Project ID · 10010)');
    const hierarchy = sidebar.locator('.jira-project-hierarchy');
    await hierarchy.locator('summary').click();
    await expect(hierarchy.getByText('Delivery epic', { exact: true })).toBeVisible();
    const fields = sidebar.locator('.jira-project-field-scheme-details');
    await fields.locator('summary').click();
    await expect(fields.locator('.jira-project-field-work-types li')).toHaveText('Initiative');
    await expect(fields.locator('.jira-project-field-operations li')).toHaveText(['REMOVE', 'CHANGE_REQUIRED']);
    await expect(fields.locator('.jira-project-field-parameters')).toHaveText('Project risk · jira-text-renderer');
    await expect(fields.locator('.jira-project-field-overrides li')).toHaveText('Initiative *');
    const screens = sidebar.locator('.jira-project-screen-scheme');
    await screens.locator('summary').click();
    await expect(screens.locator('li')).toHaveText(['Default · Default scheme', 'Initiative · Review scheme']);
    const operations = sidebar.locator('.jira-project-screen-operations').filter({ hasText: 'Review scheme' });
    await operations.locator('summary').click();
    await expect(operations.locator('li')).toHaveText(['Default · General', 'Edit · Review']);
    const general = sidebar.locator('.jira-project-screen').filter({ hasText: 'General' });
    await general.locator('summary').click();
    await expect(general.getByText('Overview')).toBeVisible();
    await expect(general.locator('li')).toHaveText(['Summary', 'Risk']);

    await expect(sidebar.locator('.jira-project-category')).toHaveAttribute('title', category.description);
    const exported = async suffix => {
      const response = await request.get(`/api/boards/${id}/export${suffix}`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      expect(response.status()).toBe(200);
      return response.json();
    };
    const jira = await exported('/jira?fields=description,scrum');
    expect(jira.board.projectIdentity).toEqual(identity);
    expect(jira.board.projectCategory).toEqual(category);
    expect(jira.jiraProjectStatuses).toEqual(statuses);
    const mixedCatalog = structuredClone(jira);
    mixedCatalog.board.projectIdentity.issueTypeScreenScheme.screenSchemes.unshift({
      id: '12', name: 'Unused scheme', screens: { default: '103' },
    });
    mixedCatalog.board.projectIdentity.issueTypeScreenScheme.screens.unshift({
      id: '103', name: 'Unused screen',
    });
    const mixedId = await importBoard(mixedCatalog, 'jira');
    expect(db.findOne('boards', { _id: mixedId }).jiraProjectIdentity.issueTypeScreenScheme)
      .toEqual(identity.issueTypeScreenScheme);
    checkBoard(await importBoard(jira, 'jira'));
    checkBoard(await importBoard(await exported(''), 'wekan'));
    const dates = await exported('/jira?fields=dates');
    expect(dates.board).not.toHaveProperty('projectIdentity');
    expect(dates.board).not.toHaveProperty('projectCategory');
    expect(dates).not.toHaveProperty('jiraProjectStatuses');
    const unsafe = await importBoard({
      board: { name: 'Invalid Jira homepage', projectIdentity: {
        key: 'SAFE', url: 'https://username:password@example.test/private',
        insight: { totalIssueCount: -1, lastIssueUpdateTime: 'invalid' },
        workflowScheme: { name: 'Draft workflow', draft: true },
        issueTypeScheme: { id: 'invalid', name: 'Invalid scheme' },
        fieldScheme: { id: '77', name: 'Incomplete fields', fieldsCount: 2, fields: [{ id: 'summary' }] },
        issueTypeScreenScheme: { id: '98', name: 'Unlinked screens',
          issueTypeMappings: [{ issueTypeId: 'default', screenSchemeId: '10' }],
          screenSchemes: [{ id: '11', name: 'Unlinked', screens: { default: '102' } }],
          screens: [{ id: '102', name: 'Unlinked' }] },
      } },
      issues: [],
    }, 'jira');
    expect(db.findOne('boards', { _id: unsafe }).jiraProjectIdentity).toEqual({ key: 'SAFE',
      fieldScheme: { id: '77', name: 'Incomplete fields', fieldsCount: 2 },
      issueTypeScreenScheme: { id: '98', name: 'Unlinked screens',
        issueTypeMappings: [{ issueTypeId: 'default', screenSchemeId: '10' }] } });
  } finally {
    db.cleanup({ boardIds: ids });
  }
});

test('unassigned Jira versions survive a board export and reimport', async ({ loggedInPage: page, request, user }) => {
  const versions = [
    { id: '10051', name: 'Upcoming', released: false, startDate: '2026-11-01',
      releaseDate: '2026-11-10', description: 'Planned work' },
    { id: '10050', name: 'Shipped', released: true, startDate: '2026-10-01', releaseDate: '2026-10-10' },
  ];
  const boards = [];
  const importBoard = async document => {
    const id = await page.evaluate(input => Meteor.callAsync('importBoard', input, {}, 'jira'), document);
    boards.push(id);
    return id;
  };
  const download = async (id, fields, scope = {}) => {
    const query = new URLSearchParams({ fields, ...scope });
    const response = await request.get(`/api/boards/${id}/export/jira?${query}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status()).toBe(200);
    return response.json();
  };
  try {
    const id = await importBoard({
      board: { name: 'Jira release catalog' },
      jiraProjectVersions: versions,
      issues: [
        { key: 'REL-1', fields: { summary: 'Unassigned issue' } },
        { key: 'REL-2', fields: { summary: 'Assigned issue', fixVersions: [{ id: '10050', name: 'Shipped' }] } },
      ],
    });
    const first = await download(id, 'scrum');
    const checkVersions = document => {
      expect(document.jiraProjectVersions).toHaveLength(versions.length);
      expect(document.jiraProjectVersions).toEqual(expect.arrayContaining(versions));
      expect(document.issues).toHaveLength(2);
      expect(document.issues.find(({ fields }) => fields.summary.endsWith('Unassigned issue')).fields.fixVersions).toBeUndefined();
    };
    checkVersions(first);
    const card = db.findOne('cards', { boardId: id, title: '[REL-2] Assigned issue' });
    const scoped = await download(id, 'scrum', { cardId: card._id });
    expect(scoped.jiraProjectVersions).toBeUndefined();
    expect(scoped.issues).toHaveLength(1);
    expect(scoped.issues[0].fields).toMatchObject({ summary: card.title, fixVersions: [versions[1]] });
    const restoredCardBoard = await importBoard(scoped);
    const restoredRelease = db.findOne('scrumReleases', { boardId: restoredCardBoard, name: 'Shipped' });
    expect(new Date(restoredRelease.plannedStart).toISOString()).toBe('2026-10-01T00:00:00.000Z');
    expect((await download(id, 'description')).jiraProjectVersions).toBeUndefined();
    checkVersions(await download(await importBoard(first), 'scrum'));
  } finally {
    for (const boardId of boards) db.deleteMany('scrumReleases', { boardId });
    db.cleanup({ boardIds: boards });
  }
});
