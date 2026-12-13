'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('empty Jira projects retain identity, category and status metadata', async ({ loggedInPage: page, request, user }) => {
  const identity = { key: 'DEMO', id: '10010', projectTypeKey: 'software',
    previousKeys: ['OLDTEAM'], simplified: false, leadDisplayName: 'Casey Patel' };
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
        projectIdentity: { ...projectIdentity, lead: { displayName: leadDisplayName, emailAddress: 'private@example.test' } } },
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
    checkBoard(await importBoard(jira, 'jira'));
    checkBoard(await importBoard(await exported(''), 'wekan'));
    const dates = await exported('/jira?fields=dates');
    expect(dates.board).not.toHaveProperty('projectIdentity');
    expect(dates.board).not.toHaveProperty('projectCategory');
    expect(dates).not.toHaveProperty('jiraProjectStatuses');
  } finally {
    db.cleanup({ boardIds: ids });
  }
});
