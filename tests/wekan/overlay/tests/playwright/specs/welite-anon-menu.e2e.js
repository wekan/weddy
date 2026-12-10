'use strict';
const { test, expect } = require('../fixtures');
const db = require('../helpers/db');
const { loginWithToken, openBoard } = require('../helpers/auth');

test('board menu downloads anonymized native JSON', async ({ page, user, board }) => {
  test.skip(!process.env.WELITE_TEST_RESULTS, 'WeLite native-format menu');
  const settings = db.findOne('settings', {});
  const original = settings.anonymizeExportUsers;
  try {
    db.updateOne('settings', { _id: settings._id }, { $set: { anonymizeExportUsers: true } });
    await loginWithToken(page, user.id, user.token);
    await openBoard(page, board.boardId, board.slug);
    const menu = page.locator('.board-sidebar .js-open-board-menu');
    if (!(await menu.isVisible())) await page.locator('.js-toggle-page-sidebar').first().click();
    await menu.click();
    await page.locator('.js-export-board').click();
    const formats = page.locator('.pop-over .export-board-pane-formats');
    await expect(formats.getByRole('link', { name: 'WeKan ZIP', exact: true })).toBeVisible();
    const pending = page.waitForEvent('download');
    await formats.getByRole('link', { name: 'WeKan JSON', exact: true }).click();
    const download = await pending;
    expect(await download.failure()).toBeNull();
    const chunks = [];
    for await (const chunk of await download.createReadStream()) chunks.push(chunk);
    const exported = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    expect(exported.users.find(entry => entry._id === user.id).username).toMatch(/^user\d+$/);
    await expect(formats.getByRole('link', { name: 'CSV (,)', exact: true })).toBeVisible();
    const tsvPending = page.waitForEvent('download');
    await formats.getByRole('link', { name: 'TSV', exact: true }).click();
    const tsv = await tsvPending;
    expect(await tsv.failure()).toBeNull();
    expect(tsv.suggestedFilename()).toBe('board.tsv');
    const markdownPending = page.waitForEvent('download');
    await formats.getByRole('link', { name: 'Markdown (.md)', exact: true }).click();
    const markdown = await markdownPending;
    expect(await markdown.failure()).toBeNull();
    expect(markdown.suggestedFilename()).toBe('board.md');
    const excelPending = page.waitForEvent('download');
    await formats.getByRole('link', { name: 'Excel (.xlsx)', exact: true }).click();
    const excel = await excelPending;
    expect(await excel.failure()).toBeNull();
    expect(excel.suggestedFilename()).toBe('board.xlsx');
    const pdfPending = page.waitForEvent('download');
    await formats.getByRole('link', { name: 'PDF (.pdf)', exact: true }).click();
    const pdf = await pdfPending;
    expect(await pdf.failure()).toBeNull();
    expect(pdf.suggestedFilename()).toBe('board.pdf');
    for (const [label, filename] of [
      ['OPML (.opml)', 'board.opml'], ['Leo (.leo)', 'board.leo'],
      ['Org mode (.org)', 'board.org'], ['Obsidian Kanban (.md)', 'board.md'],
      ['iCalendar (.ics)', 'board.ics'],
      ['todo.txt (.txt)', 'board.txt'], ['Taskwarrior (.json)', 'board.json'],
      ['Todoist (.csv)', 'board.csv'],
      ['Nullboard (.nbx)', 'board.nbx'], ['Kanri (.json)', 'board.json'],
      ['Kanboard (.json)', 'board.json'],
      ['Trello (.json)', 'board.json'], ['Trello (.zip)', 'trello.zip'],
      ['Nextcloud Deck (.json)', 'board.json'],
      ['Focalboard (.boardarchive)', 'board.boardarchive'],
      ['GitHub (.json)', 'board.json'], ['Gitea (.json)', 'board.json'],
      ['Forgejo (.json)', 'board.json'], ['GitLab (.json)', 'board.json'],
      ['Asana (.json)', 'board.json'], ['Zenkit (.json)', 'board.json'],
      ['Linear (.csv)', 'board.csv'], ['Quire (.csv)', 'board.csv'],
      ['Pivotal Tracker (.csv)', 'board.csv'], ['Redmine (.csv)', 'board.csv'],
      ['ClickUp (.csv)', 'board.csv'],
      ['TickTick (.csv)', 'board.csv'], ['Tasks.org (.json)', 'board.json'],
      ['OpenProject (.json)', 'board.json'], ['Super Productivity (.json)', 'board.json'],
      ['MeisterTask (.csv)', 'board.csv'], ['Notion (.csv)', 'board.csv'],
      ['Microsoft Lists (.csv)', 'board.csv'], ['Azure DevOps Boards (.csv)', 'board.csv'],
      ['Jira (.json)', 'board.json'], ['Taiga (.json)', 'board.json'],
      ['Microsoft Planner (.xlsx)', 'planner.xlsx'],
      ['Teamwork.com (.xlsx)', 'teamwork.xlsx'],
      ['Businessmap (.xlsx)', 'businessmap.xlsx'],
      ['monday.com (.xlsx)', 'monday.xlsx'],
      ['Wrike (.xlsx)', 'wrike.xlsx'], ['Wrike workflow (.json)', 'board.json'],
      ['Vikunja (.zip)', 'vikunja.zip'],
    ]) {
      const outlinePending = page.waitForEvent('download');
      await formats.getByRole('link', { name: label, exact: true }).click();
      const outline = await outlinePending;
      expect(await outline.failure()).toBeNull();
      expect(outline.suggestedFilename()).toBe(filename);
    }
    await page.locator('.pop-over').getByRole('link', { name: 'WeKan JSON', exact: true }).press('Escape');
    await page.locator('.js-open-swimlane-menu').first().click();
    await page.locator('.pop-over .js-export-swimlane').click();
    const scopedPending = page.waitForEvent('download');
    await page.locator('.pop-over').getByRole('link', { name: 'WeKan JSON', exact: true }).click();
    const scoped = await scopedPending;
    expect(await scoped.failure()).toBeNull();
    const scopedChunks = [];
    for await (const chunk of await scoped.createReadStream()) scopedChunks.push(chunk);
    const scopedBoard = JSON.parse(Buffer.concat(scopedChunks).toString('utf8'));
    expect(scopedBoard.swimlanes).toHaveLength(1);
    expect(scopedBoard.users.find(entry => entry._id === user.id).username).toMatch(/^user\d+$/);
    await page.goto(`/b/${board.boardId}/${board.slug}?view=time`);
    await page.locator('.time-view [data-local-popup="time-export"]').click();
    const timePending = page.waitForEvent('download');
    await page.locator('.pop-over').getByRole('link', { name: 'Excel', exact: true }).click();
    const time = await timePending;
    expect(await time.failure()).toBeNull();
    expect(time.suggestedFilename()).toBe('time.xlsx');
    const rulesUrl = `/b/${board.boardId}/${board.slug}/rules/export?format=wrike`;
    const workflow = await page.request.get(rulesUrl);
    expect(workflow.ok()).toBe(true);
    expect(workflow.headers()['content-disposition']).toContain('wrike-workflow.json');
    expect((await workflow.json()).data[0]).toHaveProperty('customStatuses');
    const username = db.findOne('users', { _id: user.id }).username;
    const ruleId = `${board.boardId}-export-rule`;
    const triggerId = `${ruleId}-trigger`;
    const actionId = `${ruleId}-action`;
    try {
      db.insertOne('triggers', { _id: triggerId, boardId: board.boardId, activityType: 'createCard', userId: user.id });
      db.insertOne('actions', { _id: actionId, boardId: board.boardId, actionType: 'addAssignee', username });
      db.insertOne('rules', {
        _id: ruleId, boardId: board.boardId, title: `Assign @${username}`, triggerId, actionId,
      });
      const json = await page.request.get(rulesUrl.replace('format=wrike', 'format=json'));
      expect(json.ok()).toBe(true);
      expect(json.headers()['content-disposition']).toContain('wekan-rules.json');
      const [rule] = (await json.json()).rules;
      const alias = rule.action.username;
      expect(alias).toMatch(/^user\d+$/);
      expect(rule.title).toBe(`Assign @${alias}`);
      expect(rule.trigger.userId).toBe(alias);
      const csv = await page.request.get(rulesUrl.replace('format=wrike', 'format=csv'));
      expect(csv.ok()).toBe(true);
      expect(csv.headers()['content-disposition']).toContain('wekan-rules.csv');
      expect(await csv.text()).toContain(rule.title);
    } finally {
      db.deleteOne('rules', { _id: ruleId });
      db.deleteOne('actions', { _id: actionId });
      db.deleteOne('triggers', { _id: triggerId });
    }
    await page.goto('/allboards');
    const bulkMenu = page.locator('.js-export-all-boards');
    await bulkMenu.locator('summary').click();
    const bulkPending = page.waitForEvent('download');
    await bulkMenu.getByRole('link', { name: 'WeKan JSON (.zip)', exact: true }).click();
    const bulk = await bulkPending;
    expect(await bulk.failure()).toBeNull();
    expect(bulk.suggestedFilename()).toBe('wekan-boards-wekan.zip');
  } finally {
    db.updateOne('settings', { _id: settings._id }, original === undefined
      ? { $unset: { anonymizeExportUsers: '' } } : { $set: { anonymizeExportUsers: original } });
  }
});

test('Focalboard imports map creators, assignees and comment authors', async ({ page, user }) => {
  test.skip(!process.env.WELITE_TEST_RESULTS, 'WeLite import mapping');
  await loginWithToken(page, user.id, user.token);
  await page.goto('/import/focalboard');
  await expect(page.locator('.js-import-members-mode[data-mode="map"]')).toBeVisible();
  const archive = [
    { type: 'board', data: { id: 'source-board', title: 'Mapped Focalboard', cardProperties: [
      { id: 'owner', name: 'Owner', type: 'person' },
      { id: 'team', name: 'Team', type: 'multiPerson' },
    ] } },
    { type: 'block', data: { id: 'source-card', parentId: 'source-board', type: 'card',
      title: 'Assigned card', createdBy: 'creator', fields: { properties: {
        owner: 'assignee', team: ['assignee', 'creator'],
      } } } },
    { type: 'block', data: { id: 'source-comment', parentId: 'source-card', type: 'comment',
      title: 'Mapped comment', createdBy: 'commenter' } },
  ].map(row => JSON.stringify(row)).join('\n');
  const preview = await page.evaluate(archive => window.Meteor.callAsync(
    'importBoard', archive, {}, 'focalboard', { membersMode: 'map', previewPeople: true },
  ), archive);
  expect(Object.keys(preview.people).sort()).toEqual(['assignee', 'commenter', 'creator']);
  const username = db.findOne('users', { _id: user.id }).username;
  const peopleMapping = Object.fromEntries(Object.values(preview.people).map(id => [id, username]));
  await page.evaluate(({ archive, peopleMapping }) => window.Meteor.callAsync(
    'importBoard', archive, {}, 'focalboard', { membersMode: 'map', peopleMapping },
  ), { archive, peopleMapping });
  const imported = db.findOne('boards', { title: 'Mapped Focalboard' });
  const card = db.findOne('cards', { boardId: imported._id, title: 'Assigned card' });
  expect(card.userId).toBe(user.id);
  expect(card.assignees).toEqual([user.id]);
  expect(db.findOne('card_comments', { cardId: card._id }).userId).toBe(user.id);
});

test('CSV column import maps source people to existing accounts', async ({ page, user }) => {
  test.skip(!process.env.WELITE_TEST_RESULTS, 'WeLite import mapping');
  await loginWithToken(page, user.id, user.token);
  await page.goto('/import/csv');
  await page.locator('#import-textarea').fill('Title,List,Owner,Assignees\nMapped CSV card,Doing,source-owner,source-assignee');
  await page.locator('.js-external-board-import [type="submit"]').first().click();
  const mapping = page.locator('.js-csv-mapping');
  await mapping.locator('#csv-map-title').selectOption('0');
  await mapping.locator('#csv-map-list').selectOption('1');
  await mapping.locator('#csv-map-owner').selectOption('2');
  await mapping.locator('#csv-map-assignees').selectOption('3');
  await mapping.locator('.js-csv-people-mode').selectOption('map');
  await mapping.locator('.js-csv-mapping-import').click();
  const fields = mapping.locator('.js-csv-people-fields');
  await expect(fields.locator('input')).toHaveCount(2);
  const username = db.findOne('users', { _id: user.id }).username;
  await fields.getByLabel('source-owner').fill(username);
  await mapping.locator('#csv-map-assignees').selectOption('');
  await expect(fields.locator('input')).toHaveCount(0);
  await mapping.locator('#csv-map-assignees').selectOption('3');
  await mapping.locator('.js-csv-mapping-import').click();
  await expect(fields.locator('input')).toHaveCount(2);
  await expect(fields.getByLabel('source-owner')).toHaveValue('');
  await fields.getByLabel('source-owner').fill(username);
  await fields.getByLabel('source-assignee').fill(username);
  await mapping.locator('.js-csv-mapping-import').click();
  await expect(page.locator('.board-wrapper')).toBeVisible();
  const card = db.findOne('cards', { title: 'Mapped CSV card' });
  expect(card.userId).toBe(user.id);
  expect(card.assignees).toEqual([user.id]);
});

test('Excel column import maps the same source person across sheets', async ({ page, user }) => {
  test.skip(!process.env.WELITE_TEST_RESULTS, 'WeLite import mapping');
  const ExcelJS = require('../../../node_modules/@wekanteam/exceljs');
  const workbook = new ExcelJS.Workbook();
  for (const [sheet, owner, assignee] of [
    ['Mapped Excel first', 'source-owner', 'source-assignee'],
    ['Mapped Excel second', 'source-assignee', 'source-owner,second-only'],
  ]) {
    const rows = workbook.addWorksheet(sheet);
    rows.addRow(['Title', 'List', 'Owner', 'Assignees']);
    rows.addRow([sheet, 'Doing', owner, assignee]);
  }
  await loginWithToken(page, user.id, user.token);
  await page.goto('/import/excel');
  await page.locator('.js-import-file').setInputFiles({
    name: 'people.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: Buffer.from(await workbook.xlsx.writeBuffer()),
  });
  await page.locator('.js-external-board-import [type="submit"]').first().click();
  const mapping = page.locator('.js-csv-mapping');
  await mapping.locator('#csv-map-title').selectOption('0');
  await mapping.locator('#csv-map-list').selectOption('1');
  await mapping.locator('#csv-map-owner').selectOption('2');
  await mapping.locator('#csv-map-assignees').selectOption('3');
  await mapping.locator('.js-csv-people-mode').selectOption('map');
  await mapping.locator('.js-csv-mapping-import').click();
  const fields = mapping.locator('.js-csv-people-fields');
  await expect(fields.locator('input')).toHaveCount(3);
  const username = db.findOne('users', { _id: user.id }).username;
  await fields.getByLabel('source-owner').fill(username);
  await fields.getByLabel('source-assignee').fill(username);
  await fields.getByLabel('second-only').fill('missing-workbook-account');
  await mapping.locator('.js-csv-mapping-import').click();
  await expect(mapping.locator('.js-csv-mapping-error')).toBeVisible();
  expect(db.findOne('boards', { title: 'Mapped Excel first' })).toBeFalsy();
  expect(db.findOne('boards', { title: 'Mapped Excel second' })).toBeFalsy();
  await fields.getByLabel('source-owner').fill(username);
  await fields.getByLabel('source-assignee').fill(username);
  await fields.getByLabel('second-only').fill(username);
  await mapping.locator('.js-csv-mapping-import').click();
  await expect(page.locator('.board-wrapper')).toBeVisible();
  for (const title of ['Mapped Excel first', 'Mapped Excel second']) {
    const card = db.findOne('cards', { title });
    expect(card.userId).toBe(user.id);
    expect(card.assignees).toEqual([user.id]);
  }
});

for (const mode of ['placeholder', 'me']) {
  test(`Excel imports repeated participants across sheets in ${mode} mode`, async ({ page, user }) => {
    test.skip(!process.env.WELITE_TEST_RESULTS, 'WeLite import mapping');
    const ExcelJS = require('../../../node_modules/@wekanteam/exceljs');
    const workbook = new ExcelJS.Workbook();
    const titles = [`Excel ${mode} first`, `Excel ${mode} second`];
    const sourceName = 'Repeated Excel participant';
    for (const title of titles) {
      const sheet = workbook.addWorksheet(title);
      sheet.addRow(['Title', 'List', 'Owner', 'Assignees']);
      sheet.addRow([title, 'Doing', sourceName, sourceName]);
    }
    await loginWithToken(page, user.id, user.token);
    await page.goto('/import/excel');
    await page.locator('.js-import-file').setInputFiles({
      name: 'placeholders.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: Buffer.from(await workbook.xlsx.writeBuffer()),
    });
    await page.locator('.js-external-board-import [type="submit"]').first().click();
    const mapping = page.locator('.js-csv-mapping');
    for (const [field, index] of [['title', '0'], ['list', '1'], ['owner', '2'], ['assignees', '3']]) {
      await mapping.locator(`#csv-map-${field}`).selectOption(index);
    }
    await mapping.locator('.js-csv-people-mode').selectOption(mode);
    await mapping.locator('.js-csv-mapping-import').click();
    await expect(page.locator('.board-wrapper')).toBeVisible();

    const usernames = new Set();
    for (const title of titles) {
      const card = db.findOne('cards', { title });
      expect(card.assignees).toEqual([card.userId]);
      const person = db.findOne('users', { _id: card.userId });
      if (mode === 'me') {
        expect(card.userId).toBe(user.id);
      } else {
        expect(person.loginDisabled).toBe(true);
        expect(person.profile.fullname).toBe(sourceName);
      }
      usernames.add(person.username);
    }
    expect(usernames.size).toBe(mode === 'me' ? 1 : 2);
  });
}

test('Board View order is saved by drag and keyboard and appears in navigation', async ({ boardPage: page, board, user }) => {
  test.skip(!process.env.WELITE_TEST_RESULTS, 'WeLite board views');
  const open = name => page.evaluate(popup => {
    Popup.close();
    Popup.open(popup)({ currentTarget: document.body, target: document.body, preventDefault() {}, stopPropagation() {} });
  }, name);
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.showDesktopDragHandles': false } });
  try {
    await page.reload();
    await open('boardViewSettings');
    const rows = page.locator('.js-board-view-sortable .js-board-view-row');
    const label = rows.locator('.board-view-drag-label').getByText('Calendar', { exact: true });
    const from = await label.boundingBox();
    const to = await rows.first().boundingBox();
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + 2, { steps: 12 });
    await page.mouse.up();
    const order = () => db.findOne('boards', { _id: board.boardId }).boardViewOrder || [];
    await expect.poll(() => order()[0]).toBe('board-view-cal');
    await page.reload();
    await open('boardViewSettings');
    await expect(rows.first()).toHaveAttribute('data-view', 'board-view-cal');
    await label.focus();
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => order()[1]).toBe('board-view-cal');
    await page.reload();
    await page.locator('.js-toggle-board-view').click();
    await expect(page.locator('.pop-over .js-board-view-entry').nth(1)).toHaveClass(/js-open-cal-view/);
    await page.locator('.pop-over .js-open-table-view').click();
    const table = page.locator('.table-view-table');
    await expect(table).toBeVisible();
    const card = db.find('cards', { boardId: board.boardId })[0];
    const cardLink = table.getByRole('link', { name: card.title, exact: true });
    await expect(cardLink).toBeVisible();
    await expect(cardLink).toHaveAttribute('href', new RegExp(card._id + '\\?view=table(?:&|$)'));
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.showDesktopDragHandles': true } });
    await page.reload();
    await open('boardViewSettings');
    await expect(rows.locator('a.board-view-order-handle')).toHaveCount(await rows.count());
  } finally {
    db.updateOne('users', { _id: user.id }, { $unset: { 'profile.showDesktopDragHandles': '' } });
  }
});

test('Table view searches, sorts, and pages through active cards', async ({ page, user }) => {
  test.skip(!process.env.WELITE_TEST_RESULTS, 'WeLite board views');
  const titles = Array.from({ length: 28 }, (_, i) => `Table card ${String(i + 1).padStart(2, '0')}`);
  const board = db.seedBoard({ ownerId: user.id, title: 'Searchable Table', listCount: 2, cardTitlesPerList: [titles] });
  try {
    await loginWithToken(page, user.id, user.token);
    const card = db.findOne('cards', { boardId: board.boardId, title: 'Table card 17' });
    const username = db.findOne('users', { _id: user.id }).username;
    db.updateOne('boards', { _id: board.boardId }, { $set: { labels: [
      { _id: 'tbltag', name: 'Table label', color: 'blue' },
    ] } });
    db.updateOne('cards', { _id: card._id }, { $set: {
      members: [user.id], assignees: [user.id], labelIds: ['tbltag'],
    } });
    await page.goto(`/b/${board.boardId}/${board.slug}?view=table`);
    const table = page.locator('.table-view');
    const rows = table.locator('tbody tr');
    await expect(rows).toHaveCount(25);
    await expect(table.locator('.table-view-page-info')).toHaveText('1 / 2');
    await table.getByRole('link', { name: 'Next', exact: true }).click();
    await expect(rows).toHaveCount(3);
    await expect(table.locator('.table-view-page-info')).toHaveText('2 / 2');
    await page.goto(`/b/${board.boardId}/${board.slug}?view=table&tablePage=99999`);
    await expect(rows).toHaveCount(3);
    await expect(table.locator('.table-view-page-info')).toHaveText('2 / 2');
    await table.getByRole('link', { name: 'Previous', exact: true }).click();
    await expect(rows).toHaveCount(25);
    const sort = table.getByRole('columnheader', { name: 'Title' }).getByRole('link');
    await sort.click();
    await expect(rows.first()).toContainText('Table card 01');
    await sort.click();
    await expect(rows.first()).toContainText('Table card 28');
    await table.getByRole('searchbox').fill('TABLE card 17');
    await table.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Table card 17');
    await expect(rows.first().locator('td').nth(5)).toHaveText(username);
    await expect(rows.first().locator('td').nth(6)).toHaveText(username);
    await expect(rows.first().locator('td').nth(7)).toHaveText('Table label');
    await table.getByRole('searchbox').fill('Table label');
    await table.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Table card 17');
    const wrap = table.locator('.js-table-view-toggle-card-title-wrap');
    await wrap.click();
    await expect(wrap).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expect(wrap).toHaveAttribute('aria-pressed', 'true');
    const group = table.locator('.js-table-view-toggle-swimlane-groups');
    await group.click();
    await expect(table.locator('.table-view-swimlane-group th')).toHaveCount(1);
    await expect(table.locator('tbody tr:not(.table-view-swimlane-group)')).toHaveCount(1);
    await table.getByRole('link', { name: 'Table card 17', exact: true }).click();
    await expect(page).toHaveURL(/tableSearch=Table(?:%20|\+)label/);
    await expect(page).toHaveURL(/tableSort=0/);
    await expect(page).toHaveURL(/tableDirection=desc/);
    await expect(page).toHaveURL(/tableGroup=1/);
    await expect(page).toHaveURL(/tablePage=1/);
    await page.locator('.js-close-card-details').click();
    await expect(page.locator('.js-card-details')).toHaveCount(0);
    await expect(page).toHaveURL(/tableSearch=Table(?:%20|\+)label/);
    await expect(page).toHaveURL(/tableSort=0/);
    await expect(page).toHaveURL(/tableDirection=desc/);
    await expect(page).toHaveURL(/tableGroup=1/);
    await expect(page).toHaveURL(/tablePage=1/);
    await expect(table.locator('tbody tr:not(.table-view-swimlane-group)')).toHaveCount(1);
    const tableUrl = `/b/${board.boardId}/${board.slug}?view=table`;
    await page.goto(tableUrl);
    await expect(table.locator('.table-view-swimlane-group')).toHaveCount(1);
    await group.click();
    await expect(table.locator('.table-view-swimlane-group')).toHaveCount(0);
    await page.goto(tableUrl);
    await expect(table.locator('.table-view-swimlane-group')).toHaveCount(0);
    const addCard = table.locator('.js-table-view-add-card');
    await addCard.locator('[name="title"]').fill('New Table card');
    const list = await addCard.locator('[name="listId"]').inputValue();
    const swimlane = await addCard.locator('[name="swimlaneId"]').inputValue();
    await addCard.getByRole('button', { name: 'Add Card', exact: false }).click();
    await expect(page).toHaveURL(/view=table/);
    await expect.poll(() => db.findOne('cards', { boardId: board.boardId, title: 'New Table card' }))
      .toMatchObject({ listId: list, swimlaneId: swimlane });
    const destinationLane = `${board.boardId}-table-destination`;
    db.insertOne('swimlanes', {
      _id: destinationLane, boardId: board.boardId, title: 'Destination lane', sort: 12, archived: false,
    });
    const destination = board.listIds.find(id => id !== card.listId);
    db.updateOne('lists', { _id: destination }, { $set: { swimlaneId: destinationLane } });
    await page.goto(tableUrl + '&tableSearch=Table%20card%2001&tableSort=0&tableDirection=desc&tableGroup=1');
    const firstRow = table.locator('tbody tr').filter({ hasText: 'Table card 01' });
    await firstRow.locator('summary').click();
    const move = firstRow.locator('.js-table-view-move-card');
    const moveList = move.locator('[name="listId"]');
    const destinationOption = moveList.locator(`option[value="${destination}"]`);
    await expect.poll(() => destinationOption.evaluate(option => option.disabled)).toBe(true);
    await move.locator('[name="swimlaneId"]').selectOption(destinationLane);
    await expect(moveList).toHaveValue(destination);
    await move.getByRole('button', { name: 'Move', exact: true }).click();
    await expect(page).toHaveURL(/view=table/);
    await expect(page).toHaveURL(/tableSearch=Table(?:%20|\+)card(?:%20|\+)01/);
    await expect(page).toHaveURL(/tableSort=0/);
    await expect(page).toHaveURL(/tableDirection=desc/);
    await expect(page).toHaveURL(/tableGroup=1/);
    await expect(table.locator('.table-view-swimlane-group')).toHaveText('Destination lane');
    await expect.poll(() => db.findOne('cards', { boardId: board.boardId, title: 'Table card 01' }))
      .toMatchObject({ listId: destination, swimlaneId: destinationLane });
  } finally {
    db.cleanup({ boardIds: [board.boardId] });
  }
});
