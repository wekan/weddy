'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { navigateInApp } = require('../tests/playwright/helpers/auth');
const { waitForImportedBoard } = require('../tests/playwright/helpers/import');
const db = require('../tests/playwright/helpers/db');
const jira = require('../tests/fixtures/import-formats/jira.json');

test('Jira import preserves comment attribution, checklist completion and card fields', async ({ loggedInPage: page }) => {
  let boardId;
  try {
    await navigateInApp(page, '/import/jira');
    await page.locator('#import-textarea').fill(JSON.stringify(jira));
    await page.locator('.js-import-without-mapping').click();
    await waitForImportedBoard(page);
    boardId = new URL(page.url()).pathname.split('/')[2];
    const card = db.findOne('cards', { boardId });
    const comments = db.find('card_comments', { boardId });
    expect(comments).toHaveLength(1);
    const [comment] = comments;
    expect(comment.cardId).toBe(card._id);
    if (comment.text === 'Audit comment') {
      const author = db.findOne('users', { _id: comment.userId });
      expect(author?.profile?.fullname).toBe('jira-user');
      expect(author.loginDisabled).toBe(true);
    } else {
      expect(comment.text).toBe('jira-user: Audit comment');
    }
    expect(db.find('activities', { boardId, activityType: 'addComment' })).toHaveLength(1);

    const items = db.find('checklistItems', { boardId });
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ cardId: card._id, title: '[AUDIT-9] Audit subtask', isFinished: true });

    const fields = new Map(db.find('customFields', { boardIds: boardId }).map(f => [f._id, f.name]));
    const values = Object.fromEntries(card.customFields.map(v => [fields.get(v._id), v.value]));
    expect(values).toMatchObject({ 'Audit points': 5, 'Audit team': 'Blue' });
    expect(card.sort).toBe(0);
    const board = db.findOne('boards', { _id: boardId });
    const labels = board.labels.filter(label => card.labelIds.includes(label._id)).map(label => label.name);
    expect(labels).toEqual(expect.arrayContaining(['Audit label', 'priority:High', 'Audit component', 'version:1.0']));
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
  }
});
