'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const { navigateInApp } = require('../tests/playwright/helpers/auth');
const strings = require('../imports/i18n/data/co.i18n.json');

test('Corsican Trello import explains board ZIP archives', async ({ loggedInPage: page }) => {
  await page.evaluate(() => Meteor.callAsync('setLanguage', 'co'));
  await navigateInApp(page, '/import/trello');
  const instructions = page.locator('label[for="import-textarea"]');
  await expect(instructions).toContainText(strings['import-board-instruction-trello']);
  await expect(instructions).toContainText(strings['import-board-instruction-about-errors']);
  await expect(page.locator('#import-textarea')).toBeEmpty();
  await expect(page.locator('.js-trello-import-archive-hint')).toHaveText(strings['import-trello-zip-file-hint']);
  await expect(page.getByLabel(strings['import-trello-json-file'], { exact: true })).toHaveAttribute('accept', '.json,application/json');
  await expect(page.getByLabel(strings['import-trello-zip-file'], { exact: true })).toHaveAttribute('accept', '.zip,application/zip');
});

for (const [input, action] of [
  ['pasted JSON', 'skip'], ['JSON upload', 'skip'], ['ZIP upload', 'skip'],
  ['JSON upload', 'map'], ['JSON upload', 'skip after preview'],
]) {
  const titlePrefix = action === 'map' ? 'Trello import maps a member from ' :
    action === 'skip after preview' ? 'Trello import discards preview mapping when skipping ' :
      'Trello import without mapping preserves member names from ';
  test(titlePrefix + input, async ({ loggedInPage: page, user }) => {
    const db = require('../tests/playwright/helpers/db');
    const source = require('../tests/fixtures/import-formats/trello.json');
    const username = db.uid('trelloperson');
    const title = db.uid('trelloboard');
    const memberId = '65a000000000000000000005';
    const board = {
      ...source, name: title,
      members: [{ id: memberId, username, fullName: 'Imported Person' }],
      memberships: [{ idMember: memberId, memberType: 'normal' }],
      cards: [{ ...source.cards[0], idMembers: [memberId], attachments: [], idChecklists: [] }],
      checklists: [],
    };
    try {
      await page.evaluate(() => Meteor.callAsync('setLanguage', 'co'));
      await navigateInApp(page, '/import/trello');
      const json = JSON.stringify(board);
      if (input === 'ZIP upload') {
        const { zipSync, strToU8 } = require('fflate');
        await page.locator('.js-import-zip-file').setInputFiles({
          name: 'trello.zip', mimeType: 'application/zip',
          buffer: Buffer.from(zipSync({ 'board.json': strToU8(json) })),
        });
      } else if (input === 'JSON upload') {
        await page.locator('#import-file').setInputFiles({
          name: 'board.json', mimeType: 'application/json', buffer: Buffer.from(json),
        });
      } else {
        await page.locator('#import-textarea').fill(json);
      }
      if (action !== 'skip') {
        await page.locator('.js-trello-people').click();
        const mapping = page.getByRole('textbox', { name: 'Imported Person', exact: true });
        await expect(page.locator('.js-trello-mapping-fields')).toContainText('Imported Person');
        await mapping.fill(user.username);
      }
      if (action === 'map') {
        await page.locator('form[data-trello-mapping] button[type="submit"]').first().click();
      } else {
        const skip = page.locator('.js-trello-skip-mapping');
        await expect(skip).toHaveText(strings['import-without-mapping-members']);
        await skip.click();
      }
      await expect.poll(() => db.findOne('boards', { title })?._id).toBeTruthy();
      const imported = db.findOne('boards', { title });
      const card = db.findOne('cards', { boardId: imported._id });
      expect(card.members).toHaveLength(1);
      if (action === 'map') expect(card.members).toEqual([user.id]);
      else {
        expect(card.members[0]).not.toBe(user.id);
        expect(db.findOne('users', { _id: card.members[0] }).profile.fullname).toBe('Imported Person');
      }
    } finally {
      const imported = db.findOne('boards', { title });
      if (imported) {
        const card = db.findOne('cards', { boardId: imported._id });
        db.cleanup({ boardIds: [imported._id] });
        if (card?.members?.[0] && card.members[0] !== user.id) db.deleteMany('users', { _id: card.members[0] });
      }
    }
  });
}

test('Switching Trello import sources discards previous mapping fields', async ({ loggedInPage: page }) => {
  const { zipSync, strToU8 } = require('fflate');
  const source = require('../tests/fixtures/import-formats/trello.json');
  function boardWithMember(name) {
    return JSON.stringify({
      ...source,
      members: [{ id: 'member1', username: 'testperson', fullName: name }],
      memberships: [{ idMember: 'member1', memberType: 'normal' }],
      cards: [{ ...source.cards[0], idMembers: ['member1'] }],
    });
  }

  await navigateInApp(page, '/import/trello');
  const zip = page.locator('#import-zip-file');
  const file = page.locator('#import-file');
  const text = page.locator('#import-textarea');
  const preview = page.locator('.js-trello-people');
  const fields = page.locator('.js-trello-mapping-fields');
  await zip.setInputFiles({
    name: 'board.zip', mimeType: 'application/zip',
    buffer: Buffer.from(zipSync({ 'board.json': strToU8(boardWithMember('ZIP Member')) })),
  });
  await preview.click();
  await expect(fields.getByRole('textbox', { name: 'ZIP Member' })).toBeVisible();

  await file.setInputFiles({
    name: 'board.json', mimeType: 'application/json',
    buffer: Buffer.from(boardWithMember('JSON Member')),
  });
  await expect(zip).toBeEmpty();
  await expect(fields).toBeHidden();
  await preview.click();
  await expect(fields.getByRole('textbox', { name: 'JSON Member' })).toBeVisible();
  await expect(fields).not.toContainText('ZIP Member');

  await text.fill(boardWithMember('Pasted Member'));
  await expect(file).toBeEmpty();
  await expect(fields).toBeHidden();
  await preview.click();
  await expect(fields.getByRole('textbox', { name: 'Pasted Member' })).toBeVisible();
  await expect(fields).not.toContainText('JSON Member');
});

test('An outdated Trello preview cannot display errors after a source change', async ({ loggedInPage: page }) => {
  await navigateInApp(page, '/import/trello');
  const text = page.locator('#import-textarea');
  const preview = page.locator('.js-trello-people');
  const warning = page.locator('.js-trello-mapping-error');

  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let started;
  const pending = new Promise(resolve => { started = resolve; });
  await page.route(/preview=1/, async route => {
    started();
    await gate;
    await route.fulfill({ status: 400, json: { error: 'Old preview failed' } });
  });

  await text.fill('{"name":"old"}');
  await preview.click();
  await pending;
  try {
    await text.fill('{"name":"new"}');
    await expect(preview).toBeEnabled();
  } finally {
    release();
  }
  await page.waitForLoadState('networkidle');
  await expect(warning).toBeHidden();
});

test('A late Trello preview cannot replace the current member list', async ({ loggedInPage: page }) => {
  await navigateInApp(page, '/import/trello');
  const text = page.locator('#import-textarea');
  const preview = page.locator('.js-trello-people');
  const fields = page.locator('.js-trello-mapping-fields');

  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let started;
  const pending = new Promise(resolve => { started = resolve; });
  let requests = 0;
  await page.route(/preview=1/, async route => {
    const isOld = ++requests === 1;
    if (isOld) {
      started();
      await gate;
    }
    await route.fulfill({
      json: { people: [{ id: isOld ? 'old' : 'new', name: isOld ? 'Old Member' : 'New Member' }] },
    });
  });
  const oldResponse = page.waitForResponse(response => response.url().includes('preview=1') &&
    response.request().postData().includes('old board'));
  await text.fill('{"name":"old board"}');
  await preview.click();
  await pending;
  try {
    await text.fill('{"name":"new board"}');
    await preview.click();
    await expect(fields.getByRole('textbox', { name: 'New Member' })).toBeVisible();
  } finally {
    release();
  }
  await (await oldResponse).finished();
  await page.waitForLoadState('networkidle');
  await expect(fields.getByRole('textbox', { name: 'New Member' })).toBeVisible();
  await expect(fields.getByRole('textbox', { name: 'Old Member' })).toHaveCount(0);
});

for (const action of ['skip mapping', 'default import', 'mapped import']) {
  test('Trello ZIP ' + action + ' imports every board in the archive', async ({ loggedInPage: page, user }) => {
    const db = require('../tests/playwright/helpers/db');
    const source = require('../tests/fixtures/import-formats/trello.json');
    const { zipSync, strToU8 } = require('fflate');
    const documents = ['First', 'Second'].map(name => ({
      ...source,
      name: db.uid('trello-archive-' + name),
      members: [{ id: 'person', username: db.uid('trelloperson'), fullName: name + ' Person' }],
      memberships: [{ idMember: 'person', memberType: 'normal' }],
      cards: [{ ...source.cards[0], name: name + ' Card', idMembers: ['person'], attachments: [], idChecklists: [] }],
      checklists: [],
    }));

    try {
      await navigateInApp(page, '/import/trello');
      await page.locator('#import-zip-file').setInputFiles({
        name: 'boards.zip', mimeType: 'application/zip',
        buffer: Buffer.from(zipSync({
          ...Object.fromEntries(documents.map(doc => [doc.name + '.json', strToU8(JSON.stringify(doc))])),
          'export-metadata.json': strToU8(JSON.stringify({ name: 'Unrelated export metadata', version: 1 })),
        })),
      });
      if (action === 'mapped import') {
        await page.locator('.js-trello-people').click();
        await page.getByRole('textbox', { name: 'First Person', exact: true }).fill(user.username);
      }
      await page.locator(action === 'skip mapping' ? '.js-trello-skip-mapping' : '.js-import-without-mapping').click();
      const results = page.locator('.js-import-many-results');
      await expect(results).toBeVisible();
      await expect(results.locator('li a')).toHaveCount(documents.length);
      const links = [];
      for (const doc of documents) {
        await expect.poll(() => db.findOne('boards', { title: doc.name })?._id).toBeTruthy();
        const board = db.findOne('boards', { title: doc.name });
        const link = results.getByRole('link', { name: doc.name, exact: true });
        await expect(link).toHaveAttribute('href', new RegExp('/b/' + board._id + '/'));
        links.push(await link.getAttribute('href'));
        const card = db.findOne('cards', { boardId: board._id, title: doc.cards[0].name });
        expect(card.members).toHaveLength(1);
        if (action === 'mapped import') expect(card.members).toEqual([user.id]);
        else {
          expect(card.members[0]).not.toBe(user.id);
          expect(db.findOne('users', { _id: card.members[0] }).profile.fullname).toBe(doc.members[0].fullName);
        }
      }
      if (action === 'default import') {
        for (const [index, href] of links.entries()) {
          await page.goto(href);
          await expect(page.locator('.js-minicard').filter({ hasText: documents[index].cards[0].name })).toBeVisible();
        }
      }
    } finally {
      for (const doc of documents) {
        const board = db.findOne('boards', { title: doc.name });
        if (!board) continue;
        const card = db.findOne('cards', { boardId: board._id, title: doc.cards[0].name });
        db.cleanup({ boardIds: [board._id] });
        if (card?.members?.[0] && card.members[0] !== user.id) db.deleteMany('users', { _id: card.members[0] });
      }
    }
  });
}

test('A malformed board.json in a Trello ZIP leaves no partial import', async ({ loggedInPage: page }) => {
  const db = require('../tests/playwright/helpers/db');
  const source = require('../tests/fixtures/import-formats/trello.json');
  const { zipSync, strToU8 } = require('fflate');
  const title = db.uid('trello-atomic-import');
  try {
    await navigateInApp(page, '/import/trello');
    await page.locator('#import-zip-file').setInputFiles({
      name: 'boards.zip', mimeType: 'application/zip',
      buffer: Buffer.from(zipSync({
        '01-valid/board.json': strToU8(JSON.stringify({ ...source, name: title })),
        '02-invalid/board.json': strToU8(JSON.stringify({ name: 'Invalid board', lists: 'not an array' })),
      })),
    });
    await page.locator('.js-trello-skip-mapping').click();
    await expect(page.locator('.js-trello-mapping-error')).toBeVisible();
    expect(db.findOne('boards', { title })).toBeNull();
    await expect(page.locator('.js-import-many-results:visible')).toHaveCount(0);
  } finally {
    const imported = db.findOne('boards', { title });
    if (imported) db.cleanup({ boardIds: [imported._id] });
  }
});
