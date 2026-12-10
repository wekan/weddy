'use strict';
// "People in the file" (models/lib/importMembersMode.js): for every import
// source, the people named in the file become existing users chosen in the
// map-members step, placeholder users keeping their names, or the person
// importing. ClickUp is a source of the generalized importer, whose people the
// page reads through the server's parser (importBoard with previewPeople).
const { test, expect } = require('../fixtures');
const db = require('../helpers/db');
const { navigateInApp } = require('../helpers/auth');
const { waitForImportedBoard } = require('../helpers/import');

const csv = person => `Task Name,Status,Assignees\nPeople card,to do,[${person}]\n`;
const peopleOf = card => [...(card.members || []), ...(card.assignees || [])];

async function fillClickUp(page, person) {
  await navigateInApp(page, '/import/clickup');
  await page.locator('#import-textarea').fill(csv(person));
}

async function chooseMode(page, mode) {
  await page.locator(`.js-import-members-mode[data-mode="${mode}"]`).click();
  await expect(page.locator(`.js-import-members-mode[data-mode="${mode}"] .materialCheckBox`)).toHaveClass(/is-checked/);
}

for (const language of ['st', 'co', 'sw', 'mt', 'en', 'zu', 'zu-ZA', 'xh', 'pap', 'eo', 'fi', 'sv', 'nb', 'da', 'it', 'de', 'de-AT', 'de-CH', 'de_DE', 'fr', 'fr-FR', 'fr-BE', 'fr-CA', 'fr-CH', 'es', 'es-AR', 'es-CL', 'es-CO', 'es-LA', 'es-MX', 'es-PE', 'es-PY', 'es_CO', 'pt', 'pt-BR', 'pt-PT', 'pt_PT', 'nl', 'nl-NL', 'pl', 'pl-PL', 'cs', 'cs-CZ', 'sk', 'hu', 'ro', 'ro-RO', 'tr', 'uk', 'uk-UA', 'ru', 'ru_RU', 'ru-UA', 'ja', 'ja-JP', 'ja-HI', 'ko', 'ko-KR', 'id', 'ms', 'ms-MY', 'el', 'el-GR', 'ca', 'ca_ES', 'ca@valencia', 'gl', 'gl-ES', 'eu', 'vi', 'vi-VN', 'hr', 'sr', 'sl', 'sl_SI', 'bg', 'mk', 'lv', 'sq', 'bs', 'is', 'be', 'af', 'af_ZA', 'et-EE', 'fa', 'fa-IR', 'he', 'he-IL', 'ar', 'ar-DZ', 'ar-EG', 'cmn', 'zh', 'zh-CN', 'zh-GB', 'zh-Hans', 'zh_SG', 'zh-Hant', 'zh-TW', 'zh-HK', 'hi', 'hi-IN', 'gu-IN']) {
test(`Make them all me: every person becomes the person importing in ${language}`, async ({ loggedInPage: page, user }) => {
  await page.evaluate(language => Meteor.callAsync('setLanguage', language), language === 'ja-HI' ? 'ja-Hira' : language === 'ca@valencia' ? 'ca-valencia' : language === 'zh_SG' ? 'zh-SG' : language);
  const strings = require(`../../../imports/i18n/data/${language}.i18n.json`);
  const person = `me-mode-${Date.now()}`;
  let boardId;
  try {
    await fillClickUp(page, person);
    await expect(page.locator('.js-import-members-mode[data-mode="me"]')).toContainText(strings['import-members-mode-me']);
    await chooseMode(page, 'me');
    await page.locator('#import-textarea').press('Tab');
    await page.locator('form input[type="submit"]').first().click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const [card] = db.find('cards', { boardId });
    expect(peopleOf(card)).toContain(user.id);
    expect(db.find('users', { importUsernames: person })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    await page.evaluate(() => Session.set('importMembersMode', 'map'));
  }
});

}

test('Placeholder users keep the original person, inactive and unable to log in', async ({ loggedInPage: page }) => {
  const person = `placeholder-${Date.now()}`;
  let boardId;
  try {
    await fillClickUp(page, person);
    await chooseMode(page, 'placeholder');
    await page.locator('.js-import-without-mapping').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const [placeholder] = db.find('users', { importUsernames: person });
    expect(placeholder).toBeTruthy();
    // Unable to log in; "inactive" is its board membership below. The users
    // schema has no isActive, so the field is not stored on the account (nor
    // on Trello's placeholders, which write it too).
    expect(placeholder.loginDisabled).toBe(true);
    expect(placeholder.username).toBe(person);
    const [card] = db.find('cards', { boardId });
    expect(peopleOf(card)).toContain(placeholder._id);
    const member = db.findOne('boards', { _id: boardId }).members.find(m => m.userId === placeholder._id);
    expect(member).toMatchObject({ isActive: false, isAdmin: false });
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: person });
  }
});

test('Choose existing users: the file\'s people are listed to map; one left unmapped becomes a placeholder', async ({ loggedInPage: page, user }) => {
  const person = `mapped-${Date.now()}`;
  const selected = `selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/clickup');
    await page.locator('#import-textarea').fill(`Task Name,Status,Assignees\nPeople card,to do,"[${person}, ${selected}]"\n`);
    await chooseMode(page, 'map');
    await page.locator('form input[type="submit"]').first().click();
    // The map-members step lists the person the server's parser found.
    await expect(page.locator('.mapping-item .username', { hasText: person })).toBeVisible({ timeout: 15_000 });
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    expect(db.find('users', { importUsernames: person })).toHaveLength(1);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
    expect(peopleOf(db.findOne('cards', { boardId }))).toContain(user.id);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: person });
  }
});

test('GitLab assignees can be imported as the current user', async ({ loggedInPage: page, user }) => {
  const person = `gitlab-assignee-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/gitlab');
    await page.locator('#import-textarea').fill(JSON.stringify([{
      id: 1, iid: 1, title: 'Imported GitLab issue', state: 'opened',
      assignees: [{ id: 19, username: person }],
    }]));
    await chooseMode(page, 'me');
    await page.locator('.js-import-without-mapping').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Imported GitLab issue' }))).toContain(user.id);
    expect(db.find('users', { importUsernames: person })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: person });
  }
});

test('GitLab import maps an existing account and keeps an unmapped placeholder', async ({ loggedInPage: page, user }) => {
  const unmapped = `gitlab-unmapped-${Date.now()}`;
  const selected = `gitlab-selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/gitlab');
    await page.locator('#import-textarea').fill(JSON.stringify([{
      id: 1, iid: 1, title: 'Mapped GitLab issue', state: 'opened',
      assignees: [{ id: 19, username: unmapped }, { id: 20, username: selected }],
    }]));
    await chooseMode(page, 'map');
    await page.locator('form').filter({ has: page.locator('#import-textarea') }).locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    const card = db.findOne('cards', { boardId, title: 'Mapped GitLab issue' });
    expect(peopleOf(card)).toEqual(expect.arrayContaining([user.id, placeholder._id]));
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});

for (const source of ['github', 'gitea', 'forgejo']) {
test(`${source} import maps an existing account and keeps an unmapped placeholder`, async ({ loggedInPage: page, user }) => {
  const unmapped = `${source}-unmapped-${Date.now()}`;
  const selected = `${source}-selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, `/import/${source}`);
    await page.locator('#import-textarea').fill(JSON.stringify([{
      id: 1, iid: 1, title: `Mapped ${source} issue`, state: 'open',
      assignees: [{ id: 19, login: unmapped }, { id: 20, login: selected }],
    }]));
    await chooseMode(page, 'map');
    await page.locator('form').filter({ has: page.locator('#import-textarea') }).locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    const card = db.findOne('cards', { boardId, title: `Mapped ${source} issue` });
    expect(peopleOf(card)).toEqual(expect.arrayContaining([user.id, placeholder._id]));
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});
}

test('Asana import maps existing assignees and preserves unmapped people', async ({ loggedInPage: page, user }) => {
  const unmapped = `asana-unmapped-${Date.now()}`;
  const selected = `asana-selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/asana');
    await page.locator('#import-textarea').fill(JSON.stringify({ data: [
      { gid: '1', name: 'Selected task', assignee: { gid: '20', name: selected } },
      { gid: '2', name: 'Unmapped task', assignee: { gid: '19', name: unmapped } },
    ] }));
    await chooseMode(page, 'map');
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Selected task' }))).toContain(user.id);
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Unmapped task' }))).toContain(placeholder._id);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});

test('OpenProject import maps existing assignees and preserves unmapped people', async ({ loggedInPage: page, user }) => {
  const unmapped = `openproject-unmapped-${Date.now()}`;
  const selected = `openproject-selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/openproject');
    await page.locator('#import-textarea').fill(JSON.stringify({ _embedded: { elements: [
      { id: 1, subject: 'Selected task', _links: { assignee: { href: '/api/v3/users/20', title: selected } } },
      { id: 2, subject: 'Unmapped task', _links: { responsible: { href: '/api/v3/users/19', title: unmapped } } },
    ] } }));
    await chooseMode(page, 'map');
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Selected task' }))).toContain(user.id);
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Unmapped task' }))).toContain(placeholder._id);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});

test('Kanboard import maps owners and preserves unmapped comment authors', async ({ loggedInPage: page, user }) => {
  const unmapped = `kanboard-unmapped-${Date.now()}`;
  const selected = `kanboard-selected-${Date.now()}`;
  let boardId;
  try {
    const numericOwner = '362831';
    await navigateInApp(page, '/import/kanboard');
    await page.locator('#import-textarea').fill(JSON.stringify({
      board: { name: 'Kanboard people' },
      columns: [{ id: 1, title: 'New' }],
      tasks: [{ id: 1, title: 'Selected task', column_id: 1, owner_username: selected,
        comments: [{ name: unmapped, comment: 'Imported comment' }],
      }, { id: 2, title: 'Numeric owner task', column_id: 1, owner_id: Number(numericOwner) }],
    }));
    await chooseMode(page, 'map');
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.mapping-item').filter({ hasText: numericOwner }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    const card = db.findOne('cards', { boardId, title: 'Selected task' });
    expect(peopleOf(card)).toContain(user.id);
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Numeric owner task' }))).toContain(user.id);
    expect(db.findOne('card_comments', { cardId: card._id, text: 'Imported comment' }))
      .toMatchObject({ userId: placeholder._id });
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});

for (const [format, payload] of [
  ['flat JSON', (selected, unmapped) => ({ title: 'Zenkit people', items: [
    { id: '1', title: 'Selected task', assignee: { email: selected } },
    { id: '2', title: 'Unmapped task', assignees: [{ name: unmapped }] },
  ] })],
  ['API JSON', (selected, unmapped) => ({ list: { name: 'Zenkit people' }, elements: [
    { uuid: 'title', elementcategory: 1, isPrimary: true },
    { uuid: 'people', elementcategory: 14, name: 'Assignees' },
  ], entries: [
    { uuid: '1', displayString: 'Selected task', title_text: 'Selected task', people_persons_sort: [{ displayname: selected }] },
    { uuid: '2', displayString: 'Unmapped task', title_text: 'Unmapped task', people_persons_sort: [{ displayname: unmapped }] },
  ] })],
]) {
test(`Zenkit ${format} import maps existing assignees and preserves unmapped people`, async ({ loggedInPage: page, user }) => {
  const unmapped = `zenkit-unmapped-${Date.now()}`;
  const selected = `zenkit-selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/zenkit');
    await page.locator('#import-textarea').fill(JSON.stringify(payload(selected, unmapped)));
    await chooseMode(page, 'map');
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Selected task' }))).toContain(user.id);
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Unmapped task' }))).toContain(placeholder._id);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});
}

test('Taiga import maps existing assignees and preserves unmapped people', async ({ loggedInPage: page, user }) => {
  const unmapped = `taiga-unmapped-${Date.now()}`;
  const selected = `taiga-selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/taiga');
    await page.locator('#import-textarea').fill(JSON.stringify({ name: 'Taiga people', user_stories: [
      { ref: 1, subject: 'Selected task', status: 'New', assigned_to: selected },
      { ref: 2, subject: 'Unmapped task', status: 'New', assigned_users: [unmapped] },
    ] }));
    await chooseMode(page, 'map');
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Selected task' }))).toContain(user.id);
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Unmapped task' }))).toContain(placeholder._id);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});

test('Linear CSV import maps existing assignees and preserves unmapped people', async ({ loggedInPage: page, user }) => {
  const unmapped = `linear-unmapped-${Date.now()}`;
  const selected = `linear-selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/linear');
    await page.locator('#import-textarea').fill('ID,Title,Status,Assignee\n' +
      `ENG-1,Selected task,New,${selected}\nENG-2,Unmapped task,New,${unmapped}\n`);
    await chooseMode(page, 'map');
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Selected task' }))).toContain(user.id);
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Unmapped task' }))).toContain(placeholder._id);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});

test('Microsoft Planner XLSX import maps existing assignees and preserves unmapped people', async ({ loggedInPage: page, user }) => {
  const unmapped = `planner-unmapped-${Date.now()}`;
  const selected = `planner-selected-${Date.now()}`;
  let boardId;
  try {
    const Excel = require('@wekanteam/exceljs');
    const workbook = new Excel.Workbook();
    workbook.addWorksheet('Tasks').addRows([
      ['Task Name', 'Bucket Name', 'Assigned To'],
      ['Selected task', 'New', selected],
      ['Unmapped task', 'New', unmapped],
    ]);
    await navigateInApp(page, '/import/planner');
    await page.locator('form').filter({ has: page.locator('#import-textarea') }).locator('input[type="file"]').setInputFiles({
      name: 'people.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: Buffer.from(await workbook.xlsx.writeBuffer()),
    });
    await chooseMode(page, 'map');
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Selected task' }))).toContain(user.id);
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Unmapped task' }))).toContain(placeholder._id);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});

for (const [source, format, rows] of [
  ['monday', 'monday.com', (selected, unmapped) => [
    ['People board'], ['Name', 'Status', 'Person'],
    ['Selected task', 'New', selected], ['Unmapped task', 'New', unmapped],
  ]],
  ['teamwork', 'Teamwork', (selected, unmapped) => [
    ['Tasklist', 'Task', 'Assign to'],
    ['New', 'Selected task', selected], ['New', 'Unmapped task', unmapped],
  ]],
  ['wrike', 'Wrike', (selected, unmapped) => [
    ['Key', 'Title', 'Status', 'Assigned To'],
    ['1', 'Selected task', 'New', `${selected} <selected@example.com>, <${unmapped}>`],
    ['2', 'Unmapped task', 'New', `<${unmapped}>`],
  ]],
  ['businessmap', 'Businessmap', (selected, unmapped) => [
    ['Card ID', 'Title', 'Column', 'Owner', 'Co-Owners'],
    ['1', 'Selected task', 'New', selected, unmapped],
    ['2', 'Unmapped task', 'New', unmapped],
  ]],
]) {
test(`${format} XLSX import maps existing assignees and preserves unmapped people`, async ({ loggedInPage: page, user }) => {
  const unmapped = `${source}-unmapped-${Date.now()}`;
  const selected = `${source}-selected-${Date.now()}`;
  let boardId;
  try {
    const Excel = require('@wekanteam/exceljs');
    const workbook = new Excel.Workbook();
    workbook.addWorksheet('Tasks').addRows(rows(selected, unmapped));
    await navigateInApp(page, '/import/' + source);
    await page.locator('form').filter({ has: page.locator('#import-textarea') }).locator('input[type="file"]').setInputFiles({
      name: 'people.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: Buffer.from(await workbook.xlsx.writeBuffer()),
    });
    await chooseMode(page, 'map');
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    const selectedPeople = peopleOf(db.findOne('cards', { boardId, title: 'Selected task' }));
    expect(selectedPeople).toContain(user.id);
    if (['wrike', 'businessmap'].includes(source)) expect(selectedPeople).toContain(placeholder._id);
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Unmapped task' }))).toContain(placeholder._id);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});
}

for (const [source, format, csvText] of [
  ['todoist', 'Todoist', (selected, unmapped) =>
    `TYPE,CONTENT,RESPONSIBLE
task,Selected task,${selected}
task,Unmapped task,${unmapped}
`],
  ['meistertask', 'MeisterTask', (selected, unmapped) =>
    `id,name,section,assignee
1,Selected task,New,${selected}
2,Unmapped task,New,${unmapped}
`],
  ['pivotal', 'Pivotal Tracker', (selected, unmapped) =>
    `Id,Title,Current State,Owned By
1,Selected task,started,${selected}
2,Unmapped task,started,${unmapped}
`],
  ['redmine', 'Redmine', (selected, unmapped) =>
    `#,Subject,Status,Assignee
1,Selected task,New,${selected}
2,Unmapped task,New,${unmapped}
`],
  ['quire', 'Quire', (selected, unmapped) =>
    `ID,Name,Status,Assignee
1,Selected task,New,${selected}
2,Unmapped task,New,${unmapped}
`],
]) {
test(`${format} CSV import maps existing assignees and preserves unmapped people`, async ({ loggedInPage: page, user }) => {
  const unmapped = `${source}-unmapped-${Date.now()}`;
  const selected = `${source}-selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/' + source);
    await page.locator('#import-textarea').fill(csvText(selected, unmapped));
    await chooseMode(page, 'map');
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Selected task' }))).toContain(user.id);
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Unmapped task' }))).toContain(placeholder._id);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});
}

for (const [source, format, csvText] of [
  ['mslists', 'Microsoft Lists', (selected, unmapped) =>
    `Title,Progress,Assigned to
Selected task,New,1;#${selected}
Unmapped task,New,2;#${unmapped}
`],
  ['azuredevops', 'Azure DevOps Boards', (selected, unmapped) =>
    `ID,Title,State,Assigned To
1,Selected task,New,${selected} <selected@example.com>
2,Unmapped task,New,${unmapped} <unmapped@example.com>
`],
]) {
test(`${format} CSV import maps existing assignees and preserves unmapped people`, async ({ loggedInPage: page, user }) => {
  const unmapped = `${source}-unmapped-${Date.now()}`;
  const selected = `${source}-selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/' + source);
    await page.locator('form').filter({ has: page.locator('#import-textarea') }).locator('input[type="file"]').setInputFiles({
      name: 'people.csv', mimeType: 'text/csv', buffer: Buffer.from(csvText(selected, unmapped)),
    });
    await chooseMode(page, 'map');
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Selected task' }))).toContain(user.id);
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Unmapped task' }))).toContain(placeholder._id);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});
}

test('Deck import maps existing assignees and preserves unmapped people', async ({ loggedInPage: page, user }) => {
  const unmapped = `deck-unmapped-${Date.now()}`;
  const selected = `deck-selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/deck');
    await page.locator('#import-textarea').fill(JSON.stringify({ title: 'Deck import', stacks: [{ id: 1, title: 'To do', cards: [
      { id: 1, title: 'Selected task', assignedUsers: [{ participant: { uid: selected, displayname: selected } }] },
      { id: 2, title: 'Unmapped task', assignedUsers: [{ participant: { uid: unmapped, displayname: unmapped } }] },
    ] }] }));
    await chooseMode(page, 'map');
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Selected task' }))).toContain(user.id);
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Unmapped task' }))).toContain(placeholder._id);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});

test('Jira import maps existing assignees and preserves unmapped people', async ({ loggedInPage: page, user }) => {
  const unmapped = `jira-unmapped-${Date.now()}`;
  const selected = `jira-selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/jira');
    await page.locator('#import-textarea').fill(JSON.stringify({ issues: [
      { id: '1', key: 'TEST-1', fields: { summary: 'Selected task', assignee: { accountId: selected } } },
      { id: '2', key: 'TEST-2', fields: { summary: 'Unmapped task', assignee: { accountId: unmapped } } },
    ] }));
    await chooseMode(page, 'map');
    await page.locator('.js-import-part-toggle[data-field="scrum"]').uncheck();
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    const cards = db.find('cards', { boardId });
    expect(peopleOf(cards.find(card => card.title.endsWith('Selected task')))).toContain(user.id);
    expect(peopleOf(cards.find(card => card.title.endsWith('Unmapped task')))).toContain(placeholder._id);
    expect(cards.every(card => !card.scrum)).toBe(true);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});

test('Plane import maps existing assignees and preserves unmapped people', async ({ loggedInPage: page, user }) => {
  const unmapped = `plane-unmapped-${Date.now()}`;
  const selected = `plane-selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/plane');
    await page.locator('#import-textarea').fill(JSON.stringify([
      { id: '1', name: 'Selected task', assignees: [selected] },
      { id: '2', name: 'Unmapped task', assignees: [unmapped] },
    ]));
    await chooseMode(page, 'map');
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Selected task' }))).toContain(user.id);
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Unmapped task' }))).toContain(placeholder._id);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});

for (const format of ['CSV', 'ZIP', 'XLSX']) {
test(`Plane ${format} upload maps existing assignees and preserves unmapped people`, async ({ loggedInPage: page, user }) => {
  const unmapped = `plane-unmapped-${Date.now()}`;
  const selected = `plane-selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/plane');
    const input = page.locator('form').filter({ has: page.locator('#import-textarea') }).locator('input[type="file"]');
    const rows = [
      ['identifier', 'name', 'state_name', 'assignees'],
      ['TEST-1', 'Selected task', 'Todo', JSON.stringify([selected])],
      ['TEST-2', 'Unmapped task', 'Todo', JSON.stringify([unmapped])],
    ];
    const csv = Buffer.from(rows.map(row => row.map(cell => '"' + cell.replaceAll('"', '""') + '"').join(',')).join('\n'));
    let buffer = csv;
    if (format === 'ZIP') {
      const { zipSync } = require('fflate');
      buffer = Buffer.from(zipSync({ 'people.csv': csv }));
    } else if (format === 'XLSX') {
      const Excel = require('@wekanteam/exceljs');
      const workbook = new Excel.Workbook();
      workbook.addWorksheet('Issues').addRows([
        rows[0], [...rows[1].slice(0, 3), selected], [...rows[2].slice(0, 3), unmapped],
      ]);
      buffer = Buffer.from(await workbook.xlsx.writeBuffer());
    }
    await input.setInputFiles({ name: 'people.' + format.toLowerCase(), mimeType: 'application/octet-stream', buffer });
    await chooseMode(page, 'map');
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Selected task' }))).toContain(user.id);
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Unmapped task' }))).toContain(placeholder._id);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});
}

for (const format of ['JSON', 'ZIP']) {
test(`Vikunja ${format} upload maps existing assignees and preserves unmapped people`, async ({ loggedInPage: page, user }) => {
  const unmapped = `vikunja-unmapped-${Date.now()}`;
  const selected = `vikunja-selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/vikunja');
    const input = page.locator('form').filter({ has: page.locator('#import-textarea') }).locator('input[type="file"]');
    const payload = JSON.stringify([{ id: 1, title: 'Vikunja people', tasks: [
      { id: 1, title: 'Selected task', assignees: [{ username: selected }] },
      { id: 2, title: 'Unmapped task', assignees: [{ username: unmapped }] },
    ] }]);
    let buffer = Buffer.from(payload);
    if (format === 'ZIP') {
      const { zipSync } = require('fflate');
      buffer = Buffer.from(zipSync({
        'data.json': buffer, 'filters.json': Buffer.from('[]'), VERSION: Buffer.from('v1.0.0'),
      }));
    }
    await input.setInputFiles({ name: 'people.' + format.toLowerCase(), mimeType: 'application/octet-stream', buffer });
    await chooseMode(page, 'map');
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Selected task' }))).toContain(user.id);
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Unmapped task' }))).toContain(placeholder._id);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});
}

for (const format of ['CSV', 'ZIP']) {
test(`Notion ${format} upload maps existing assignees and preserves unmapped people`, async ({ loggedInPage: page, user }) => {
  const unmapped = `notion-unmapped-${Date.now()}`;
  const selected = `notion-selected-${Date.now()}`;
  let boardId;
  try {
    await navigateInApp(page, '/import/notion');
    const input = page.locator('form').filter({ has: page.locator('#import-textarea') }).locator('input[type="file"]');
    const payload = `Name,Status,Assigned to
Selected task,New,${selected}
Unmapped task,New,${unmapped}
`;
    let buffer = Buffer.from(payload);
    if (format === 'ZIP') {
      const { zipSync } = require('fflate');
      buffer = Buffer.from(zipSync({ 'People 1a2b3c4d5e6f47a8b9c0d1e2f3a4b5c6_all.csv': buffer }));
    }
    await input.setInputFiles({ name: 'people.' + format.toLowerCase(), mimeType: 'application/octet-stream', buffer });
    await chooseMode(page, 'map');
    const form = page.locator('form').filter({ has: page.locator('#import-textarea') });
    await form.locator(':is(input, button)[type="submit"]:not([name="skipMapping"])').first().click();
    await expect(page.locator('.mapping-item .username', { hasText: unmapped })).toBeVisible();
    await page.locator('.mapping-item').filter({ hasText: selected }).locator('input[type="text"]').fill(user.username);
    await page.locator('.map-members form input[type="submit"]').click();
    await waitForImportedBoard(page);
    boardId = page.url().match(/\/b\/([^/]+)/)[1];
    const placeholder = db.findOne('users', { importUsernames: unmapped });
    expect(placeholder).toMatchObject({ loginDisabled: true });
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Selected task' }))).toContain(user.id);
    expect(peopleOf(db.findOne('cards', { boardId, title: 'Unmapped task' }))).toContain(placeholder._id);
    expect(db.find('users', { importUsernames: selected })).toHaveLength(0);
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
    db.deleteMany('users', { importUsernames: { $in: [unmapped, selected] } });
  }
});
}

test('Trello JSON API honors current-user and placeholder people modes', async ({ request, user, user2 }) => {
  const account = db.findOne('users', { _id: user2.id });
  const title = 'Trello people ' + db.uniqueSuffix();
  const board = {
    name: title,
    members: [{ id: 'person', username: account.username, fullName: title }],
    lists: [{ id: 'list', name: 'New' }],
    cards: [{ id: 'card', idList: 'list', name: 'Task', idMembers: ['person'] }],
  };
  const boardIds = [], placeholders = [];
  try {
    for (const membersMode of ['me', 'placeholder']) {
      const response = await request.post('/import-trello', {
        headers: { Authorization: `Bearer ${user.token}` },
        data: { board, membersMode },
      });
      expect(response.status()).toBe(200);
      const { boardIds: imported } = await response.json();
      boardIds.push(...imported);
      const [person] = peopleOf(db.findOne('cards', { boardId: imported[0], title: 'Task' }));
      if (membersMode === 'me') {
        expect(person).toBe(user.id);
      } else {
        expect(person).toBeTruthy();
        expect(person).not.toBe(account._id);
        expect(person).not.toBe(user.id);
        placeholders.push(person);
        expect(db.findOne('users', { _id: person })).toMatchObject({ loginDisabled: true });
      }
    }
  } finally {
    if (boardIds.length) db.cleanup({ boardIds });
    if (placeholders.length) db.deleteMany('users', { _id: { $in: placeholders } });
  }
});

for (const [format, mode] of [['JSON', 'me'], ['ZIP', 'placeholder']]) {
  test(`Trello ${format} browser import honors ${mode} people mode`, async ({ loggedInPage: page, user, user2 }) => {
    const title = 'Trello person ' + db.uniqueSuffix();
    const board = JSON.stringify({
      name: title,
      members: [{ id: 'person', username: db.findOne('users', { _id: user2.id }).username, fullName: title }],
      lists: [{ id: 'list', name: 'New' }],
      cards: [{ id: 'card', idList: 'list', name: 'Task', idMembers: ['person'] }],
    });
    let boardId, placeholder;
    try {
      await navigateInApp(page, '/import/trello');
      if (format === 'ZIP') {
        const { zipSync } = require('fflate');
        await page.locator('.js-import-zip-file').setInputFiles({
          name: 'board.zip', mimeType: 'application/zip',
          buffer: Buffer.from(zipSync({ 'board.json': Buffer.from(board) })),
        });
      } else {
        await page.locator('#import-textarea').fill(board);
      }
      await chooseMode(page, mode);
      await page.locator('.js-import-without-mapping').click();
      await waitForImportedBoard(page);
      boardId = page.url().match(/\/b\/([^/]+)/)[1];
      const [person] = peopleOf(db.findOne('cards', { boardId, title: 'Task' }));
      if (mode === 'me') {
        expect(person).toBe(user.id);
      } else {
        expect(person).toBeTruthy();
        expect(person).not.toBe(user2.id);
        expect(person).not.toBe(user.id);
        placeholder = person;
        expect(db.findOne('users', { _id: placeholder })).toMatchObject({ loginDisabled: true });
      }
    } finally {
      if (boardId) db.cleanup({ boardIds: [boardId] });
      if (placeholder) db.deleteMany('users', { _id: placeholder });
    }
  });
}
