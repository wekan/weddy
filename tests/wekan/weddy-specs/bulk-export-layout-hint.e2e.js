'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { navigateInApp } = require('../tests/playwright/helpers/auth');

for (const language of ['ht', 'mg', 'ga', 'gd', 'ig']) {
  test('Bulk export explains workbook and ZIP layouts in ' + language, async ({ boardPage: page }) => {
    const words = require('../imports/i18n/data/' + language + '.i18n.json');
    await page.evaluate(locale => Meteor.callAsync('setLanguage', locale), language);
    await navigateInApp(page, '/');
    const control = page.locator('.js-export-all-boards');
    if (!(await control.isVisible())) await page.locator('.js-toggle-page-sidebar').first().click();
    const inline = control.locator('summary');
    if (await inline.count()) await inline.click();
    else await control.click();
    await expect(page.getByText(words['export-all-boards-hint'], { exact: true })).toBeVisible();
    await expect(page.locator('.export-all-boards-format').filter({ hasText: 'Excel' })).toBeVisible();
  });
}

test('All Boards export links deliver one workbook and one file per board in the ZIP', async ({ loggedInPage: page, user, user2 }) => {
  const db = require('../tests/playwright/helpers/db');
  const { unzipSync, strFromU8 } = require('fflate');
  const ExcelJS = require('../node_modules/@wekanteam/exceljs');
  const titles = ['Workbook Alpha', 'Workbook Beta'];
  const boards = titles.map(title => db.seedBoard({ ownerId: user.id, title }));
  const sharedTitle = 'Shared Workbook';
  const shared = db.seedBoard({ ownerId: user2.id, title: sharedTitle });
  db.updateOne('boards', { _id: shared.boardId }, {
    $set: { permission: 'private' },
    $push: { members: { userId: user.id, isActive: true, isAdmin: true } },
  });
  const memberTitle = 'Member Workbook';
  const member = db.seedBoard({ ownerId: user2.id, title: memberTitle });
  db.updateOne('boards', { _id: member.boardId }, {
    $set: { permission: 'private' },
    $push: { members: { userId: user.id, isActive: true, isAdmin: false } },
  });
  const expectedTitles = [...titles, sharedTitle, memberTitle].sort();
  const assignedTitle = 'Assigned Cards Only';
  const assigned = db.seedBoard({ ownerId: user2.id, title: assignedTitle });
  db.updateOne('boards', { _id: assigned.boardId }, {
    $set: { permission: 'private' },
    $push: { members: { userId: user.id, isActive: true, isAdmin: false, isReadAssignedOnly: true } },
  });
  const restrictedTitle = 'Restricted Workbook';
  const restricted = db.seedBoard({ ownerId: user2.id, title: restrictedTitle });
  db.updateOne('boards', { _id: restricted.boardId }, {
    $push: { members: { userId: user.id, isActive: true, isAdmin: false } },
  });
  const fieldId = db.uid('admin-only');
  db.insertOne('customFields', {
    _id: fieldId, boardIds: [restricted.boardId], name: 'Restricted budget',
    type: 'text', settings: {}, adminOnly: true,
  });
  const sharedFieldId = db.uid('shared-admin-only');
  db.insertOne('customFields', {
    _id: sharedFieldId, boardIds: [shared.boardId], name: 'Board admin notes',
    type: 'text', settings: {}, adminOnly: true,
  });
  const privateTitle = 'Private Workbook';
  const foreign = db.seedBoard({ ownerId: user2.id, title: privateTitle });
  db.updateOne('boards', { _id: foreign.boardId }, { $set: { permission: 'private' } });
  try {
    await navigateInApp(page, '/');
    const control = page.locator('.js-export-all-boards');
    if (!(await control.isVisible())) await page.locator('.js-toggle-page-sidebar').first().click();
    const inline = control.locator('summary');
    if (await inline.count()) await inline.click();
    else await control.click();

    async function download(format) {
      const link = page.locator('.export-all-boards-format').filter({ hasText: format });
      const [file] = await Promise.all([page.waitForEvent('download'), link.click()]);
      const stream = await file.createReadStream();
      const chunks = [];
      for await (const chunk of stream) chunks.push(chunk);
      return Buffer.concat(chunks);
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await download('Excel'));
    expect(workbook.worksheets.map(sheet => sheet.name).filter(name => expectedTitles.includes(name)).sort())
      .toEqual(expectedTitles);
    expect(workbook.getWorksheet(privateTitle)).toBeUndefined();
    expect(workbook.getWorksheet(assignedTitle)).toBeUndefined();
    expect(workbook.getWorksheet(restrictedTitle)).toBeUndefined();

    const archive = unzipSync(await download('Markdown'));
    const markdown = Object.entries(archive).filter(([filename]) => filename.endsWith('.md')).map(([, bytes]) => strFromU8(bytes));
    for (const title of [privateTitle, assignedTitle, restrictedTitle]) {
      expect(markdown.some(text => text.startsWith('# ' + title + '\n'))).toBe(false);
    }
    expect(strFromU8(archive['skipped.txt'])).toContain(assignedTitle);
    expect(strFromU8(archive['skipped.txt'])).toContain(restrictedTitle);
    for (const title of expectedTitles) {
      const entries = markdown.filter(text => text.startsWith('# ' + title + '\n'));
      expect(entries).toHaveLength(1);
    }
  } finally {
    db.deleteMany('customFields', { _id: { $in: [fieldId, sharedFieldId] } });
    db.cleanup({ boardIds: [...boards, shared, member, assigned, restricted, foreign].map(board => board.boardId) });
  }
});

test('Disabling exports hides the bulk menu and refuses both download formats', { tag: '@site-wide' }, async ({ boardPage: page }) => {
  const db = require('../tests/playwright/helpers/db');
  const settings = db.findOne('settings', {});
  try {
    db.updateOne('settings', { _id: settings._id }, { $set: { disableAllExport: true } });
    await navigateInApp(page, '/');
    await expect(page.locator('.js-export-all-boards')).toHaveCount(0);
    for (const format of ['excel', 'markdown']) {
      const result = await page.request.get('/api/export-all-boards/' + format);
      expect(result.status()).toBe(403);
    }
  } finally {
    db.updateOne('settings', { _id: settings._id }, settings.disableAllExport === undefined
      ? { $unset: { disableAllExport: '' } }
      : { $set: { disableAllExport: settings.disableAllExport } });
  }
});

test('Bulk export returns no download when the selected board is assigned-only', async ({ boardPage: page, board, user }) => {
  const db = require('../tests/playwright/helpers/db');
  const selector = { _id: board.boardId };
  const { members } = db.findOne('boards', selector);
  db.updateOne('boards', selector, { $set: { members: members.map(member =>
    member.userId === user.id ? { ...member, isAdmin: false, isReadAssignedOnly: true } : member,
  ) } });
  try {
    for (const format of ['excel', 'markdown']) {
      const response = await page.request.get('/api/export-all-boards/' + format, {
        params: { boardIds: board.boardId, download: '1' },
      });
      expect(response.status()).toBe(404);
      expect(response.headers()['content-disposition']).toBeUndefined();
      const body = await response.json();
      expect(body).toMatchObject({
        error: 'No board to export',
        skipped: [expect.stringContaining('(' + board.boardId + '): ')],
      });
    }
  } finally {
    db.updateOne('boards', selector, { $set: { members } });
  }
});

test('Bulk export does not identify an inaccessible requested board', async ({ loggedInPage: page, user2 }) => {
  const db = require('../tests/playwright/helpers/db');
  const title = db.uid('Private export board');
  const board = db.seedBoard({ ownerId: user2.id, title });
  try {
    db.updateOne('boards', { _id: board.boardId }, { $set: { permission: 'private' } });
    for (const format of ['excel', 'markdown']) {
      const response = await page.request.get('/api/export-all-boards/' + format, {
        params: { boardIds: board.boardId, download: '1' },
      });
      expect(response.status()).toBe(404);
      expect(response.headers()['content-disposition']).toBeUndefined();
      const body = await response.json();
      expect(body).toMatchObject({ error: 'No board to export', skipped: [] });
      expect(JSON.stringify(body)).not.toContain(title);
    }
  } finally {
    db.cleanup({ boardIds: [board.boardId] });
  }
});

test('Bulk export includes a repeated board selection only once', async ({ boardPage: page, board }) => {
  const db = require('../tests/playwright/helpers/db');
  const { unzipSync, strFromU8 } = require('fflate');
  const ExcelJS = require('../node_modules/@wekanteam/exceljs');
  const { title } = db.findOne('boards', { _id: board.boardId });
  const params = { boardIds: [board.boardId, ' ' + board.boardId, board.boardId].join(',') };

  const excel = await page.request.get('/api/export-all-boards/excel', { params });
  expect(excel.status()).toBe(200);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await excel.body());
  expect(workbook.worksheets.map(sheet => sheet.name)).toEqual([title]);

  const markdown = await page.request.get('/api/export-all-boards/markdown', { params });
  expect(markdown.status()).toBe(200);
  const archive = unzipSync(new Uint8Array(await markdown.body()));
  expect(Object.keys(archive)).toHaveLength(1);
  expect(strFromU8(Object.values(archive)[0])).toContain('# ' + title);
});

test('Bulk Excel export gives colliding board titles distinct sheets', async ({ loggedInPage: page, user }) => {
  const db = require('../tests/playwright/helpers/db');
  const ExcelJS = require('../node_modules/@wekanteam/exceljs');
  const prefix = 'x'.repeat(31);
  const emojiPrefix = '📋'.repeat(15);
  const titles = ['Release Notes', 'release notes', prefix + ' one', prefix + ' two',
    emojiPrefix + '📋 A', emojiPrefix + '📋 B'];
  const boards = titles.map(title => db.seedBoard({ ownerId: user.id, title }));
  try {
    const response = await page.request.get('/api/export-all-boards/excel', {
      params: { boardIds: boards.map(board => board.boardId).join(',') },
    });
    expect(response.status()).toBe(200);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await response.body());
    const names = workbook.worksheets.map(sheet => sheet.name.toLowerCase());
    expect(names.every(name => name.length <= 31)).toBe(true);
    expect(names.sort()).toEqual([
      'release notes', 'release notes (2)', prefix.slice(0, 27) + ' (2)', prefix,
      emojiPrefix, '📋'.repeat(13) + ' (2)',
    ].sort());
  } finally {
    db.cleanup({ boardIds: boards.map(board => board.boardId) });
  }
});
