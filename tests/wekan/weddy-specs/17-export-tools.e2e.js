'use strict';
const { waitForImportedBoard } = require('../tests/playwright/helpers/import');
const { navigateInApp } = require('../tests/playwright/helpers/auth');
// WeKan's import-export-format-audit "every external export menu link returns
// text and refuses an unrelated user", on Weddy's Export pop-over: every other
// tool's export is offered, answers its file, and refuses a stranger. A text
// format carries the board's cards; a workbook and Vikunja's archive are zips.
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

const BINARY = ['planner', 'monday', 'wrike', 'teamwork', 'businessmap', 'vikunja'];

test('every other-tool export in the Export pop-over answers its file and refuses a stranger', async ({ boardPage: page, board, user2 }) => {
  const menu = page.locator('.board-sidebar .js-open-board-menu');
  if (!(await menu.isVisible().catch(() => false))) await page.locator('.js-toggle-page-sidebar').first().click();
  await menu.click();
  await page.locator('.js-pop-over .js-export-board').click();
  const links = page.locator('.js-pop-over a[href*="/export/"]:not([href*="archived="]):not([href*="/export/csv"])');
  await expect(links.first()).toBeVisible();
  const formats = await links.evaluateAll(as => as.map(a => [
    new URL(a.href).pathname.split('/').pop(), a.getAttribute('href'),
  ]));
  expect(formats.length).toBeGreaterThanOrEqual(38);
  for (const [format, href] of formats) {
    await test.step(format, async () => {
      const response = await page.request.get(href);
      expect(response.status()).toBe(200);
      const body = await response.body();
      if (format === 'trellozip') {
        const archive = await require('jszip').loadAsync(body);
        const exported = JSON.parse(await archive.file('board.json').async('string'));
        expect(exported.cards.map(card => card.name)).toContain('Alpha Card');
      } else if (BINARY.includes(format)) expect(body.subarray(0, 2).toString()).toBe('PK');
      else if (format === 'wrikeworkflow') {
        const lists = db.find('lists', { boardId: board.boardId, archived: false }).map(l => l.title);
        expect(JSON.parse(body.toString()).data[0].customStatuses.map(s => s.name)).toEqual(expect.arrayContaining(lists));
      } else expect(body.toString()).toContain('Alpha Card');
      const stranger = new URL(href, page.url());
      stranger.searchParams.set('authToken', user2.token);
      expect([401, 403]).toContain((await page.request.get(stranger.toString())).status());
    });
  }
});

test('PDF reader extracts Japanese and supplementary characters from a card export', async ({ request, user, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  db.updateOne('cards', { _id: card._id }, { $set: { title: '日本語😀' } });
  const response = await request.get(
    `/api/boards/${board.boardId}/lists/${card.listId}/cards/${card._id}/exportPDF`,
    { headers: { Authorization: `Bearer ${user.token}` } },
  );
  expect(response.status()).toBe(200);
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const { dirname, join, sep } = require('node:path');
  const fontDirectory = join(dirname(require.resolve('pdfjs-dist/package.json')), 'standard_fonts') + sep;
  const loading = getDocument({
    data: new Uint8Array(await response.body()),
    standardFontDataUrl: fontDirectory,
    useSystemFonts: false,
  });
  try {
    const document = await loading.promise;
    const page = await document.getPage(1);
    const { items } = await page.getTextContent();
    expect(items.map(item => item.str).join('')).toContain('日本語😀');
  } finally {
    await loading.destroy();
  }
});

test('Taiga export includes dated sprints only when Scrum is selected', async ({ request, user, board }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const sprintId = 'taiga-' + boardId;
  const plannedStart = new Date('2026-10-01T00:00:00Z');
  const plannedEnd = new Date('2026-10-15T00:00:00Z');
  try {
    db.insertOne('scrumSprints', { _id: sprintId, boardId, name: 'October sprint', state: 'planned', plannedStart, plannedEnd });
    const otherCards = db.find('cards', { boardId }).filter(other => other._id !== card._id).slice(0, 2);
    expect(otherCards).toHaveLength(2);
    const omitted = [
      { _id: sprintId + '-cancelled', name: 'Cancelled sprint', state: 'cancelled', plannedStart, plannedEnd },
      { _id: sprintId + '-undated', name: 'Undated sprint', state: 'planned' },
      { _id: sprintId + '-reversed', name: 'Reversed sprint', state: 'planned', plannedStart: plannedEnd, plannedEnd: plannedStart },
    ];
    for (const [index, sprint] of omitted.entries()) {
      db.insertOne('scrumSprints', { ...sprint, boardId });
      if (index === 0) db.updateOne('cards', { _id: otherCards[index]._id }, { $set: { scrum: { sprintId: sprint._id } } });
    }
    const sameDayId = sprintId + '-same-day';
    db.insertOne('scrumSprints', {
      _id: sameDayId, boardId, name: 'Same day sprint', state: 'planned',
      provenance: { system: 'taiga', recordId: 'october-sprint' },
      plannedStart: new Date('2026-10-01T12:00:00Z'), plannedEnd: new Date('2026-10-01T23:59:00Z'),
    });
    db.updateOne('cards', { _id: otherCards[1]._id }, { $set: { scrum: { sprintId: sameDayId } } });
    db.updateOne('cards', { _id: card._id }, { $set: { scrum: { sprintId } } });
    const exportDump = async fields => {
      const response = await request.get(`/api/boards/${boardId}/export/taiga?fields=${fields}`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      expect(response.status()).toBe(200);
      return response.json();
    };
    const withScrum = await exportDump('scrum');
    expect(withScrum.is_backlog_activated).toBe(true);
    expect(withScrum.milestones).toHaveLength(2);
    expect(withScrum.milestones).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'October sprint', slug: 'october-sprint-2', estimated_start: '2026-10-01', estimated_finish: '2026-10-15', closed: false }),
      expect.objectContaining({ name: 'Same day sprint', slug: 'october-sprint', estimated_start: '2026-10-01', estimated_finish: '2026-10-01', closed: false }),
    ]));
    expect(withScrum.user_stories.find(story => story.subject === card.title).milestone).toBe('October sprint');
    expect(withScrum.user_stories.find(story => story.subject === otherCards[0].title).milestone).toBeNull();
    expect(withScrum.user_stories.find(story => story.subject === otherCards[1].title).milestone).toBe('Same day sprint');
    const scoped = await request.get(`/api/boards/${boardId}/export/taiga`, {
      headers: { Authorization: `Bearer ${user.token}` }, params: { fields: 'scrum', cardId: card._id },
    });
    expect(scoped.status()).toBe(200);
    const scopedDump = await scoped.json();
    expect(scopedDump.milestones).toEqual([
      expect.objectContaining({ name: 'October sprint', slug: 'october-sprint-2' }),
    ]);
    expect(scopedDump.user_stories).toEqual([
      expect.objectContaining({ subject: card.title, milestone: 'October sprint' }),
    ]);
    const noSprintCard = otherCards[0];
    const noMilestone = await request.get(`/api/boards/${boardId}/export/taiga`, {
      headers: { Authorization: `Bearer ${user.token}` }, params: { fields: 'scrum', cardId: noSprintCard._id },
    });
    expect(noMilestone.status()).toBe(200);
    expect(await noMilestone.json()).toMatchObject({
      is_backlog_activated: false,
      milestones: [],
      user_stories: [expect.objectContaining({ subject: noSprintCard.title, milestone: null })],
    });
    const withoutScrum = await exportDump('description');
    expect(withoutScrum.milestones).toEqual([]);
    expect(withoutScrum.user_stories.every(story => story.milestone === null)).toBe(true);
  } finally {
    db.deleteMany('scrumSprints', { boardId });
  }
});

test('All-board export reports a skipped multiline board title on one line', async ({ request, board, user }) => {
  const { unzipSync, strFromU8 } = require('../node_modules/fflate');
  const assignedOnly = db.seedBoard({ ownerId: user.id, title: 'Skipped\nboard\u2028example' });
  try {
    const member = db.findOne('boards', { _id: assignedOnly.boardId }).members.find(row => row.userId === user.id);
    db.updateOne('boards', { _id: assignedOnly.boardId }, { $set: { members: [
      { ...member, isAdmin: false, isReadAssignedOnly: true },
    ] } });
    const response = await request.get(`/api/export-all-boards/markdown?boardIds=${board.boardId},${assignedOnly.boardId}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status()).toBe(200);
    const files = unzipSync(new Uint8Array(await response.body()));
    expect(Object.keys(files)).toHaveLength(2);
    const report = strFromU8(files['skipped.txt']);
    expect(report.trim().split(/\r?\n|[\u2028\u2029]/)).toEqual([
      expect.stringContaining(`Skipped board example (${assignedOnly.boardId})`),
    ]);
  } finally {
    db.cleanup({ boardIds: [assignedOnly.boardId] });
  }
});

test('All-board export gives colliding board titles distinct ZIP filenames', async ({ request, user }) => {
  const { unzipSync, strFromU8 } = require('../node_modules/fflate');
  const first = db.seedBoard({ ownerId: user.id, title: 'Release: - notes' });
  const second = db.seedBoard({ ownerId: user.id, title: 'release notes' });
  try {
    const response = await request.get(`/api/export-all-boards/markdown?boardIds=${second.boardId},${first.boardId}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status()).toBe(200);
    const files = unzipSync(new Uint8Array(await response.body()));
    expect(Object.keys(files).sort()).toEqual(['Release-notes.md', 'release-notes-2.md']);
    expect(strFromU8(files['Release-notes.md'])).toContain('# Release: - notes');
    expect(strFromU8(files['release-notes-2.md'])).toContain('# release notes');
  } finally {
    db.cleanup({ boardIds: [first.boardId, second.boardId] });
  }
});

test('All-board Excel uses valid names for reserved and truncated titles', async ({ request, user }) => {
  const ExcelJS = require('../node_modules/@wekanteam/exceljs');
  const prefix = 'a'.repeat(30);
  const reserved = db.seedBoard({ ownerId: user.id, title: 'History' });
  const long = db.seedBoard({ ownerId: user.id, title: prefix + "'remainder" });
  try {
    const response = await request.get(`/api/export-all-boards/excel?boardIds=${reserved.boardId},${long.boardId}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status()).toBe(200);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await response.body());
    expect(book.worksheets.map(sheet => sheet.name).sort()).toEqual(['History (2)', prefix]);
  } finally {
    db.cleanup({ boardIds: [reserved.boardId, long.boardId] });
  }
});

test('Jira download includes mapped issue metadata and releases when Scrum is selected', async ({ request, board, user }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const release = 'jira-release-' + boardId;
  const unreleased = release + '-planned';
  const estimate = 'jira-estimate-' + boardId;
  const other = 'jira-other-' + boardId;
  try {
    db.insertOne('customFields', { _id: estimate, boardIds: [boardId], name: 'Estimate', type: 'number',
      settings: { jiraEstimateFieldId: 'customfield_90001', jiraEstimateUnit: 'hours' } });
    db.insertOne('customFields', { _id: other, boardIds: [boardId], name: 'Other', type: 'text' });
    db.insertOne('scrumReleases', { _id: release, boardId, name: 'Version 1', state: 'released',
      releasedAt: new Date('2026-10-10T00:00:00Z'), provenance: { system: 'jira', recordId: '10050' } });
    db.insertOne('scrumReleases', { _id: unreleased, boardId, name: 'Version 2', state: 'planned',
      plannedEnd: new Date('2026-11-10T00:00:00Z'), provenance: { system: 'jira', recordId: '10051' } });
    db.updateOne('boards', { _id: boardId }, { $push: { labels: { $each: [
      { _id: 'matching-version', name: 'version:Version 2', color: 'green' },
      { _id: 'legacy-version', name: 'version:Legacy', color: 'blue' },
    ] } } });
    db.updateOne('cards', { _id: card._id }, { $set: { scrum: { issueType: 'Bug', releaseIds: [unreleased, release] },
      labelIds: ['matching-version', 'legacy-version'],
      customFields: [{ _id: other, value: 'retained' }, { _id: estimate, value: 0 }] } });
    db.updateOne('lists', { _id: card.listId }, { $set: { scrum: { category: 'doing' } } });
    const exported = async fields => {
      const response = await request.get(`/api/boards/${boardId}/export/jira?fields=${fields}`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      expect(response.status()).toBe(200);
      return response.json();
    };
    const issue = document => document.issues.find(row => row.fields.summary === card.title).fields;
    const scrum = await exported('scrum');
    expect(scrum.wekanScrumMapping).toBeUndefined();
    expect(issue(scrum)).toMatchObject({
      issuetype: { name: 'Bug' },
      status: { statusCategory: { key: 'indeterminate' } },
      fixVersions: [
        { id: '10051', name: 'Version 2', released: false, releaseDate: '2026-11-10' },
        { id: '10050', name: 'Version 1', released: true, releaseDate: '2026-10-10' },
      ],
    });
    const withLabels = issue(await exported('scrum,labels'));
    expect(withLabels.fixVersions).toEqual(issue(scrum).fixVersions);
    expect(withLabels.labels).toEqual(['version:Legacy']);
    expect(issue(await exported('labels')).fixVersions).toEqual([
      { name: 'Version 2' }, { name: 'Legacy' },
    ]);
    const mapped = await exported('scrum,custom-fields');
    expect(mapped.wekanScrumMapping).toEqual({ estimateFieldId: 'customfield_90001', estimateUnit: 'hours' });
    expect(mapped.schema.customfield_90001.type).toBe('number');
    const otherKey = Object.keys(mapped.names).find(key => mapped.names[key] === 'Other');
    expect(otherKey).toBeDefined();
    expect(otherKey).not.toBe('customfield_90001');
    expect(issue(mapped)).toMatchObject({ customfield_90001: 0, [otherKey]: 'retained' });
    expect((await exported('custom-fields')).wekanScrumMapping).toBeUndefined();
    const excluded = issue(await exported('description'));
    expect(excluded.issuetype).toBeUndefined();
    expect(excluded.fixVersions).toBeUndefined();
    expect(excluded.status.statusCategory).toBeUndefined();
  } finally {
    db.deleteMany('customFields', { _id: { $in: [estimate, other] } });
    db.deleteMany('scrumReleases', { boardId });
  }
});

test('Taiga download includes typed custom attributes only when selected', async ({ request, board, user, loggedInPage: page }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const estimate = 'taiga-estimate-' + boardId;
  const points = 'taiga-points-' + boardId;
  const blocked = 'taiga-blocked-' + boardId;
  const client = 'taiga-client-' + boardId;
  const due = 'taiga-due-' + boardId;
  const ready = 'taiga-ready-' + boardId;
  let importedId;
  try {
    db.insertOne('customFields', { _id: estimate, boardIds: [boardId], name: 'Estimate', type: 'number', sort: 1 });
    db.insertOne('customFields', { _id: points, boardIds: [boardId], name: 'Story points', type: 'number', sort: 3 });
    db.insertOne('customFields', { _id: client, boardIds: [boardId], name: 'Client requirement', type: 'checkbox' });
    db.insertOne('customFields', { _id: due, boardIds: [boardId], name: 'Due date reason', type: 'text' });
    db.insertOne('customFields', { _id: ready, boardIds: [boardId], name: 'Ready', type: 'checkbox', sort: 2 });
    db.updateOne('cards', { _id: card._id }, {
      $set: { scrum: { backlogRank: 0 }, flow: { blocked: true, blockedReason: 'Waiting for review' }, customFields: [{ _id: estimate, value: 0 }, { _id: ready, value: false }, { _id: points, value: 0 },
        { _id: client, value: true }, { _id: due, value: 'Launch day' }] },
    });
    const exported = async fields => {
      const response = await request.get(`/api/boards/${boardId}/export/taiga?fields=${fields}`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      expect(response.status()).toBe(200);
      return response.json();
    };
    const story = dump => dump.user_stories.find(row => row.subject === card.title);
    const included = await exported('custom-fields');
    expect(story(included).custom_attributes_values).toEqual({ Estimate: 0, Ready: false });
    expect(included.userstorycustomattributes).toMatchObject([
      { name: 'Estimate', type: 'number', order: 1 },
      { name: 'Ready', type: 'checkbox', order: 2 },
    ]);
    expect(story(included)).toMatchObject({ client_requirement: true, due_date_reason: 'Launch day' });
    expect(story(included).role_points).toEqual([{ role: 'Team', points: '0' }]);
    expect(included.points).toMatchObject([{ name: '?', value: null }, { name: '0', value: 0 }]);
    expect(story(await exported('scrum')).backlog_order).toBe(0);
    const excluded = await exported('description');
    expect(story(excluded).backlog_order).toBe(story(excluded).ref);
    expect(story(excluded).role_points).toEqual([{ role: 'Team', points: '?' }]);
    expect(excluded.points).toMatchObject([{ name: '?', value: null }]);
    expect(story(excluded)).toMatchObject({ is_blocked: true, blocked_note: 'Waiting for review' });
    expect(story(excluded).custom_attributes_values).toEqual({});
    expect(excluded.userstorycustomattributes).toEqual([]);
    db.insertOne('customFields', { _id: blocked, boardIds: [boardId], name: 'Blocked', type: 'text' });
    db.updateOne('cards', { _id: card._id }, {
      $set: { flow: { blocked: false }, customFields: [{ _id: blocked, value: 'Legacy reason' }] },
    });
    const legacy = story(await exported('custom-fields'));
    expect(legacy).toMatchObject({ is_blocked: true, blocked_note: 'Legacy reason', custom_attributes_values: {} });
    expect(story(await exported('description'))).toMatchObject({ is_blocked: false, blocked_note: '' });
    story(included).backlog_order = 0;
    const first = { ...story(included), ref: 999, subject: 'Earlier story', backlog_order: -1 };
    included.user_stories.push(first, { ref: 1000, subject: 'Unassigned story', status: first.status,
      milestone: 'Missing sprint' });
    included.user_stories.push({ ref: 1001, subject: 'Ambiguous sprint story', status: first.status,
      milestone: 'shared-slug' });
    included.user_stories.push({ ref: 1002, subject: 'Named sprint story', status: first.status,
      milestone: { name: 'Open second' } });
    included.user_stories.push({ ref: 1003, subject: 'Stale milestone reference', status: first.status,
      milestone: { name: 'Open first', slug: 'missing-original-slug' } });
    included.user_stories.push({ ref: 1004, subject: 'Story in sprint with reversed dates', status: first.status,
      milestone: 'Open third' });
    included.milestones = [
      { name: 'Closed first', closed: true },
      { name: 'Open second', slug: 'shared-slug', estimated_start: '2026-10-10', estimated_finish: '2026-10-16' },
      { name: 'Open third', slug: 'shared-slug', estimated_start: '2026-10-23', estimated_finish: '2026-10-17' },
      { name: 'Closed first', closed: false },
      { name: 'Open first', slug: 'open-first-original', closed: false, estimated_start: '2026-10-01', estimated_finish: '2026-10-09' },
      { name: 'Open first', closed: false, estimated_start: '2026-11-01' },
      { name: 'Partial sprint', estimated_start: '2026-11-02', estimated_finish: 'invalid' },
    ];
    story(included).milestone = 'Closed first';
    first.milestone = { name: 'Old name', slug: 'open-first-original' };
    await navigateInApp(page, '/import/taiga');
    await page.locator('#import-textarea').fill(JSON.stringify(included));
    await page.locator('.js-import-without-mapping').click();
    const report = await waitForImportedBoard(page);
    importedId = page.url().match(/\/b\/([^/]+)/)[1];
    expect(report.join(' ')).toContain('unknown sprint "Missing sprint"');
    expect(report.join(' ')).toContain('unknown sprint "shared-slug"');
    expect(report.join(' ')).toContain('reversed planned dates were omitted');
    expect(report.join(' ')).toContain('unknown sprint "missing-original-slug"');
    const stale = db.findOne('cards', { boardId: importedId, title: 'Stale milestone reference' });
    expect(stale.scrum?.sprintId).toBeUndefined();
    const ambiguous = db.findOne('cards', { boardId: importedId, title: 'Ambiguous sprint story' });
    expect(ambiguous.scrum?.sprintId).toBeUndefined();
    const unassigned = db.findOne('cards', { boardId: importedId, title: 'Unassigned story' });
    expect(unassigned.scrum?.sprintId).toBeUndefined();
    const importedField = db.findOne('customFields', { boardIds: importedId, name: 'Story points' });
    const importedStory = db.findOne('cards', { boardId: importedId, title: card.title });
    for (const [name, value] of [['Client requirement', true], ['Due date reason', 'Launch day']]) {
      const field = db.findOne('customFields', { boardIds: importedId, name });
      expect(importedStory.customFields).toContainEqual(expect.objectContaining({ _id: field._id, value }));
    }
    expect(importedStory.scrum.backlogRank).toBe(2);
    const earlier = db.findOne('cards', { boardId: importedId, title: first.subject });
    expect(earlier.scrum.backlogRank).toBe(1);
    const sprints = db.find('scrumSprints', { boardId: importedId });
    expect(sprints.map(sprint => sprint.name).sort()).toEqual(['Open first', 'Open second', 'Open third', 'Partial sprint']);
    const partial = sprints.find(sprint => sprint.name === 'Partial sprint');
    expect(new Date(partial.plannedStart).toISOString().slice(0, 10)).toBe('2026-11-02');
    expect(partial.plannedEnd ?? null).toBeNull();
    expect(report.join(' ')).toContain('/estimated_finish');
    const reversedSprint = sprints.find(sprint => sprint.name === 'Open third');
    expect(reversedSprint.plannedStart ?? null).toBeNull();
    expect(reversedSprint.plannedEnd ?? null).toBeNull();
    expect(db.findOne('cards', { boardId: importedId, title: 'Story in sprint with reversed dates' }).scrum.sprintId)
      .toBe(reversedSprint._id);
    const firstSprint = sprints.find(sprint => sprint.name === 'Open first');
    const secondSprint = sprints.find(sprint => sprint.name === 'Open second');
    expect(db.findOne('cards', { boardId: importedId, title: 'Named sprint story' }).scrum.sprintId)
      .toBe(secondSprint._id);
    expect(earlier.scrum.sprintId).toBe(firstSprint._id);
    expect(new Date(firstSprint.plannedStart).toISOString().slice(0, 10)).toBe('2026-10-01');
    expect(firstSprint.provenance).toEqual({ system: 'taiga', recordId: 'open-first-original' });
    const reexport = await request.get('/api/boards/' + importedId + '/export/taiga?fields=scrum', {
      headers: { Authorization: 'Bearer ' + user.token },
    });
    expect(reexport.status()).toBe(200);
    const reexported = await reexport.json();
    expect(reexported.milestones.some(milestone => milestone.name === 'Open third')).toBe(false);
    expect(reexported.user_stories.find(story => story.subject === 'Story in sprint with reversed dates').milestone)
      .toBeNull();
    expect(reexported.milestones).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'Open first', slug: 'open-first-original' }),
    ]));
    expect(earlier.scrum.sprintId).toBe(firstSprint._id);
    expect(importedStory.scrum.sprintId).toBeUndefined();
    expect(importedStory.flow).toEqual({ blocked: true, blockedReason: 'Waiting for review' });
    expect(importedStory.customFields).toContainEqual(expect.objectContaining({ _id: importedField._id, value: 0 }));
  } finally {
    if (importedId) {
      db.deleteMany('scrumSprints', { boardId: importedId });
      db.deleteMany('scrumImportSteps', { boardId: importedId });
      db.cleanup({ boardIds: [importedId] });
    }
    db.deleteMany('customFields', { _id: { $in: [estimate, ready, points, blocked, client, due] } });
  }
});

test('Taiga round trip preserves planned sprints and reports closed milestones without snapshots', async ({ request, user, board, loggedInPage: page }) => {
  const { boardId } = board;
  const cards = db.find('cards', { boardId }).slice(0, 3);
  expect(cards).toHaveLength(3);
  const sprintIds = cards.map(() => db.uid('taiga-sprint'));
  const releases = cards.map(() => ({ id: db.uid('taiga-release'), name: 'Same' }));
  const ordered = [releases[1], releases[0]];
  const starts = ['2026-10-01', '2026-11-01', '2026-12-01'];
  let importedId;
  try {
    for (const [index, card] of cards.entries()) {
      db.insertOne('scrumReleases', {
        _id: releases[index].id, boardId, name: 'Same', state: index === 2 ? 'cancelled' : 'planned',
      });
      db.insertOne('scrumSprints', {
        _id: sprintIds[index], boardId, name: 'Release planning '.repeat(5).trim(),
        state: index === 2 ? 'closed' : 'planned',
        plannedStart: new Date(starts[index]),
        plannedEnd: new Date(starts[index].slice(0, 8) + '15'),
        provenance: { system: 'taiga', recordId: 'original-planning' },
      });
      db.updateOne('cards', { _id: card._id }, { $set: { scrum: {
        sprintId: sprintIds[index], releaseId: releases[1].id, releaseIds: releases.map(r => r.id),
      } } });
    }
    const response = await request.get('/api/boards/' + boardId + '/export/taiga?fields=scrum', {
      headers: { Authorization: 'Bearer ' + user.token },
    });
    expect(response.status()).toBe(200);
    const exported = await response.json();
    expect(exported.milestones).toHaveLength(3);
    expect(new Set(exported.milestones.map(milestone => milestone.name)).size).toBe(3);
    const slugs = exported.milestones.map(milestone => milestone.slug);
    expect(new Set(slugs).size).toBe(3);
    for (const slug of slugs) expect(slug.length).toBeLessThanOrEqual(50);
    expect(slugs.filter(slug => slug === 'original-planning')).toHaveLength(1);
    for (const [index, card] of cards.entries()) {
      const milestone = exported.milestones.find(entry => entry.estimated_start === starts[index]);
      expect(exported.user_stories.find(story => story.subject === card.title).wekan_releases).toEqual(ordered);
      expect(milestone?.closed).toBe(index === 2);
      expect(exported.user_stories.find(story => story.subject === card.title).milestone).toBe(milestone.name);
    }

    await navigateInApp(page, '/import/taiga');
    await page.locator('#import-textarea').fill(JSON.stringify(exported));
    await page.locator('.js-import-without-mapping').click();
    const report = await waitForImportedBoard(page);
    importedId = page.url().match(/\/b\/([^/]+)/)[1];
    const imported = db.find('scrumReleases', { boardId: importedId });
    expect(imported).toHaveLength(2);
    const ids = ordered.map(r => imported.find(item => item.provenance.recordId === r.id)._id);
    const importedSprints = db.find('scrumSprints', { boardId: importedId });
    expect(importedSprints).toHaveLength(2);
    expect(report.join(' ')).toContain('closed sprint');
    for (const card of cards.slice(0, 2)) {
      const milestoneName = exported.user_stories.find(story => story.subject === card.title).milestone;
      const sprint = importedSprints.find(entry => entry.name === milestoneName);
      const milestone = exported.milestones.find(entry => entry.name === milestoneName);
      expect(sprint).toMatchObject({
        state: 'planned', provenance: { system: 'taiga', recordId: milestone.slug },
      });
      expect(new Date(sprint.plannedStart).toISOString().slice(0, 10)).toBe(milestone.estimated_start);
      expect(new Date(sprint.plannedEnd).toISOString().slice(0, 10)).toBe(milestone.estimated_finish);
      expect(db.findOne('cards', { boardId: importedId, title: card.title }).scrum.sprintId).toBe(sprint._id);
    }
    const closedCard = db.findOne('cards', { boardId: importedId, title: cards[2].title });
    expect(closedCard.scrum).toMatchObject({ releaseId: ids[0], releaseIds: ids });
    expect(closedCard.scrum?.sprintId).toBeUndefined();
    const reexport = await request.get('/api/boards/' + importedId + '/export/taiga?fields=scrum', {
      headers: { Authorization: 'Bearer ' + user.token },
    });
    expect(reexport.status()).toBe(200);
    const reexported = await reexport.json();
    expect(reexported.user_stories.find(story => story.subject === cards[0].title).wekan_releases)
      .toEqual(ids.map(id => ({ id, name: 'Same' })));
    const milestoneFields = ({ name, slug, estimated_start, estimated_finish }) =>
      ({ name, slug, estimated_start, estimated_finish });
    const planned = exported.milestones.filter(milestone => !milestone.closed);
    expect(reexported.milestones.map(milestoneFields)).toEqual(expect.arrayContaining(planned.map(milestoneFields)));
    expect(reexported.milestones).toHaveLength(planned.length);
  } finally {
    db.deleteMany('scrumReleases', { boardId });
    if (importedId) {
      db.deleteMany('scrumReleases', { boardId: importedId });
      db.deleteMany('scrumSprints', { boardId: importedId });
      db.deleteMany('scrumImportSteps', { boardId: importedId });
      db.cleanup({ boardIds: [importedId] });
    }
    db.deleteMany('scrumSprints', { _id: { $in: sprintIds } });
  }
});

test('Linear CSV reports reversed cycle dates split across issues', async ({ loggedInPage: page }) => {
  let boardId;
  try {
    await navigateInApp(page, '/import/linear');
    await page.locator('#import-textarea').fill([
      'ID,Title,Status,Cycle Number,Cycle Name,Cycle Start,Cycle End',
      'APP-1,Start issue,Todo,4,Cycle 4,2026-10-10,',
      'APP-2,End issue,Todo,4,Cycle 4,,2026-10-01',
    ].join('\n'));
    await page.locator('.js-import-without-mapping').click();
    const report = await waitForImportedBoard(page);
    boardId = new URL(page.url()).pathname.split('/')[2];
    expect(report.join(' ')).toContain('reversed planned dates were omitted');
    const sprints = db.find('scrumSprints', { boardId });
    expect(sprints).toHaveLength(1);
    const [sprint] = sprints;
    expect(sprint.plannedStart ?? null).toBeNull();
    expect(sprint.plannedEnd ?? null).toBeNull();
    const cards = db.find('cards', { boardId });
    expect(cards.map(card => card.title).sort()).toEqual(['End issue', 'Start issue']);
    for (const card of cards) expect(card.scrum?.sprintId).toBe(sprint._id);
  } finally {
    if (boardId) {
      db.deleteMany('scrumSprints', { boardId });
      db.cleanup({ boardIds: [boardId] });
    }
  }
});

test('Linear CSV import can omit Scrum while keeping issues', async ({ loggedInPage: page }) => {
  let boardId;
  try {
    await navigateInApp(page, '/import/linear');
    await page.locator('#import-textarea').fill(
      'ID,Title,Status,Cycle Number,Cycle Name,Project Milestone ID,Project Milestone\nAPP-1,Linear issue,Todo,4,Cycle 4,ship,Ship',
    );
    await page.getByRole('checkbox', { name: 'Scrum settings' }).uncheck();
    await page.locator('.js-import-without-mapping').click();
    await waitForImportedBoard(page);
    boardId = new URL(page.url()).pathname.split('/')[2];
    const card = db.findOne('cards', { boardId, title: 'Linear issue' });
    expect(card).toBeTruthy();
    const importedList = db.findOne('lists', { boardId, _id: card.listId });
    expect(importedList.syncCredentialIncarnation).toEqual(expect.any(String));
    expect(importedList.syncCredentialIncarnation).toBeTruthy();
    expect(importedList).not.toHaveProperty('syncSource');
    expect(importedList).not.toHaveProperty('syncRevision');
    expect(card.scrum?.sprintId).toBeUndefined();
    expect(card.scrum?.releaseId).toBeUndefined();
    expect(db.find('scrumSprints', { boardId })).toHaveLength(0);
    expect(db.find('scrumReleases', { boardId })).toHaveLength(0);
  } finally {
    if (boardId) {
      db.deleteMany('scrumSprints', { boardId });
      db.deleteMany('scrumReleases', { boardId });
      db.cleanup({ boardIds: [boardId] });
    }
  }
});

test('Linear CSV excludes cancelled cycles and milestones', async ({ request, board, user }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const cancelled = boardId + '-cancelled';
  const planned = boardId + '-planned';
  const start = new Date('2026-10-01T00:00:00Z');
  const end = new Date('2026-10-10T00:00:00Z');
  const cycleField = db.uid('linear-cycle-field');
  try {
    db.insertOne('customFields', { _id: cycleField, boardIds: [boardId], name: 'Cycle', type: 'text' });
    db.updateOne('cards', { _id: card._id }, {
      $set: { customFields: [{ _id: cycleField, value: 'Cancelled cycle' }] },
    });
    db.insertOne('scrumSprints', { _id: cancelled, boardId, name: 'Cancelled cycle', state: 'cancelled',
      plannedStart: new Date('2026-09-01T00:00:00Z'), plannedEnd: new Date('2026-09-10T00:00:00Z') });
    db.insertOne('scrumSprints', { _id: planned, boardId, name: 'Planned cycle', state: 'planned',
      plannedStart: start, plannedEnd: end });
    db.insertOne('scrumReleases', { _id: cancelled, boardId, name: 'Cancelled milestone', state: 'cancelled' });
    db.insertOne('scrumReleases', { _id: planned, boardId, name: 'Planned milestone', state: 'planned' });
    const exportCard = async assignment => {
      db.updateOne('cards', { _id: card._id }, { $set: { scrum: { sprintId: assignment, releaseIds: [assignment] } } });
      const response = await request.get(`/api/boards/${boardId}/export/linear?fields=scrum,custom-fields&cardId=${card._id}`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      expect(response.status()).toBe(200);
      return response.text();
    };
    const excluded = await exportCard(cancelled);
    expect(excluded).toContain('Alpha Card');
    expect(excluded).not.toContain('Cancelled cycle');
    expect(excluded).not.toContain('Cancelled milestone');
    const missing = await exportCard(boardId + '-missing');
    const missingCSV = require('papaparse').parse(missing, { header: true, skipEmptyLines: true });
    expect(missingCSV.errors).toEqual([]);
    expect(missingCSV.data).toMatchObject([{
      Title: 'Alpha Card', 'Cycle Number': '', 'Cycle Name': '', 'Cycle Start': '', 'Cycle End': '',
      'Project Milestone ID': '', 'Project Milestone': '',
    }]);
    const included = await exportCard(planned);
    expect(included).toContain(',1,Planned cycle,2026-10-01,2026-10-10,');
    expect(included).toContain(`,${planned},Planned milestone,`);
    db.updateOne('scrumSprints', { _id: planned }, { $set: { plannedStart: end, plannedEnd: start } });
    const reversed = await exportCard(planned);
    expect(reversed).toContain(',1,Planned cycle,,,');
    expect(reversed).toContain(`,${planned},Planned milestone,`);
    db.updateOne('scrumSprints', { _id: planned }, { $set: {
      plannedStart: start, plannedEnd: new Date('2026-10-01T18:00:00Z'),
    } });
    expect(await exportCard(planned)).toContain(',1,Planned cycle,2026-10-01,2026-10-01,');
    db.updateOne('scrumSprints', { _id: planned }, { $unset: { plannedEnd: '' } });
    expect(await exportCard(planned)).toContain(',1,Planned cycle,2026-10-01,,');
    db.updateOne('scrumSprints', { _id: planned }, { $unset: { plannedStart: '' }, $set: { plannedEnd: end } });
    expect(await exportCard(planned)).toContain(',1,Planned cycle,,2026-10-10,');
    db.updateOne('scrumReleases', { _id: planned }, { $set: { provenance: {
      system: 'linear', recordId: 'original-milestone-id',
    } } });
    expect(await exportCard(planned)).toContain(',original-milestone-id,Planned milestone,');
    for (const primary of [cancelled, boardId + '-missing']) {
      db.updateOne('cards', { _id: card._id }, {
        $set: { 'scrum.releaseId': primary, 'scrum.releaseIds': [primary, planned] },
      });
      const fallback = await request.get(`/api/boards/${boardId}/export/linear?fields=scrum&cardId=${card._id}`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      expect(fallback.status()).toBe(200);
      const csv = require('papaparse').parse(await fallback.text(), { header: true, skipEmptyLines: true });
      expect(csv.data).toMatchObject([{ 'Project Milestone ID': 'original-milestone-id', 'Project Milestone': 'Planned milestone' }]);
    }
  } finally {
    db.deleteOne('customFields', { _id: cycleField });
    db.deleteMany('scrumSprints', { boardId });
    db.deleteMany('scrumReleases', { boardId });
  }
});

test('Taiga import can omit Scrum while keeping stories', async ({ loggedInPage: page }) => {
  const input = {
    name: 'Taiga planning fixture',
    milestones: [{ name: 'Sprint', slug: 'sprint', closed: false }],
    user_stories: [{ ref: 1, subject: 'Taiga story', status: 'New', milestone: 'Sprint', backlog_order: 0, wekan_releases: [{ id: 'a', name: 'Same' }] }],
  };
  let boardId;
  try {
    await navigateInApp(page, '/import/taiga');
    await page.locator('#import-textarea').fill(JSON.stringify(input));
    await page.getByRole('checkbox', { name: 'Scrum settings' }).uncheck();
    await page.locator('.js-import-without-mapping').click();
    await waitForImportedBoard(page);
    boardId = new URL(page.url()).pathname.split('/')[2];
    const card = db.findOne('cards', { boardId, title: 'Taiga story' });
    expect(card).toBeTruthy();
    expect(db.find('scrumReleases', { boardId })).toHaveLength(0);
    expect(card.scrum?.releaseId).toBeUndefined();
    expect(card.scrum?.sprintId).toBeUndefined();
    expect(card.scrum?.backlogRank).toBeUndefined();
    expect(db.find('scrumSprints', { boardId })).toHaveLength(0);
  } finally {
    if (boardId) {
      db.deleteMany('scrumSprints', { boardId });
      db.cleanup({ boardIds: [boardId] });
    }
  }
});

for (const [source, input, title] of [
  ['jira', {
    names: { customfield_1: 'Sprint' },
    issues: [{ key: 'APP-1', fields: {
      summary: 'Jira issue', status: { name: 'To Do' },
      customfield_1: [{ id: 1, name: 'Sprint', state: 'future' }],
      fixVersions: [{ id: '2', name: 'Ship' }],
    } }],
  }, '[APP-1] Jira issue'],
  ['asana', { data: [
    { gid: 'task', name: 'Asana task' },
    { gid: 'ship', name: 'Ship', resource_subtype: 'milestone', dependencies: [{ gid: 'task' }] },
  ] }, 'Ship'],
  ['openproject', { _embedded: {
    sprints: [{ id: 1, name: 'Sprint' }],
    versions: [{ id: 2, name: 'Version' }],
    elements: [{ id: 3, subject: 'Work package', _links: {
      status: { title: 'New' },
      sprint: { href: '/api/v3/sprints/1' },
      version: { href: '/api/v3/versions/2' },
    } }],
  } }, 'Work package'],
  ['gitlab', [{ id: 1, iid: 1, title: 'GitLab issue', state: 'opened',
    iteration: { id: 4, title: 'Cycle 4' }, milestone: { id: 5, title: 'Ship' } }], 'GitLab issue'],
  ['taiga', {
    name: 'Taiga planning fixture',
    milestones: [{ name: 'Sprint', slug: 'sprint', closed: false }],
    user_stories: [{ ref: 1, subject: 'Taiga story', status: 'New', milestone: 'Sprint', backlog_order: 0 }],
  }, 'Taiga story'],
  ['linear',
    'ID,Title,Status,Cycle Number,Cycle Name,Project Milestone ID,Project Milestone,Cycle Start,Cycle End\nAPP-1,Linear issue,Todo,4,Cycle 4,ship,Ship,2026-10-01,invalid\nAPP-2,Second Linear issue,Todo,4,Cycle 4,ship,Ship,,2026-10-10',
    'Linear issue'],
]) {
  test(`${source} import method can omit Scrum planning`, async ({ loggedInPage: page, request, user }) => {
    const boards = [];
    try {
      const imported = await page.evaluate(({ input, source }) =>
        Meteor.callAsync('importBoard', input, { importFields: ['custom-fields'] }, source), { input, source });
      const boardId = typeof imported === 'string' ? imported : imported.boardId;
      boards.push(boardId);
      const card = db.findOne('cards', { boardId, title });
      expect(card).toBeTruthy();
      expect(card.scrum?.sprintId).toBeUndefined();
      expect(card.scrum?.releaseId).toBeUndefined();
      expect(card.scrum?.backlogRank).toBeUndefined();
      expect(db.find('scrumSprints', { boardId })).toHaveLength(0);
      expect(db.find('scrumReleases', { boardId })).toHaveLength(0);
      const withPlanning = await page.evaluate(({ input, source }) =>
        Meteor.callAsync('importBoard', input, { importFields: ['custom-fields', 'scrum'] }, source), { input, source });
      const plannedBoard = typeof withPlanning === 'string' ? withPlanning : withPlanning.boardId;
      boards.push(plannedBoard);
      const plannedCard = db.findOne('cards', { boardId: plannedBoard, title });
      if (source !== 'asana') {
        expect(plannedCard.scrum?.sprintId).toBeTruthy();
        expect(db.find('scrumSprints', { boardId: plannedBoard })).toHaveLength(1);
      }
      if (source === 'linear') {
        const [sprint] = db.find('scrumSprints', { boardId: plannedBoard });
        expect(new Date(sprint.plannedStart)).toEqual(new Date('2026-10-01T00:00:00Z'));
        expect(new Date(sprint.plannedEnd)).toEqual(new Date('2026-10-10T00:00:00Z'));
        const exported = await request.get(`/api/boards/${plannedBoard}/export/linear?fields=scrum`, {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        expect(exported.status()).toBe(200);
        const csv = require('papaparse').parse(await exported.text(), { header: true, skipEmptyLines: true });
        expect(csv.errors).toEqual([]);
        expect(csv.data).toHaveLength(2);
        expect(csv.data.map(issue => issue['Cycle Number'])).toEqual(['4', '4']);
        expect(csv.data.map(issue => [issue['Project Milestone ID'], issue['Project Milestone']]))
          .toEqual([['ship', 'Ship'], ['ship', 'Ship']]);
        const withoutScrum = await request.get(`/api/boards/${plannedBoard}/export/linear?fields=description,custom-fields`, {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        expect(withoutScrum.status()).toBe(200);
        const unplanned = require('papaparse').parse(await withoutScrum.text(), { header: true, skipEmptyLines: true });
        expect(unplanned.errors).toEqual([]);
        expect(unplanned.data.map(issue => issue.Title).sort()).toEqual(['Linear issue', 'Second Linear issue']);
        for (const issue of unplanned.data) {
          expect(issue).toMatchObject({
            'Cycle Number': '', 'Cycle Name': 'Cycle 4', 'Cycle Start': '', 'Cycle End': '',
            'Project Milestone ID': '', 'Project Milestone': '',
          });
        }
        db.updateOne('scrumSprints', { _id: sprint._id }, { $set: { 'provenance.recordId': '#1' } });
        const localSprintId = db.uid('linear-local-sprint');
        db.insertOne('scrumSprints', {
          _id: localSprintId, boardId: plannedBoard, name: 'Local sprint', state: 'planned',
          plannedStart: new Date('2026-09-01T00:00:00Z'),
        });
        db.updateOne('cards', { _id: plannedCard._id }, { $set: { 'scrum.sprintId': localSprintId } });
        const scoped = await request.get(`/api/boards/${plannedBoard}/export/linear`, {
          headers: { Authorization: `Bearer ${user.token}` },
          params: { fields: 'scrum', cardId: plannedCard._id },
        });
        expect(scoped.status()).toBe(200);
        const scopedCSV = require('papaparse').parse(await scoped.text(), { header: true, skipEmptyLines: true });
        expect(scopedCSV.errors).toEqual([]);
        expect(scopedCSV.data).toMatchObject([{ Title: 'Linear issue', 'Cycle Number': '2' }]);
        db.updateOne('scrumSprints', { _id: localSprintId }, {
          $set: { provenance: { system: 'linear', recordId: 'Other team#1' } },
        });
        const collision = await request.get(`/api/boards/${plannedBoard}/export/linear?fields=scrum`, {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        expect(collision.status()).toBe(200);
        const collisionCSV = require('papaparse').parse(await collision.text(), { header: true, skipEmptyLines: true });
        expect(collisionCSV.errors).toEqual([]);
        expect(collisionCSV.data).toHaveLength(2);
        expect(collisionCSV.data.map(issue => issue['Cycle Number']).sort()).toEqual(['1', '2']);
        db.updateOne('scrumSprints', { _id: sprint._id }, {
          $set: { 'provenance.recordId': '#9007199254740991' },
        });
        db.updateOne('scrumSprints', { _id: localSprintId }, {
          $set: { 'provenance.recordId': 'Other team#9007199254740992' },
        });
        const boundary = await request.get(`/api/boards/${plannedBoard}/export/linear?fields=scrum`, {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        expect(boundary.status()).toBe(200);
        const boundaryCSV = require('papaparse').parse(await boundary.text(), { header: true, skipEmptyLines: true });
        expect(boundaryCSV.errors).toEqual([]);
        expect(boundaryCSV.data.map(issue => [issue.Title, issue['Cycle Number']]).sort()).toEqual([
          ['Linear issue', '1'],
          ['Second Linear issue', '9007199254740991'],
        ]);
        expect(db.findOne('cards', { boardId: plannedBoard, title: 'Second Linear issue' }).scrum?.sprintId).toBe(sprint._id);
      }
      if (source !== 'taiga') {
        expect(plannedCard.scrum?.releaseId || plannedCard.scrum?.releaseIds?.[0]).toBeTruthy();
        expect(db.find('scrumReleases', { boardId: plannedBoard })).toHaveLength(1);
      }
    } finally {
      for (const boardId of boards) {
        db.deleteMany('scrumSprints', { boardId });
        db.deleteMany('scrumReleases', { boardId });
        db.cleanup({ boardIds: [boardId] });
      }
    }
  });
}

test('OpenProject import can omit Scrum while keeping work packages', async ({ loggedInPage: page }) => {
  const input = { _embedded: {
    sprints: [{ id: 1, name: 'Sprint' }],
    versions: [{ id: 2, name: 'Version' }],
    elements: [{ id: 3, subject: 'Work package', _links: {
      status: { title: 'New' },
      sprint: { href: '/api/v3/sprints/1' },
      version: { href: '/api/v3/versions/2' },
    } }],
  } };
  let boardId;
  try {
    await navigateInApp(page, '/import/openproject');
    await page.locator('#import-textarea').fill(JSON.stringify(input));
    await page.getByRole('checkbox', { name: 'Scrum settings' }).uncheck();
    await page.locator('.js-import-without-mapping').click();
    await waitForImportedBoard(page);
    boardId = new URL(page.url()).pathname.split('/')[2];
    const card = db.findOne('cards', { boardId, title: 'Work package' });
    expect(card).toBeTruthy();
    expect(card.scrum?.sprintId).toBeUndefined();
    expect(card.scrum?.releaseIds ?? []).toEqual([]);
    expect(db.find('scrumSprints', { boardId })).toHaveLength(0);
    expect(db.find('scrumReleases', { boardId })).toHaveLength(0);
  } finally {
    if (boardId) {
      db.deleteMany('scrumSprints', { boardId });
      db.deleteMany('scrumReleases', { boardId });
      db.cleanup({ boardIds: [boardId] });
    }
  }
});

test('OpenProject export omits reversed planning dates', async ({ request, board, user, loggedInPage: page }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const sprintId = boardId + '-sprint';
  const releaseId = boardId + '-release';
  const dates = { plannedStart: new Date('2026-11-10T00:00:00Z'),
    plannedEnd: new Date('2026-11-01T00:00:00Z') };
  let importedId;
  try {
    db.insertOne('scrumSprints', { _id: sprintId, boardId, name: 'Sprint', state: 'planned', ...dates });
    db.insertOne('scrumReleases', { _id: releaseId, boardId, name: 'Version', state: 'planned', ...dates });
    db.updateOne('cards', { _id: card._id }, { $set: { scrum: { sprintId, releaseIds: [releaseId] } } });
    const download = async (targetBoardId = boardId) => {
      const response = await request.get(`/api/boards/${targetBoardId}/export/openproject?fields=scrum`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      expect(response.status()).toBe(200);
      return (await response.json())._embedded;
    };
    const checkLinks = embedded => {
      const workPackage = embedded.elements.find(row => row.subject === card.title);
      expect(workPackage._links).toMatchObject({
        sprint: { href: `/api/v3/sprints/${embedded.sprints[0].id}`, title: 'Sprint' },
        targetVersions: [{ href: `/api/v3/versions/${embedded.versions[0].id}`, title: 'Version' }],
      });
    };
    const missingRelease = db.uid('missing-openproject-release');
    db.updateOne('cards', { _id: card._id }, {
      $set: { 'scrum.releaseId': missingRelease, 'scrum.releaseIds': [missingRelease, releaseId] },
    });
    const embedded = await download();
    checkLinks(embedded);
    const issueLinks = embedded.elements.find(row => row.subject === card.title)._links;
    expect(issueLinks.version).toEqual(issueLinks.targetVersions[0]);
    const secondary = db.uid('secondary-openproject-release');
    db.insertOne('scrumReleases', { _id: secondary, boardId, name: 'Earlier catalogue version', state: 'planned' });
    try {
      db.updateOne('cards', { _id: card._id }, {
        $set: { 'scrum.releaseIds': [missingRelease, releaseId, secondary, releaseId, secondary] },
      });
      const multiple = await download();
      const links = multiple.elements.find(row => row.subject === card.title)._links;
      expect(links.targetVersions.map(version => version.title)).toEqual(['Version', 'Earlier catalogue version']);
      expect(links.version).toEqual(links.targetVersions[0]);
      const imported = await page.evaluate(input => Meteor.callAsync('importBoard', input, {}, 'openproject'),
        { _embedded: multiple });
      const newBoardId = typeof imported === 'string' ? imported : imported.boardId;
      expect(newBoardId).toBeTruthy();
      expect(newBoardId).not.toBe(boardId);
      importedId = newBoardId;
      const reexported = await download(importedId);
      const reexportedLinks = reexported.elements.find(row => row.subject === card.title)._links;
      expect(reexportedLinks.targetVersions.map(version => version.title)).toEqual(['Version', 'Earlier catalogue version']);
      expect(reexportedLinks.version).toEqual(reexportedLinks.targetVersions[0]);
    } finally {
      db.deleteOne('scrumReleases', { _id: secondary });
    }
    const cancelledRelease = db.uid('cancelled-openproject-release');
    db.insertOne('scrumReleases', { _id: cancelledRelease, boardId, name: 'Cancelled version', state: 'cancelled' });
    try {
      db.updateOne('cards', { _id: card._id }, {
        $set: { 'scrum.releaseId': cancelledRelease, 'scrum.releaseIds': [cancelledRelease, releaseId] },
      });
      const fallback = await download();
      expect(fallback.versions.map(version => version.name)).toEqual(['Version']);
      const links = fallback.elements.find(row => row.subject === card.title)._links;
      expect(links.targetVersions).toHaveLength(1);
      expect(links.version).toEqual(links.targetVersions[0]);
    } finally {
      db.deleteOne('scrumReleases', { _id: cancelledRelease });
    }
    const [sprint] = embedded.sprints;
    const [version] = embedded.versions;
    expect(sprint.name).toBe('Sprint');
    expect(sprint).not.toHaveProperty('startDate');
    expect(sprint).not.toHaveProperty('finishDate');
    expect(version.name).toBe('Version');
    expect(version).not.toHaveProperty('startDate');
    expect(version).not.toHaveProperty('endDate');
    db.updateOne('scrumSprints', { _id: sprintId }, { $unset: { plannedEnd: '' } });
    db.updateOne('scrumReleases', { _id: releaseId }, { $unset: { plannedStart: '' } });
    const partial = await download();
    expect(partial.sprints[0]).toMatchObject({ startDate: '2026-11-10' });
    expect(partial.sprints[0]).not.toHaveProperty('finishDate');
    expect(partial.versions[0]).toMatchObject({ endDate: '2026-11-01' });
    expect(partial.versions[0]).not.toHaveProperty('startDate');
    checkLinks(partial);
    db.updateOne('scrumSprints', { _id: sprintId }, { $set: { state: 'cancelled' } });
    db.updateOne('scrumReleases', { _id: releaseId }, { $set: { state: 'cancelled' } });
    const cancelled = await download();
    expect(cancelled.sprints ?? []).toEqual([]);
    expect(cancelled.versions ?? []).toEqual([]);
    const workPackage = cancelled.elements.find(row => row.subject === card.title);
    expect(workPackage._links).not.toHaveProperty('sprint');
    expect(workPackage._links).not.toHaveProperty('version');
    expect(workPackage._links.targetVersions ?? []).toEqual([]);
  } finally {
    if (importedId) {
      for (const collection of ['cards', 'lists', 'swimlanes', 'scrumSprints', 'scrumReleases']) {
        db.deleteMany(collection, { boardId: importedId });
      }
      db.deleteOne('boards', { _id: importedId });
    }
    db.deleteMany('scrumSprints', { boardId });
    db.deleteMany('scrumReleases', { boardId });
  }
});

test('Pivotal CSV preserves iterations and omits reversed dates', async ({ request, board, user, loggedInPage: page }) => {
  const Papa = require('papaparse');
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const sprintId = boardId + '-sprint';
  const start = new Date('2026-10-01T00:00:00Z');
  const end = new Date('2026-10-10T00:00:00Z');
  let importedId;
  try {
    db.insertOne('scrumSprints', { _id: sprintId, boardId, name: 'Sprint', state: 'planned',
      plannedStart: start, plannedEnd: end, provenance: { system: 'pivotal', recordId: '37' } });
    const releaseId = db.uid('pivotal-release');
    db.insertOne('scrumReleases', { _id: releaseId, boardId, name: 'Beta, two', state: 'planned' });
    db.updateOne('cards', { _id: card._id }, { $set: { scrum: { sprintId, releaseId } } });
    const download = async () => {
      const response = await request.get(`/api/boards/${boardId}/export/pivotal?fields=scrum&cardId=${card._id}`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      expect(response.status()).toBe(200);
      const text = await response.text();
      const csv = Papa.parse(text, { header: true, skipEmptyLines: true });
      expect(csv.errors).toEqual([]);
      expect(csv.data).toHaveLength(1);
      return { text, story: csv.data[0] };
    };
    expect((await download()).story).toMatchObject({ 'WeKan Release': 'Beta, two', Iteration: '37', 'Iteration Start': 'Oct 1, 2026', 'Iteration End': 'Oct 10, 2026' });
    await test.step('Reserve imported iteration numbers before numbering local sprints', async () => {
      const earlierId = db.uid('pivotal-local');
      const earlier = db.findOne('cards', { boardId, title: 'Beta Card' });
      db.insertOne('scrumSprints', {
        _id: earlierId, boardId, name: 'Local iteration', state: 'planned',
        plannedStart: new Date('2026-09-01'), plannedEnd: new Date('2026-09-02'),
      });
      try {
        db.updateOne('scrumSprints', { _id: sprintId }, { $set: { 'provenance.recordId': '1' } });
        db.updateOne('cards', { _id: earlier._id }, { $set: { 'scrum.sprintId': earlierId } });
        const response = await request.get(`/api/boards/${boardId}/export/pivotal`, {
          headers: { Authorization: `Bearer ${user.token}` }, params: { fields: 'scrum' },
        });
        expect(response.status()).toBe(200);
        const csv = Papa.parse(await response.text(), { header: true, skipEmptyLines: true });
        expect(csv.errors).toEqual([]);
        expect(csv.data.find(story => story.Title === card.title).Iteration).toBe('1');
        expect(csv.data.find(story => story.Title === earlier.title).Iteration).toBe('2');
        const scoped = await request.get(`/api/boards/${boardId}/export/pivotal`, {
          headers: { Authorization: `Bearer ${user.token}` },
          params: { fields: 'scrum', cardId: earlier._id },
        });
        expect(scoped.status()).toBe(200);
        const scopedCsv = Papa.parse(await scoped.text(), { header: true, skipEmptyLines: true });
        expect(scopedCsv.errors).toEqual([]);
        expect(scopedCsv.data).toEqual([expect.objectContaining({ Title: earlier.title, Iteration: '2' })]);
        db.updateOne('scrumSprints', { _id: earlierId }, {
          $set: { provenance: { system: 'pivotal', recordId: '1' } },
        });
        const duplicate = await request.get(`/api/boards/${boardId}/export/pivotal`, {
          headers: { Authorization: `Bearer ${user.token}` }, params: { fields: 'scrum' },
        });
        expect(duplicate.status()).toBe(200);
        const duplicateCsv = Papa.parse(await duplicate.text(), { header: true, skipEmptyLines: true });
        expect(duplicateCsv.errors).toEqual([]);
        expect(duplicateCsv.data.find(story => story.Title === earlier.title).Iteration).toBe('1');
        expect(duplicateCsv.data.find(story => story.Title === card.title).Iteration).toBe('2');
        db.updateOne('scrumSprints', { _id: earlierId }, { $set: { 'provenance.recordId': '9007199254740991' } });
        db.updateOne('scrumSprints', { _id: sprintId }, { $set: { 'provenance.recordId': '9007199254740992' } });
        const boundary = await request.get(`/api/boards/${boardId}/export/pivotal`, {
          headers: { Authorization: `Bearer ${user.token}` }, params: { fields: 'scrum' },
        });
        expect(boundary.status()).toBe(200);
        const boundaryCsv = Papa.parse(await boundary.text(), { header: true, skipEmptyLines: true });
        expect(boundaryCsv.errors).toEqual([]);
        expect(boundaryCsv.data.find(story => story.Title === earlier.title).Iteration).toBe('9007199254740991');
        expect(boundaryCsv.data.find(story => story.Title === card.title).Iteration).toBe('1');
      } finally {
        db.updateOne('scrumSprints', { _id: sprintId }, { $set: { 'provenance.recordId': '37' } });
        db.updateOne('cards', { _id: earlier._id }, { $unset: { 'scrum.sprintId': '' } });
        db.deleteOne('scrumSprints', { _id: earlierId });
      }
    });
    await test.step('Keep partial iteration dates and omit cancelled iterations', async () => {
      db.updateOne('scrumSprints', { _id: sprintId }, { $unset: { plannedStart: '' } });
      expect((await download()).story).toMatchObject({ Iteration: '37', 'Iteration Start': '', 'Iteration End': 'Oct 10, 2026' });
      db.updateOne('scrumSprints', { _id: sprintId }, {
        $set: { plannedStart: start }, $unset: { plannedEnd: '' },
      });
      expect((await download()).story).toMatchObject({ Iteration: '37', 'Iteration Start': 'Oct 1, 2026', 'Iteration End': '' });
      db.updateOne('scrumSprints', { _id: sprintId }, { $set: { state: 'cancelled' } });
      expect((await download()).story).not.toHaveProperty('Iteration');
      db.updateOne('scrumSprints', { _id: sprintId }, { $set: { state: 'planned' } });
    });
    db.updateOne('scrumSprints', { _id: sprintId }, { $set: { plannedStart: end, plannedEnd: start } });
    const reversed = await download();
    expect(reversed.story).toMatchObject({ Iteration: '37', 'Iteration Start': '', 'Iteration End': '' });
    await navigateInApp(page, '/import/pivotal');
    const stories = [
      {
        ...reversed.story, secondRelease: 'Alpha',
        Description: "'=literal description",
        'Iteration Start': 'Oct 10, 2026',
        Labels: 'Review, Review, feature',
        Estimate: '0',
        Priority: 'p1 - High',
        'Created at': '10/1/2026',
        'Accepted at': '10/10/2026',
        Deadline: '10/10/2026',
        'Requested By': 'External requester',
        'Owned By': 'External owner',
        secondOwner: 'Other external owner',
        Comment: 'Ready for review (Alex - 10/1/2026)',
        Id: '3701',
        Blocker: 'Wait for #3801',
        secondBlocker: 'Already resolved #3802',
        ambiguousBlocker: 'Wait for #3801 and #3802',
        missingBlocker: 'Wait for #99999',
        'Pull Request': 'https://example.test/repo/pull/42',
        'Git Branch': 'feature/review',
        'Blocker Status': 'unresolved',
        secondBlockerStatus: 'resolved',
        Task: 'Review requirements',
        secondTask: 'Publish notes',
        'Task Status': 'completed',
        secondStatus: 'not completed',
      },
      { ...reversed.story, Id: '37-2', Title: 'Reversed end', Estimate: '-1', Priority: 'p9 - Invalid', 'Iteration End': 'Oct 1, 2026', Comment: 'Check again (Alex - 2/30/2026)' },
      { ...reversed.story, Id: '3801', Title: 'Start only', Iteration: '38', 'Iteration Start': '10/1/2026' },
      { ...reversed.story, Id: '3802', Title: 'End only', Deadline: '2/30/2026', Estimate: 'invalid estimate', Priority: 'none', Iteration: '38', 'Iteration End': '10/10/2026' },
      { ...reversed.story, Id: '39-1', Title: 'Accepted only', Iteration: '39', 'Current State': 'accepted', 'Accepted at': '10/10/2026' },
      { ...reversed.story, Id: '40-1', Title: 'Release with deadline', Type: 'release', Deadline: '10/10/2026' },
    ];
    const columns = Object.keys(stories[0]);
    const repeatedHeaders = {
      secondRelease: 'WeKan Release', secondOwner: 'Owned By', secondTask: 'Task', secondStatus: 'Task Status',
      secondBlocker: 'Blocker', ambiguousBlocker: 'Blocker', missingBlocker: 'Blocker', secondBlockerStatus: 'Blocker Status',
    };
    const csvRows = [columns.map(column => repeatedHeaders[column] ?? column),
      ...stories.map(story => columns.map(column => story[column] ?? ''))];
    await page.locator('#import-textarea').fill(Papa.unparse(csvRows));
    await page.locator('.js-import-members-mode[data-mode="me"]').click();
    await page.locator('.js-import-without-mapping').click();
    const report = await waitForImportedBoard(page);
    expect(report.join(' ')).toContain('a resolved Pivotal Tracker blocker is not imported');
    expect(report.join(' ')).toContain('a Pivotal Tracker blocker that names no single story (#id) is not imported');
    expect(report.join(' ')).toContain('linked item is not part of this import');
    expect(report.join(' ')).toContain('Pivotal Tracker estimate "invalid estimate" is not a number of points');
    expect(report.join(' ')).toContain('Pivotal Tracker priority "p9 - Invalid" is not p0 to p3');
    expect(report.join(' ')).not.toContain('Pivotal Tracker estimate "-1"');
    expect(report.join(' ')).not.toContain('Pivotal Tracker priority "none"');
    expect(report.join(' ')).toContain('1 Pivotal Tracker pull request(s) of this story are not imported');
    expect(report.join(' ')).toMatch(/1 Pivotal Tracker git branch\(e?s\) of this story are not imported/);
    importedId = page.url().match(/\/b\/([^/]+)/)[1];
    expect(report.join(' ')).toContain('Pivotal Tracker date "2/30/2026"');
    expect(db.findOne('cards', { boardId: importedId, title: 'End only' }).dueAt ?? null).toBeNull();
    const restored = db.findOne('cards', { boardId: importedId, title: card.title });
    const points = db.findOne('customFields', { boardIds: importedId, name: 'Story points' });
    expect(db.findOne('boards', { _id: importedId }).scrum).toMatchObject({
      estimateSource: 'customField', estimateCustomFieldId: points._id, estimateUnit: 'points',
    });
    expect(restored.description).toBe('=literal description');
    const importedLabels = db.findOne('boards', { _id: importedId }).labels;
    expect(restored.labelIds.map(id => importedLabels.find(label => label._id === id).name).sort())
      .toEqual(['Review', 'feature']);
    expect(restored.requestedBy).toBe('External requester');
    expect(new Date(restored.createdAt)).toEqual(start);
    expect(new Date(restored.endAt)).toEqual(end);
    expect(new Date(restored.dueAt)).toEqual(end);
    const comment = db.findOne('card_comments', { cardId: restored._id, text: 'Ready for review' });
    expect(new Date(comment.createdAt)).toEqual(start);
    const checklist = db.findOne('checklists', { cardId: restored._id, title: 'Tasks' });
    const tasks = db.find('checklistItems', { checklistId: checklist._id });
    expect(tasks).toEqual(expect.arrayContaining([
      expect.objectContaining({ title: 'Review requirements', isFinished: true }),
      expect.objectContaining({ title: 'Publish notes', isFinished: false }),
    ]));
    expect(restored.scrum.sprintId).toBeTruthy();
    const releases = db.find('scrumReleases', { boardId: importedId });
    expect(releases).toHaveLength(2);
    expect(restored.scrum.releaseIds.map(id => releases.find(r => r._id === id).name)).toEqual(['Beta, two', 'Alpha']);
    expect(restored.scrum.releaseId).toBe(restored.scrum.releaseIds[0]);
    const iteration = db.findOne('scrumSprints', { boardId: importedId, _id: restored.scrum.sprintId });
    expect(iteration).toMatchObject({ state: 'planned', provenance: { system: 'pivotal', recordId: '37' } });
    expect(iteration.plannedStart ?? null).toBeNull();
    expect(iteration.plannedEnd ?? null).toBeNull();
    const reversedEnd = db.findOne('cards', { boardId: importedId, title: 'Reversed end' });
    expect(reversedEnd.scrum.sprintId).toBe(iteration._id);
    expect(db.findOne('card_comments', { cardId: reversedEnd._id }))
      .toMatchObject({ text: 'Check again (Alex - 2/30/2026)' });
    const combined = db.findOne('scrumSprints', { boardId: importedId, 'provenance.recordId': '38' });
    expect(new Date(combined.plannedStart)).toEqual(start);
    expect(new Date(combined.plannedEnd)).toEqual(end);
    const accepted = db.findOne('cards', { boardId: importedId, title: 'Accepted only' });
    expect(accepted.dueComplete).toBe(true);
    expect(accepted.scrum?.sprintId ?? '').toBe('');
    expect(db.findOne('scrumSprints', { boardId: importedId, 'provenance.recordId': '39' })).toBeNull();
    const completedExport = await request.get(`/api/boards/${importedId}/export/pivotal`, {
      headers: { Authorization: `Bearer ${user.token}` },
      params: { fields: 'scrum,dates', cardId: accepted._id },
    });
    expect(completedExport.status()).toBe(200);
    const completedCSV = Papa.parse(await completedExport.text(), { header: true, skipEmptyLines: true });
    expect(completedCSV.errors).toEqual([]);
    expect(completedCSV.data).toMatchObject([
      { Title: 'Accepted only', 'Current State': 'accepted', 'Accepted at': 'Oct 10, 2026' },
    ]);
    expect(completedCSV.data[0].Iteration ?? '').toBe('');
    const datedExport = await request.get(`/api/boards/${importedId}/export/pivotal`, {
      headers: { Authorization: `Bearer ${user.token}` },
      params: { fields: 'dates,labels,people,description,custom-fields,checklists,comments' },
    });
    expect(datedExport.status()).toBe(200);
    const datedText = await datedExport.text();
    const datedCSV = Papa.parse(datedText, { header: true, skipEmptyLines: true });
    expect(datedCSV.errors).toEqual([]);
    expect(datedCSV.meta.fields.filter(field => field.startsWith('Owned By'))).toEqual(['Owned By']);
    expect(datedCSV.data.find(story => story.Title === 'Release with deadline'))
      .toMatchObject({ Type: 'release', Deadline: 'Oct 10, 2026' });
    expect(datedCSV.data.find(story => story.Title === card.title))
      .toMatchObject({ Type: 'feature', Deadline: '', 'Requested By': 'External requester', 'Owned By': user.username, Description: "'=literal description" });
    const release = db.findOne('cards', { boardId: importedId, title: 'Release with deadline' });
    const withoutDates = await request.get(`/api/boards/${importedId}/export/pivotal`, {
      headers: { Authorization: `Bearer ${user.token}` },
      params: { fields: 'labels', cardId: release._id },
    });
    expect(withoutDates.status()).toBe(200);
    const undatedCSV = Papa.parse(await withoutDates.text(), { header: true, skipEmptyLines: true });
    expect(undatedCSV.errors).toEqual([]);
    expect(undatedCSV.data).toMatchObject([{ Title: 'Release with deadline', Type: 'release', Deadline: '' }]);
    const [checklistHeaders, ...checklistRows] = Papa.parse(datedText, { skipEmptyLines: true }).data;
    const taskColumns = checklistHeaders.flatMap((header, index) => /^Task(?: Status)?$/.test(header) ? [index] : []);
    const storyRow = checklistRows.find(row => row[checklistHeaders.indexOf('Title')] === card.title);
    expect(taskColumns.map(index => storyRow[index])).toEqual(['Review requirements', 'completed', 'Publish notes', 'not completed']);
    expect(storyRow[checklistHeaders.indexOf('Comment')])
      .toBe(`Ready for review (${user.username} - Oct 1, 2026)`);
    const storyFields = title => datedCSV.data.find(story => story.Title === title);
    expect(storyFields(card.title)).toMatchObject({ Estimate: '0', Priority: 'p1 - High' });
    expect(storyFields('Reversed end')).toMatchObject({ Estimate: '', Priority: '' });
    const withoutPeople = await request.get(`/api/boards/${importedId}/export/pivotal`, {
      headers: { Authorization: `Bearer ${user.token}` },
      params: { fields: 'dates,labels', cardId: restored._id },
    });
    expect(withoutPeople.status()).toBe(200);
    const privateCSV = Papa.parse(await withoutPeople.text(), { header: true, skipEmptyLines: true });
    expect(privateCSV.errors).toEqual([]);
    expect(privateCSV.meta.fields).not.toContain('WeKan Release');
    expect(privateCSV.meta.fields).not.toContain('Iteration');
    expect(privateCSV.meta.fields).not.toContain('Comment');
    expect(privateCSV.meta.fields).not.toContain('Task');
    expect(privateCSV.meta.fields).not.toContain('Task Status');
    expect(privateCSV.data).toMatchObject([
      { Title: card.title, Description: '', 'Requested By': '', 'Owned By': '', Estimate: '', Priority: '' },
    ]);
    const blocker = db.findOne('cards', { boardId: importedId, title: 'Start only' });
    expect(restored.cardDependencies).toEqual([
      expect.objectContaining({ cardId: blocker._id, type: 'is-blocked-by' }),
    ]);
    for (const title of ['Start only', 'End only']) {
      const story = db.findOne('cards', { boardId: importedId, title });
      expect(story.scrum.sprintId).toBe(combined._id);
    }
  } finally {
    db.deleteMany('scrumReleases', { boardId });
    if (importedId) {
      db.deleteMany('scrumReleases', { boardId: importedId });
      db.deleteMany('scrumSprints', { boardId: importedId });
      db.cleanup({ boardIds: [importedId] });
    }
    db.deleteOne('scrumSprints', { _id: sprintId });
  }
});

test('Pivotal estimates without iterations configure points without enabling Scrum', async ({ loggedInPage: page }) => {
  let importedId;
  try {
    await navigateInApp(page, '/import/pivotal');
    await page.locator('#import-textarea').fill('Title,Current State,Estimate,Type,Custom Column\nSized story,unstarted,2.5,BUG,ignored\nUnknown state,unexpected,,unknown-kind\nBlank state,,,\n,started,8,release');
    await page.locator('.js-import-without-mapping').click();
    const report = await waitForImportedBoard(page);
    importedId = page.url().match(/\/b\/([^/]+)/)[1];

    const points = db.findOne('customFields', { boardIds: importedId, name: 'Story points' });
    const imported = db.findOne('boards', { _id: importedId });
    expect(imported.scrum).toMatchObject({
      estimateSource: 'customField', estimateCustomFieldId: points._id, estimateUnit: 'points',
    });
    expect(imported.scrum.enabled ?? false).toBe(false);
    expect(db.find('scrumSprints', { boardId: importedId })).toHaveLength(0);
    const story = db.findOne('cards', { boardId: importedId, title: 'Sized story' });
    expect(story.customFields).toContainEqual(expect.objectContaining({ _id: points._id, value: 2.5 }));
    expect(report.join(' ')).toContain('Pivotal Tracker state "unexpected"');
    expect(report.join(' ')).toContain('Pivotal Tracker does not write a "custom column" column');
    expect(db.findOne('customFields', { boardIds: importedId, name: 'Custom Column' })).toBeNull();
    expect(report.join(' ')).toContain('a Pivotal Tracker story without a title is not imported');
    expect(db.find('cards', { boardId: importedId })).toHaveLength(3);
    expect(report.join(' ')).toContain('Pivotal Tracker type "unknown-kind"');
    for (const [title, type] of [['Sized story', 'bug'], ['Unknown state', 'feature'], ['Blank state', 'feature']]) {
      const card = db.findOne('cards', { boardId: importedId, title });
      const label = imported.labels.find(candidate => candidate.name === type);
      expect(card.labelIds).toEqual([label._id]);
    }
    const workflow = db.find('lists', { boardId: importedId }).sort((left, right) => left.sort - right.sort);
    expect(workflow.map(list => list.title)).toEqual(['Unscheduled', 'Unstarted']);
    for (const [title, listTitle] of [['Unknown state', 'Unstarted'], ['Blank state', 'Unscheduled']]) {
      const card = db.findOne('cards', { boardId: importedId, title });
      expect(db.findOne('lists', { _id: card.listId, boardId: importedId }).title).toBe(listTitle);
    }
  } finally {
    if (importedId) db.cleanup({ boardIds: [importedId] });
  }
});

test('Pivotal import can omit Scrum while preserving estimates', async ({ loggedInPage: page }) => {
  let boardId;
  try {
    await navigateInApp(page, '/import/pivotal');
    await page.locator('#import-textarea').fill('Title,Current State,Estimate,Iteration,WeKan Release\nSized story,unstarted,2.5,12,Ignored');
    await page.getByRole('checkbox', { name: 'Scrum settings' }).uncheck();
    await page.locator('.js-import-without-mapping').click();
    await waitForImportedBoard(page);
    boardId = new URL(page.url()).pathname.split('/')[2];
    const card = db.findOne('cards', { boardId, title: 'Sized story' });
    const field = db.findOne('customFields', { boardIds: boardId, name: 'Story points' });
    expect(card.customFields).toContainEqual(expect.objectContaining({ _id: field._id, value: 2.5 }));
    expect(db.find('scrumReleases', { boardId })).toHaveLength(0);
    expect(card.scrum?.sprintId).toBeUndefined();
    expect(db.find('scrumSprints', { boardId })).toHaveLength(0);
    expect(db.findOne('boards', { _id: boardId }).scrum?.estimateCustomFieldId).toBeFalsy();
  } finally {
    if (boardId) {
      db.deleteMany('scrumSprints', { boardId });
      db.cleanup({ boardIds: [boardId] });
    }
  }
});

test('Pivotal people mapping retains the Scrum import selection', async ({ loggedInPage: page, user }) => {
  let boardId;
  try {
    await navigateInApp(page, '/import/pivotal');
    await page.locator('#import-textarea').fill(
      'Title,Current State,Iteration,Owned By\nMapped story,unstarted,12,External owner',
    );
    await page.getByRole('checkbox', { name: 'Scrum settings' }).uncheck();
    await page.locator('.js-import-members-mode[data-mode="map"]').click();
    await page.locator('form:has(#import-textarea) [type="submit"]:visible').first().click();
    const mapping = page.locator('.map-members');
    await mapping.locator('input[type="text"]').fill(user.username);
    await mapping.locator('[type="submit"]').first().click();
    await waitForImportedBoard(page);
    boardId = new URL(page.url()).pathname.split('/')[2];
    const card = db.findOne('cards', { boardId, title: 'Mapped story' });
    expect([...(card.members ?? []), ...(card.assignees ?? [])]).toContain(user.id);
    expect(card.scrum?.sprintId).toBeUndefined();
    expect(db.find('scrumSprints', { boardId })).toHaveLength(0);
  } finally {
    if (boardId) {
      db.deleteMany('scrumSprints', { boardId });
      db.cleanup({ boardIds: [boardId] });
    }
  }
});

test('Pivotal import method can omit Scrum while preserving estimates', async ({ loggedInPage: page }) => {
  const boards = [];
  const csv = 'Title,Current State,Estimate,Iteration\nSized story,unstarted,2.5,12';
  try {
    const imported = await page.evaluate(input => Meteor.callAsync('importBoard', input,
      { importFields: ['custom-fields'] }, 'pivotal'), csv);
    const boardId = typeof imported === 'string' ? imported : imported.boardId;
    boards.push(boardId);
    const card = db.findOne('cards', { boardId, title: 'Sized story' });
    const field = db.findOne('customFields', { boardIds: boardId, name: 'Story points' });
    expect(card.customFields).toContainEqual(expect.objectContaining({ _id: field._id, value: 2.5 }));
    expect(card.scrum?.sprintId).toBeUndefined();
    expect(db.find('scrumSprints', { boardId })).toHaveLength(0);
    expect(db.findOne('boards', { _id: boardId }).scrum?.estimateCustomFieldId).toBeFalsy();
    const withScrum = await page.evaluate(input => Meteor.callAsync('importBoard', input,
      { importFields: ['custom-fields', 'scrum'] }, 'pivotal'), csv);
    const plannedBoard = typeof withScrum === 'string' ? withScrum : withScrum.boardId;
    boards.push(plannedBoard);
    const plannedCard = db.findOne('cards', { boardId: plannedBoard, title: 'Sized story' });
    const plannedField = db.findOne('customFields', { boardIds: plannedBoard, name: 'Story points' });
    const sprint = db.findOne('scrumSprints', { boardId: plannedBoard, 'provenance.recordId': '12' });
    expect(plannedCard.scrum?.sprintId).toBe(sprint._id);
    expect(plannedCard.customFields).toContainEqual(expect.objectContaining({ _id: plannedField._id, value: 2.5 }));
    expect(db.findOne('boards', { _id: plannedBoard }).scrum).toMatchObject({
      enabled: true, estimateCustomFieldId: plannedField._id, estimateSource: 'customField', estimateUnit: 'points',
    });
  } finally {
    for (const boardId of boards) {
      db.deleteMany('scrumSprints', { boardId });
      db.cleanup({ boardIds: [boardId] });
    }
  }
});

test('Todoist CSV preserves simple repeats with separate deadlines when dates are selected', async ({ loggedInPage: page }) => {
  let boardId;
  try {
    await navigateInApp(page, '/import/todoist');
    await page.locator('#import-textarea').fill([
      'TYPE,CONTENT,INDENT,DATE,DATE_LANG,DEADLINE,TIMEZONE',
      'section,Work,,,,,',
      'task,Daily,1,every day,en,,UTC',
      'task,Weekly,1,Every Week,en,2027-01-03,UTC',
      'task,Monthly,1,every month,en,,UTC',
      'task,Monday,1,every monday,en,,UTC',
      'task,Window,1,2027-02-01,en,2027-02-08,UTC',
    ].join('\n'));
    await page.locator('.js-import-without-mapping').click();
    await waitForImportedBoard(page);
    boardId = new URL(page.url()).pathname.split('/')[2];
    const cards = db.find('cards', { boardId });
    expect(cards).toHaveLength(5);
    const intervals = { Daily: 'daily', Weekly: 'weekly', Monthly: 'monthly' };
    for (const card of cards) {
      expect(card.recurrenceInterval || undefined, card.title).toBe(intervals[card.title]);
      expect(Boolean(card.lastRecurrenceAt), card.title).toBe(Boolean(intervals[card.title]));
    }
    const rows = async fields => {
      const response = await page.request.get('/api/boards/' + boardId + '/export/todoist?fields=' + fields);
      expect(response.status()).toBe(200);
      const csv = require('papaparse').parse(await response.text(), { header: true, skipEmptyLines: true });
      return Object.fromEntries(csv.data.map(row => [row.CONTENT, row]));
    };
    const dates = await rows('dates');
    expect(dates.Daily.DATE).toBe('every day');
    expect(dates.Weekly).toMatchObject({ DATE: 'every week', DATE_LANG: 'en', DEADLINE: '2027-01-03' });
    expect(dates.Monthly.DATE).toBe('every month');
    expect(dates.Monday.DATE).toBe('');
    expect(dates.Window).toMatchObject({ DATE: '2027-02-01', DEADLINE: '2027-02-08' });
    expect((await rows('labels')).Weekly).toMatchObject({ DATE: '', DEADLINE: '' });
  } finally { if (boardId) db.cleanup({ boardIds: [boardId] }); }
});

test('Org mode restores active repeaters and exports them with deadlines', async ({ loggedInPage: page }) => {
  let boardId;
  try {
    await navigateInApp(page, '/import/orgmode');
    await page.locator('#import-textarea').fill([
      '#+TITLE: Planning', '* Work',
      '** TODO Daily', '   DEADLINE: <2027-01-01 Fri +1d>',
      '** TODO Weekly', '   DEADLINE: <2027-01-02 Sat 14:30 ++1w>',
      '** TODO Monthly', '   SCHEDULED: <2027-01-03 Sun .+1m> DEADLINE: <2027-01-04 Mon>',
      '** DONE Finished', '   DEADLINE: <2027-01-05 Tue +1d>',
      '** TODO Delay', '   DEADLINE: <2027-01-06 Wed +1w -2d>',
      '** TODO Longer', '   DEADLINE: <2027-01-07 Thu +2w>',
      '** TODO Closed', '   CLOSED: [2027-01-08 Fri +1m]',
      '** TODO Scheduled', '   SCHEDULED: <2027-01-09 Sat +1w>',
    ].join('\n'));
    await page.locator('.js-import-without-mapping').click();
    await waitForImportedBoard(page);
    boardId = new URL(page.url()).pathname.split('/')[2];
    const cards = db.find('cards', { boardId });
    expect(cards).toHaveLength(8);
    const intervals = { Daily: 'daily', Weekly: 'weekly', Monthly: 'monthly', Scheduled: 'weekly' };
    for (const card of cards) {
      const interval = intervals[card.title];
      expect(card.recurrenceInterval || undefined, card.title).toBe(interval);
      expect(Boolean(card.lastRecurrenceAt), card.title).toBe(Boolean(interval));
    }
    const url = '/api/boards/' + boardId + '/export/orgmode?fields=';
    const dates = await page.request.get(url + 'dates');
    expect(dates.status()).toBe(200);
    const org = await dates.text();
    expect(org).toContain('DEADLINE: <2027-01-01 Fri +1d>');
    expect(org).toContain('DEADLINE: <2027-01-02 Sat 14:30 +1w>');
    expect(org).toContain('SCHEDULED: <2027-01-03 Sun> DEADLINE: <2027-01-04 Mon +1m>');
    expect(org).toContain('SCHEDULED: <2027-01-09 Sat +1w>');
    expect(org.match(/\+1[dwm]/g)).toHaveLength(4);
    const labels = await page.request.get(url + 'labels');
    expect(labels.status()).toBe(200);
    expect(await labels.text()).not.toContain('DEADLINE:');
  } finally { if (boardId) db.cleanup({ boardIds: [boardId] }); }
});

test('Obsidian exports imported repeats only with dates and only for open cards', async ({ loggedInPage: page }) => {
  let boardId;
  try {
    await navigateInApp(page, '/import/obsidian');
    await page.locator('#import-textarea').fill([
      '---', 'kanban-plugin: board', '---', '', '## Work', '',
      '- [ ] Morning 🔁 every day #home',
      '- [ ] Review @{2027-01-02} 🔁 every week',
      '- [ ] Rent 🔁 every month',
      '- [x] Finished 🔁 every day',
      '- [ ] Rare 🔁 every other week',
    ].join('\n'));
    await page.locator('.js-import-without-mapping').click();
    await waitForImportedBoard(page);
    boardId = new URL(page.url()).pathname.split('/')[2];
    const cards = db.find('cards', { boardId });
    expect(cards.map(card => card.title).sort()).toEqual(['Finished', 'Morning', 'Rare', 'Rent', 'Review']);
    for (const [title, interval] of [['Morning','daily'], ['Review','weekly'], ['Rent','monthly'], ['Finished'], ['Rare']]) {
      const card = cards.find(entry => entry.title === title);
      expect(card.recurrenceInterval || undefined, title).toBe(interval);
      expect(Boolean(card.lastRecurrenceAt), title).toBe(Boolean(interval));
    }
    const url = '/api/boards/' + boardId + '/export/obsidian?fields=';
    const dates = await page.request.get(url + 'dates');
    expect(dates.status()).toBe(200);
    const markdown = await dates.text();
    expect(markdown).toContain('Morning 🔁 every day');
    expect(markdown).toContain('Review @{2027-01-02} 🔁 every week');
    expect(markdown).toContain('Rent 🔁 every month');
    expect(markdown.match(/🔁/gu)).toHaveLength(3);
    const labels = await page.request.get(url + 'labels');
    expect(labels.status()).toBe(200);
    const text = await labels.text();
    expect(text).toContain('Morning #home');
    expect(text).not.toContain('🔁');
  } finally { if (boardId) db.cleanup({ boardIds: [boardId] }); }
});

test('Taskwarrior repeats only the latest open instance of each series', async ({ loggedInPage: page }) => {
  const cases = [
    ['Older', 'weekly', 'a', '20260101'],
    ['Latest', '1w', 'a', '20260108', 'weekly'],
    ['Tie', 'weekly', 'a', '20260108'],
    ['Finished', 'weekly', 'a', '20260115'],
    ['First', 'P1M', 'b', '20260110', 'monthly'],
    ['Earlier', 'monthly', 'b', '20260102'],
    ['Standalone', 'daily', '', '20260103', 'daily'],
    ['Unsupported', '2w'],
    ['Limited', 'daily'],
  ];
  let boardId;
  try {
    await navigateInApp(page, '/import/taskwarrior');
    const tasks = cases.map(([description, recur, parent, day], index) => ({
      uuid: 'instance-' + index, description, recur, parent,
      status: description === 'Finished' ? 'completed' : 'pending',
      due: day && day + 'T120000Z', entry: '20200101T000000Z',
      until: description === 'Limited' ? '20270101T120000Z' : undefined,
    }));
    tasks.push({ uuid: 'a', status: 'recurring', recur: 'weekly' });
    await page.locator('#import-textarea').fill(JSON.stringify(tasks));
    const started = Date.now() - 1000;
    await page.locator('.js-import-without-mapping').click();
    await waitForImportedBoard(page);
    boardId = new URL(page.url()).pathname.split('/')[2];
    const cards = db.find('cards', { boardId });
    expect(cards).toHaveLength(cases.length);
    for (const [title, , , , interval] of cases) {
      const card = cards.find(entry => entry.title === title);
      expect(card.recurrenceInterval || undefined, title).toBe(interval);
      if (interval) {
        const last = new Date(card.lastRecurrenceAt).getTime();
        expect(last, title).toBeGreaterThanOrEqual(started);
        expect(last, title).toBeLessThanOrEqual(Date.now());
      } else expect(card.lastRecurrenceAt).toBeFalsy();
    }
  } finally { if (boardId) db.cleanup({ boardIds: [boardId] }); }
});

test('TickTick CSV restores supported repeat rules and skips finished or restricted schedules', async ({ loggedInPage: page }) => {
  const cases = [
    ['Daily', 'FREQ=DAILY', 'daily'],
    ['Weekly', 'RRULE:FREQ=WEEKLY;INTERVAL=1;BYDAY=MO', 'weekly'],
    ['Monthly', 'freq=monthly;bymonthday=15', 'monthly'],
    ['Finished', 'FREQ=DAILY'],
    ['Fortnightly', 'FREQ=WEEKLY;INTERVAL=2'],
    ['Weekdays', 'FREQ=WEEKLY;BYDAY=MO,WE'],
    ['Limited', 'FREQ=DAILY;COUNT=3'],
    ['Yearly', 'FREQ=YEARLY'],
    ['Invalid day', 'FREQ=WEEKLY;BYDAY=XX'],
    ['Invalid date', 'FREQ=MONTHLY;BYMONTHDAY=32'],
    ['Duplicate', 'FREQ=MONTHLY;FREQ=DAILY'],
  ];
  let boardId;
  try {
    await navigateInApp(page, '/import/ticktick');
    const papa = require('papaparse');
    await page.locator('#import-textarea').fill(papa.unparse([
      ['Folder Name', 'List Name', 'Title', 'Repeat', 'Created Time', 'Status', 'Completed Time'],
      ...cases.map(([title, rule]) => ['', 'Work', title, rule, '2020-01-01T10:00:00+0000',
        title === 'Finished' ? '1' : '0', title === 'Finished' ? '2021-01-01T10:00:00+0000' : '']),
    ]));
    const started = Date.now() - 1000;
    await page.locator('.js-import-without-mapping').click();
    await waitForImportedBoard(page);
    boardId = new URL(page.url()).pathname.split('/')[2];
    const cards = db.find('cards', { boardId });
    expect(cards).toHaveLength(cases.length);
    const response = await page.request.get(`/api/boards/${boardId}/export/ticktick?fields=dates`);
    expect(response.status()).toBe(200);
    const csv = await response.text();
    const rows = papa.parse(csv.slice(csv.indexOf('"Folder Name"')), { header: true, skipEmptyLines: true }).data;
    for (const [title, , interval] of cases) {
      const card = cards.find(entry => entry.title === title);
      expect(card.recurrenceInterval || undefined, title).toBe(interval);
      if (interval) {
        const last = new Date(card.lastRecurrenceAt).getTime();
        expect(last, title).toBeGreaterThanOrEqual(started);
        expect(last, title).toBeLessThanOrEqual(Date.now());
      } else expect(card.lastRecurrenceAt).toBeFalsy();
      expect(rows.find(row => row.Title === title).Repeat, title)
        .toBe(interval ? `RRULE:FREQ=${interval.toUpperCase()};INTERVAL=1` : '');
    }
  } finally { if (boardId) db.cleanup({ boardIds: [boardId] }); }
});

test('TickTick CSV preserves timed dates and ignores stale completion timestamps', async ({ loggedInPage: page }) => {
  let boardId;
  try {
    await navigateInApp(page, '/import/ticktick');
    await page.locator('#import-textarea').fill([
      'Folder Name,List Name,Title,Status,Start Date,Due Date,Created Time,Completed Time,Is All Day,Timezone',
      ',Tasks,Finished,1,2026-02-02T00:15:00+0530,2026-02-03T22:30:00-03:30,2026-01-31T12:30:00+0200,2026-02-03T23:15:00-0330,false,UTC',
      ',Tasks,Open,0,2026-03-01T10:15:00+0000,2026-03-05T13:00:00+0000,2026-02-28T15:00:00+0000,2026-03-03T11:00:00+0000,true,UTC',
      ',Tasks,Helsinki,0,2026-03-28T21:30:00+0000,2026-03-29T21:30:00+0000,,,true,Europe/Helsinki',
      ',Tasks,Unknown,0,2026-04-01T22:30:00+0000,,,,true,Mars/Base',
      ',Tasks,Invalid,1,bad,bad,bad,bad,false,UTC',
    ].join('\n'));
    await page.locator('.js-import-without-mapping').click();
    await waitForImportedBoard(page);
    boardId = new URL(page.url()).pathname.split('/')[2];
    const byTitle = title => db.findOne('cards', { boardId, title });
    const dates = card => ['startAt', 'dueAt', 'createdAt', 'endAt'].map(key =>
      card[key] == null ? null : new Date(card[key]).toISOString());
    expect(dates(byTitle('Finished'))).toEqual([
      '2026-02-01T18:45:00.000Z', '2026-02-04T02:00:00.000Z',
      '2026-01-31T10:30:00.000Z', '2026-02-04T02:45:00.000Z',
    ]);
    expect(dates(byTitle('Open'))).toEqual([
      '2026-03-01T00:00:00.000Z', '2026-03-05T00:00:00.000Z', '2026-02-28T15:00:00.000Z', null,
    ]);
    expect(dates(byTitle('Helsinki')).slice(0, 2)).toEqual([
      '2026-03-28T00:00:00.000Z', '2026-03-30T00:00:00.000Z',
    ]);
    expect(dates(byTitle('Unknown'))[0]).toBe('2026-04-01T00:00:00.000Z');
    expect(dates(byTitle('Invalid'))).toEqual([null, null, expect.any(String), null]);
    const response = await page.request.get(`/api/boards/${boardId}/export/ticktick?fields=dates`);
    expect(response.status()).toBe(200);
    const csv = await response.text();
    const rows = require('papaparse').parse(csv.slice(csv.indexOf('"Folder Name"')), { header: true, skipEmptyLines: true }).data;
    expect(rows.find(row => row.Title === 'Finished')).toMatchObject({
      'Start Date': '2026-02-01T18:45:00+0000', 'Due Date': '2026-02-04T02:00:00+0000',
      'Created Time': '2026-01-31T10:30:00+0000', 'Completed Time': '2026-02-04T02:45:00+0000', Status: '1',
    });
    expect(rows.find(row => row.Title === 'Open')).toMatchObject({ 'Is All Day': 'true', 'Completed Time': '', Status: '0' });
  } finally { if (boardId) db.cleanup({ boardIds: [boardId] }); }
});

test('TickTick CSV keeps the board name and unmapped priority values', async ({ request, board, user }) => {
  const { boardId } = board;
  const title = db.findOne('boards', { _id: boardId }).title;
  const cards = db.find('cards', { boardId, archived: { $ne: true } });
  const definitions = ['Folder', 'Priority', 'Batch'].map(name => ({
    _id: db.uid('field'), name, type: 'text', boardIds: [boardId],
  }));
  try {
    db.insertMany('customFields', definitions);
    for (const [index, priority] of ['Urgent, "P0"', 'High'].entries()) {
      const values = ['Office', priority, 'Blue'];
      db.updateOne('cards', { _id: cards[index]._id }, { $set: {
        description: 'Original notes',
        customFields: definitions.map(({ _id }, i) => ({ _id, value: values[i] })),
      } });
    }
    for (const fields of ['description,custom-fields', 'custom-fields', 'description']) {
      const response = await request.get(`/api/boards/${boardId}/export/ticktick`, {
        headers: { Authorization: `Bearer ${user.token}` }, params: { fields },
      });
      expect(response.status()).toBe(200);
      const csv = await response.text();
      const parsed = require('papaparse').parse(csv.slice(csv.indexOf('"Folder Name"')), { header: true, skipEmptyLines: true });
      expect(parsed.errors).toEqual([]);
      for (const row of parsed.data) expect(row['List Name']).toBe(title);
      for (const index of [0, 1]) {
        const row = parsed.data.find(entry => entry.Title === cards[index].title);
        const selected = fields.includes('custom-fields');
        expect(row['Folder Name']).toBe(selected ? 'Office' : '');
        expect(row.Priority).toBe(selected && index === 1 ? '5' : '0');
        const lines = fields.includes('description') ? ['Original notes'] : [];
        if (selected && index === 0) lines.push('Priority: Urgent, "P0"');
        if (selected) lines.push('Batch: Blue');
        expect(row.Content.split('\n').sort()).toEqual(lines.sort());
      }
    }
  } finally { db.deleteMany('customFields', { _id: { $in: definitions.map(field => field._id) } }); }
});

test('todo.txt restores selected parents and typed dependencies after reordering', async ({ loggedInPage: page, board }) => {
  const { boardId } = board;
  const parent = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const child = db.findOne('cards', { boardId, title: 'Beta Card' });
  db.updateOne('cards', { _id: child._id }, { $set: {
    parentId: parent._id, cardDependencies: [{ cardId: parent._id, type: 'is-blocked-by' }],
  } });
  let imported;
  try {
    for (const fields of ['', 'description', 'subtasks', 'dependencies', 'subtasks,dependencies']) {
      const response = await page.request.get(`/api/boards/${boardId}/export/todotxt`, { params: { fields } });
      expect(response.status()).toBe(200);
      const payload = await response.text();
      expect(payload).not.toContain(parent._id);
      expect(payload).not.toContain(child._id);
      expect(payload.includes('wekan-parent:')).toBe(fields.includes('subtasks'));
      expect(payload.includes('wekan-link:')).toBe(fields.includes('dependencies'));
      if (fields !== 'subtasks,dependencies') continue;
      const lines = payload.trim().split('\n').reverse();
      lines.push('Cycle A wekan-id:901 wekan-parent:902', 'Cycle B wekan-id:902 wekan-parent:901',
        'Orphan wekan-id:903 wekan-parent:999 wekan-link:999,blocks wekan-link:903,blocks');
      await navigateInApp(page, '/import/todotxt');
      await page.locator('#import-textarea').fill(lines.join('\n'));
      await page.locator('form:has(#import-textarea) [type="submit"]:visible').first().click();
      await waitForImportedBoard(page);
      imported = new URL(page.url()).pathname.split('/')[2];
      const read = title => db.findOne('cards', { boardId: imported, title });
      const newParent = read(parent.title);
      expect(read(child.title)).toMatchObject({
        parentId: newParent._id, cardDependencies: [{ cardId: newParent._id, type: 'is-blocked-by' }],
      });
      for (const title of ['Cycle A', 'Cycle B', 'Orphan']) {
        expect(read(title).parentId ?? '').toBe('');
        expect(read(title).cardDependencies ?? []).toEqual([]);
      }
    }
  } finally {
    if (imported) db.cleanup({ boardIds: [imported] });
  }
});

test('todo.txt round trips comment threads with optional authors and timestamps', async ({ loggedInPage: page, board, user, user2 }) => {
  const { boardId } = board;
  const { _id: cardId, title } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const member = db.findOne('boards', { _id: boardId }).members.find(row => row.userId === user.id);
  db.updateOne('boards', { _id: boardId }, { $push: { members: { ...member, userId: user2.id, isAdmin: false } } });
  const root = { _id: db.uid('comment'), boardId, cardId, userId: user2.id,
    text: 'Review: 50%_行\n+tag @person', createdAt: new Date('2025-01-02T03:04:05Z') };
  const reply = { ...root, _id: db.uid('comment'), text: 'Reply: %20', parentId: root._id,
    createdAt: new Date('2025-01-03T03:04:05Z') };
  let imported;
  try {
    db.insertMany('card_comments', [reply, root]);
    for (const fields of ['', 'dates,people', 'comments', 'comments,dates', 'comments,people', 'comments,dates,people']) {
      const response = await page.request.get(`/api/boards/${boardId}/export/todotxt`, { params: { fields } });
      expect(response.status()).toBe(200);
      const payload = await response.text();
      const selected = fields.includes('comments');
      expect(payload.includes('wekan-author:')).toBe(selected && fields.includes('people'));
      expect(payload.includes('wekan-posted:')).toBe(selected && fields.includes('dates'));
      expect(payload).not.toContain(root._id);
      expect(payload.match(/ wekan-comment:/g) || []).toHaveLength(selected ? 2 : 0);
      if (fields !== 'comments,dates,people') continue;
      await navigateInApp(page, '/import/todotxt');
      await page.locator('#import-textarea').fill(payload);
      await page.locator('.js-import-members-mode[data-mode="map"]').click();
      await page.locator('form:has(#import-textarea) [type="submit"]:visible').first().click();
      await page.locator('.mapping-item', { hasText: user2.username }).locator('input[type="text"]').fill(user2.username);
      await page.locator('.map-members form input[type="submit"]').click();
      await waitForImportedBoard(page);
      imported = new URL(page.url()).pathname.split('/')[2];
      const card = db.findOne('cards', { boardId: imported, title });
      const comments = db.find('card_comments', { cardId: card._id });
      expect(comments).toHaveLength(2);
      const parent = comments.find(row => row.text === root.text);
      expect(parent.userId).toBe(user2.id);
      expect(new Date(parent.createdAt).toISOString()).toBe(root.createdAt.toISOString());
      expect(comments.find(row => row.text === reply.text)).toMatchObject({ parentId: parent._id, userId: user2.id });
    }
  } finally {
    if (imported) db.cleanup({ boardIds: [imported] });
    db.deleteMany('card_comments', { _id: { $in: [root._id, reply._id] } });
  }
});

test('todo.txt round trips selected checklists and item completion', async ({ loggedInPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId, title } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const due = new Date('2032-05-06T14:15:16.000Z');
  const names = ['Review: 50%_行', 'Empty', 'Publish'];
  const checks = names.map((name, sort) => ({ _id: db.uid('check'), boardId, cardId, title: name, sort }));
  let imported;
  try {
    db.insertMany('checklists', checks);
    const tasks = [['First: +tag', false], ['Next_行\n50%', true], ['Publish now', false]];
    db.insertMany('checklistItems', tasks.map(([caption, isFinished], sort) => ({
      _id: db.uid('item'), boardId, cardId, checklistId: checks[sort === 2 ? 2 : 0]._id,
      title: caption, isFinished, sort,
      ...(sort === 1 ? { dueAt: due, assigneeId: user.id } : {}),
    })).reverse());
    for (const fields of ['', 'dates,people', 'checklists', 'checklists,dates', 'checklists,people', 'checklists,dates,people']) {
      const response = await page.request.get(`/api/boards/${boardId}/export/todotxt`, { params: { fields } });
      expect(response.status()).toBe(200);
      const payload = await response.text();
      expect(payload.includes('wekan-item-due:')).toBe(fields.includes('checklists') && fields.includes('dates'));
      expect(payload.includes('wekan-item-assignee:')).toBe(fields.includes('checklists') && fields.includes('people'));
      if (!fields.includes('checklists')) {
        expect(payload).not.toContain('wekan-checklist:');
        expect(payload).not.toContain('Publish now');
        continue;
      }
      const line = payload.split('\n').find(row => row.includes(title));
      expect(line.match(/ wekan-checklist:/g)).toHaveLength(3);
      if (fields !== 'checklists,dates,people') continue;
      expect(line).toContain('wekan-open:First%3A%20+tag');
      await navigateInApp(page, '/import/todotxt');
      await page.locator('#import-textarea').fill(
        payload.replace('wekan-open:First%3A%20+tag', '$& wekan-item-due:invalid'),
      );
      await page.locator('.js-import-members-mode[data-mode="map"]').click();
      await page.locator('form:has(#import-textarea) [type="submit"]:visible').first().click();
      await page.locator('.mapping-item', { hasText: user.username }).locator('input[type="text"]').fill(user.username);
      await page.locator('.map-members form input[type="submit"]').click();
      await waitForImportedBoard(page);
      imported = new URL(page.url()).pathname.split('/')[2];
      const result = db.findOne('cards', { boardId: imported, title });
      const bySort = (a, b) => a.sort - b.sort;
      const lists = db.find('checklists', { cardId: result._id }).sort(bySort);
      expect(lists.map(list => list.title)).toEqual(names);
      const [open, completed] = db.find('checklistItems', { checklistId: lists[0]._id }).sort(bySort);
      expect(open.assigneeId ?? '').toBe('');
      expect(open.dueAt ?? null).toBeNull();
      expect(completed.assigneeId).toBe(user.id);
      expect(new Date(completed.dueAt).toISOString()).toBe(due.toISOString());
      const items = lists.map(list => db.find('checklistItems', { checklistId: list._id }).sort(bySort)
        .map(item => [item.title, item.isFinished]));
      expect(items).toEqual([tasks.slice(0, 2), [], tasks.slice(2)]);
    }
  } finally {
    if (imported) db.cleanup({ boardIds: [imported] });
    for (const { _id } of checks) {
      db.deleteMany('checklistItems', { checklistId: _id });
      db.deleteOne('checklists', { _id });
    }
  }
});

test('todo.txt preserves selected descriptions and custom fields without changing task titles', async ({ loggedInPage: page, board }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const fields = [
    ['Priority', 'text', 'B'], ['Cost', 'number', 0], ['Approved', 'checkbox', false],
    ['Client_ID', 'text', 'Team:  50%\nNext_行 %0A %20\tOK'],
  ].map(([name, type, value]) => ({ _id: db.uid('field'), name, type, value }));
  const description = 'Review:  100%_done\n+project @person due:2030-01-01\t%0A 日本語';
  const imported = [];
  try {
    for (const { _id, name, type } of fields) {
      db.insertOne('customFields', { _id, name, type, boardIds: [boardId] });
    }
    db.updateOne('cards', { _id: card._id }, { $set: { description, customFields: fields.map(({ _id, value }) => ({ _id, value })) } });
    for (const selection of ['', 'description', 'custom-fields', 'description,custom-fields']) {
      const response = await page.request.get(`/api/boards/${boardId}/export/todotxt`, { params: { fields: selection } });
      expect(response.status()).toBe(200);
      const payload = await response.text();
      const line = payload.split('\n').find(row => row.includes(card.title));
      const withNotes = selection.includes('description');
      const withFields = selection.includes('custom-fields');
      expect(line.includes('wekan-description:')).toBe(withNotes);
      expect(payload).not.toContain('\n+project');
      if (!selection) continue;
      if (withFields) {
        expect(line).toMatch(/^\(B\) /);
        expect(line.match(/ wekan-field:/g)).toHaveLength(3);
        expect(line).toContain('Next%5F行%20%250A%20%2520%09OK');
      } else {
        expect(payload).not.toContain('wekan-field:');
        expect(payload).not.toContain('Team');
      }
      await navigateInApp(page, '/import/todotxt');
      await page.locator('#import-textarea').fill(payload);
      await page.locator('form:has(#import-textarea) [type="submit"]:visible').first().click();
      await waitForImportedBoard(page);
      const id = new URL(page.url()).pathname.split('/')[2];
      imported.push(id);
      const result = db.findOne('cards', { boardId: id, title: card.title });
      if (!withFields) {
        expect(result.description).toBe(description);
        continue;
      }
      if (withNotes) expect(result.description.startsWith(description + '\n')).toBe(true);
      else expect(result.description).not.toContain('100%_done');
      for (const { name, value } of fields.slice(1)) expect(result.description).toContain(`${name}: ${value}`);
    }
  } finally {
    if (imported.length) db.cleanup({ boardIds: imported });
    db.deleteMany('customFields', { _id: { $in: fields.map(field => field._id) } });
  }
});

for (const [source, format] of [['todotxt', 'todo.txt'], ['markdown', 'Markdown'], ['obsidian', 'Obsidian'], ['tasksorg', 'Tasks.org'], ['superproductivity', 'Super Productivity'], ['kanri', 'Kanri'], ['nullboard', 'Nullboard'], ['opml', 'OPML'], ['leo', 'Leo'], ['orgmode', 'Org mode'], ['taskwarrior', 'Taskwarrior'], ['ticktick', 'TickTick CSV']]) {
  test(`${format} round trips selected people without changing standard backups`, async ({ boardPage: page, board, user, user2 }) => {
    const { boardId } = board;
    const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
    const member = db.findOne('boards', { _id: boardId }).members.find(row => row.userId === user.id);
    db.updateOne('boards', { _id: boardId }, { $push: { members: { ...member, userId: user2.id, isAdmin: false } } });
    db.updateOne('cards', { _id: card._id }, { $set: { assignees: [user2.id], members: [user.id, user2.id] } });
    const path = `/api/boards/${boardId}/export/${source}`;
    let imported;
    try {
      for (const fields of ['', 'description', 'people']) {
        const response = await page.request.get(path, { params: { fields } });
        expect(response.status()).toBe(200);
        const payload = await response.text();
        if (source === 'todotxt') {
          if (fields !== 'people') {
            expect(payload).not.toContain('wekan-assignee:');
            continue;
          }
          const line = payload.split('\n').find(row => row.includes(card.title));
          const people = [...line.matchAll(/ wekan-assignee:(\S+)/g)].map(match => decodeURIComponent(match[1]));
          expect(people).toEqual([user2.username, user.username]);
        } else if (['markdown', 'obsidian'].includes(source)) {
          const markers = [...payload.matchAll(/<!-- wekan:assignees (.+) -->/g)];
          if (fields !== 'people') {
            expect(markers).toHaveLength(0);
            continue;
          }
          expect(markers.map(match => JSON.parse(match[1]))).toContainEqual([user2.username, user.username]);
        } else if (['tasksorg', 'superproductivity', 'kanri', 'nullboard'].includes(source)) {
          if (fields !== 'people') {
            expect(payload).not.toContain('wekanAssignees');
            expect(payload).not.toContain(user2.username);
            continue;
          }
          const data = JSON.parse(payload);
          const row = source === 'tasksorg'
            ? data.data.tasks.map(entry => entry.task).find(task => task.title === card.title)
            : source === 'superproductivity'
            ? Object.values(data.data.task.entities).find(task => task.title === card.title)
            : source === 'kanri'
            ? data.columns.flatMap(column => column.cards).find(entry => entry.name === card.title)
            : data.lists.flatMap(list => list.notes).find(entry => entry.text.startsWith(card.title));
          expect(row.wekanAssignees).toEqual([user2.username, user.username]);
        } else if (source === 'opml' || source === 'leo') {
          if (fields !== 'people') {
            expect(payload).not.toContain('_wekanAssignee');
            expect(payload).not.toContain(user2.username);
            continue;
          }
          expect(payload).toContain(`_wekanAssignee="${user2.username}" _wekanAssignee2="${user.username}"`);
          expect(payload.match(/_wekanAssignee/g)).toHaveLength(2);
        } else if (source === 'orgmode') {
          if (fields !== 'people') {
            expect(payload).not.toContain(':ASSIGNEE');
            expect(payload).not.toContain(user2.username);
            continue;
          }
          expect(payload).toContain(`:ASSIGNEE: ${user2.username}\n   :ASSIGNEE+: ${user.username}`);
          expect(payload.match(/:ASSIGNEE[+]?:/g)).toHaveLength(2);
        } else if (source === 'taskwarrior') {
          const row = JSON.parse(payload).find(entry => entry.description === card.title);
          expect(row).toBeDefined();
          if (fields !== 'people') {
            expect(row).not.toHaveProperty('assigned');
            expect(row).not.toHaveProperty('assigned2');
            expect(payload).not.toContain(user2.username);
            continue;
          }
          expect(row).toMatchObject({ assigned: user2.username, assigned2: user.username });
          expect(row).not.toHaveProperty('assigned3');
        } else {
          const parsed = require('papaparse').parse(payload.slice(payload.indexOf('"Folder Name"')), { header: true, skipEmptyLines: true });
          expect(parsed.errors).toEqual([]);
          const row = parsed.data.find(entry => entry.Title === card.title);
          if (fields !== 'people') {
            expect(row).not.toHaveProperty('Assignee');
            expect(payload).not.toContain(user2.username);
            continue;
          }
          expect(row).toMatchObject({ Assignee: user2.username, 'Assignee 2': user.username });
          expect(row).not.toHaveProperty('Assignee 3');
        }
        await navigateInApp(page, '/import/' + source);
        await page.locator('#import-textarea').fill(payload);
        await page.locator('.js-import-members-mode[data-mode="map"]').click();
        await page.locator('form:has(#import-textarea) [type="submit"]:visible').first().click();
        for (const account of [user, user2]) {
          await page.locator('.mapping-item', { hasText: account.username }).locator('input[type="text"]').fill(account.username);
        }
        await page.locator('.map-members form input[type="submit"]').click();
        await waitForImportedBoard(page);
        imported = new URL(page.url()).pathname.split('/')[2];
        const result = db.findOne('cards', { boardId: imported, title: card.title });
        expect(new Set([...(result.members ?? []), ...(result.assignees ?? [])])).toEqual(new Set([user.id, user2.id]));
      }
    } finally {
      if (imported) db.cleanup({ boardIds: [imported] });
    }
  });

  for (const mode of ['map', 'placeholder', 'me']) {
    test(`${format} imports assignees in ${mode} mode`, async ({ loggedInPage: page, user }) => {
      const person = db.uid('import-person');
      let boardId;
      try {
        await navigateInApp(page, '/import/' + source);
        const attrs = `_wekanAssignee=" ${person} " _wekanAssignee2="${person}"`;
        const names = [` ${person} `, null, 42, person, ''];
        const tasks = [
          { id: 'a', title: 'Review', wekanAssignees: names },
          { id: 'b', title: 'Publish', wekanAssignees: [person] },
          { id: 'c', title: 'Unassigned', wekanAssignees: 'ignored' },
        ];
        const indent = source === 'obsidian' ? '    ' : '  ';
        const todoPerson = 'wekan-assignee:' + person.replaceAll('_', '%5F');
        const input = source === 'todotxt' ? [
          'Review @office ' + todoPerson + ' ' + todoPerson,
          'Publish ' + todoPerson,
          'Unassigned @office +project',
        ].join('\n') : ['markdown', 'obsidian'].includes(source) ? [
          source === 'obsidian' ? '---\nkanban-plugin: board\n---' : '# Board',
          '## Work', '- [ ] Review', indent + '<!-- wekan:assignees ' + JSON.stringify(names) + ' -->',
          '- [ ] Publish', indent + '<!-- wekan:assignees ' + JSON.stringify([person]) + ' -->',
          '- [ ] Unassigned', indent + '<!-- wekan:assignees invalid -->',
        ].join('\n') : source === 'tasksorg' ? JSON.stringify({
          version: 151300, timestamp: 1733100000000, data: {
            tasks: tasks.map(task => ({
              task: { ...task, remoteId: task.id },
              caldavTasks: [{ calendar: 'work', remoteId: task.id, ...(task.id === 'c' ? { remoteParent: 'a' } : {}) }],
            })),
            caldavCalendars: [{ uuid: 'work', name: 'Work' }],
          },
        }) : source === 'superproductivity' ? JSON.stringify({
          timestamp: 1733100000000, crossModelVersion: 4.5, data: {
            project: { ids: ['p'], entities: { p: { id: 'p', title: 'Work', taskIds: ['a', 'b'] } } },
            task: { ids: ['a', 'b', 'c'], entities: Object.fromEntries(tasks.map(task => [task.id, {
              ...task, projectId: 'p', subTaskIds: task.id === 'a' ? ['c'] : [],
              ...(task.id === 'c' ? { parentId: 'a' } : {}),
            }])) },
          },
        }) : source === 'kanri' ? JSON.stringify({
          title: 'Board', columns: [{ title: 'Work', cards: [
            { name: 'Review', wekanAssignees: names }, { name: 'Publish', wekanAssignees: [person] },
            { name: 'Unassigned', wekanAssignees: 'ignored' },
          ] }],
        }) : source === 'nullboard' ? JSON.stringify({
          title: 'Board', format: 20190412, id: 1, revision: 1, lists: [{ title: 'Work', notes: [
            { text: 'Review', wekanAssignees: names }, { text: 'Publish', wekanAssignees: [person] },
            { text: 'Unassigned', wekanAssignees: 'ignored' },
          ] }],
        }) : source === 'opml' ? `<opml version="2.0"><body>
          <outline text="Tasks" _wekanAssignee="ignored">
            <outline text="Review" ${attrs}><outline text="Step" _wekanAssignee="ignored"/></outline>
            <outline text="Publish" _wekanAssignee="${person}"/>
            <outline text="Unassigned" _wekanAssignee=" "/>
          </outline></body></opml>` : source === 'leo' ? `<leo_file><vnodes>
          <v t="list" _wekanAssignee="ignored"><vh>Tasks</vh>
            <v t="a" ${attrs}><vh>Review</vh><v t="child" _wekanAssignee="ignored"><vh>Step</vh></v></v>
            <v t="b" _wekanAssignee="${person}"><vh>Publish</vh></v>
            <v t="c" _wekanAssignee=" "><vh>Unassigned</vh></v>
            <v t="a"/>
          </v></vnodes><tnodes/></leo_file>` : source === 'orgmode' ? [
          '* Tasks', '** TODO Review', ':PROPERTIES:', '  :assignee:  ' + person + ' ',
          ':ASSIGNEE+: ' + person, ':END:', '** TODO Publish', ':PROPERTIES:',
          ':ASSIGNEE: ' + person, ':END:', '** TODO Unassigned', ':LOGBOOK:',
          ':ASSIGNEE: ignored', ':END:', ':ASSIGNEE: ordinary note', '*** Nested',
          ':PROPERTIES:', ':ASSIGNEE: ignored nested', ':END:',
        ].join('\n') : format === 'Taskwarrior' ? JSON.stringify([
          { description: 'Review', assigned: ` ${person} ` },
          { description: 'Publish', assigned: person },
          { description: 'Unassigned', assigned: ' ' },
          { description: 'Skipped', assigned: 'unused', status: 'deleted' },
        ]) : `Folder Name,List Name,Title,Assignee\nWork,Tasks,Review, ${person} \nWork,Tasks,Publish,${person}\nWork,Tasks,Unassigned,\n`;
        await page.locator('#import-textarea').fill(input);
        await page.locator(`.js-import-members-mode[data-mode="${mode}"]`).click();
        await page.locator('form:has(#import-textarea) [type="submit"]:visible').first().click();
        if (mode === 'map') {
          const mapping = page.locator('.map-members');
          await expect(mapping.locator('.mapping-item')).toHaveCount(1);
          await mapping.locator('input[type="text"]').fill(user.username);
          await mapping.locator('[type="submit"]').first().click();
        }
        await waitForImportedBoard(page);
        boardId = new URL(page.url()).pathname.split('/')[2];
        const accounts = db.find('users', { importUsernames: person });
        expect(accounts).toHaveLength(mode === 'placeholder' ? 1 : 0);
        if (mode === 'placeholder') {
          expect(accounts[0].loginDisabled).toBe(true);
          expect(db.findOne('boards', { _id: boardId }).members).toContainEqual(
            expect.objectContaining({ userId: accounts[0]._id, isActive: false, isAdmin: false }));
        }
        const expected = mode === 'placeholder' ? accounts[0]._id : user.id;
        if (source === 'tasksorg' || source === 'superproductivity') {
          const parent = db.findOne('cards', { boardId, title: 'Review' });
          expect(db.findOne('cards', { boardId, title: 'Unassigned' }).parentId).toBe(parent._id);
        }
        if (source === 'leo') {
          const copies = db.find('cards', { boardId, title: 'Review' });
          expect(copies).toHaveLength(2);
          for (const copy of copies) expect([...(copy.members ?? []), ...(copy.assignees ?? [])]).toContain(expected);
        }
        for (const title of ['Review', 'Publish', 'Unassigned']) {
          const card = db.findOne('cards', { boardId, title });
          const people = [...new Set([...(card.members ?? []), ...(card.assignees ?? [])])];
          expect(people).toEqual(title === 'Unassigned' ? [] : [expected]);
        }
      } finally {
        if (boardId) db.cleanup({ boardIds: [boardId] });
        db.deleteMany('users', { importUsernames: person });
      }
    });
  }
}

for (const format of ['CSV', 'XLSX', 'ZIP']) {
  test(`Plane ${format} keeps release order through member mapping`, async ({ loggedInPage: page }) => {
    const person = db.uid('plane-person');
    const headers = ['Identifier', 'Name', 'State Name', 'Assignees', 'Releases'];
    const names = ['Zulu', 'Alpha', 'Zulu'];
    const csv = [headers.join(','), ['WEB-1', 'CSV issue', 'Todo', [person], names].map(cell =>
      Array.isArray(cell) ? `"${JSON.stringify(cell).replace(/"/g, '""')}"` : cell).join(',')].join('\r\n');
    let file = { name: 'issues.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) };
    if (format !== 'CSV') {
      const ExcelJS = require('../node_modules/@wekanteam/exceljs');
      const book = new ExcelJS.Workbook();
      // A standalone workbook has a cover sheet. The archive exercises
      // the first-sheet fallback when no sheet is named Issues.
      if (format === 'XLSX') book.addWorksheet('Overview').addRow(['Project summary']);
      const sheet = book.addWorksheet(format === 'XLSX' ? 'Issues' : 'Backlog');
      sheet.addRow(headers);
      sheet.addRow(['WEB-2', 'Workbook issue', 'Todo', person, names.join(', ')]);
      const buffer = Buffer.from(await book.xlsx.writeBuffer());
      file = { name: 'issues.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer };
      if (format === 'ZIP') {
        const { zipSync, strToU8 } = require('../node_modules/fflate');
        file = { name: 'issues.zip', mimeType: 'application/zip',
          buffer: Buffer.from(zipSync({ 'web.csv': strToU8(csv), 'app.xlsx': buffer })) };
      }
    }
    const boardIds = [];
    try {
      for (const includeScrum of [true, false]) {
        await navigateInApp(page, '/import/plane');
        await page.locator('.js-import-file').setInputFiles(file);
        if (!includeScrum) await page.locator('[data-field="scrum"] input[type="checkbox"]').uncheck();
        await page.locator('.js-import-members-mode[data-mode="map"]').click();
        await page.locator('main form [type="submit"]').first().click();
        await expect(page.locator('.mapping-item .username', { hasText: person }).first()).toBeVisible();
        await page.locator('.map-members form input[type="submit"]').click();
        await waitForImportedBoard(page);
        const boardId = page.url().split('/b/')[1].split('/')[0];
        boardIds.push(boardId);
        const releases = db.find('scrumReleases', { boardId });
        expect(releases.map(row => row.name).sort()).toEqual(includeScrum ? ['Alpha', 'Zulu'] : []);
        const cards = db.find('cards', { boardId });
        const titles = format === 'ZIP' ? ['CSV issue', 'Workbook issue'] :
          [format === 'CSV' ? 'CSV issue' : 'Workbook issue'];
        expect(cards.map(card => card.title).sort()).toEqual(titles);
        const ids = includeScrum ? ['Zulu', 'Alpha'].map(name => releases.find(row => row.name === name)._id) : [];
        for (const card of cards) {
          expect(card.scrum?.releaseIds ?? []).toEqual(ids);
          expect(card.scrum?.releaseId ?? '').toBe(ids[0] ?? '');
        }
      }
    } finally {
      db.cleanup({ boardIds });
      db.deleteMany('users', { importUsernames: person });
    }
  });
}

test('Plane imports ordered releases independently of cycles and modules', async ({ loggedInPage: page }) => {
  const boardIds = [];
  try {
    for (const includeScrum of [true, false]) {
      await navigateInApp(page, '/import/plane');
      const issue = { project_name: 'Website', project_identifier: 'WEB', state_name: 'Todo' };
      await page.locator('#import-textarea').fill(JSON.stringify([
        { ...issue, identifier: 'WEB-1', name: 'Launch', modules: ['Frontend'],
          releases: [' Zulu ', { name: 'Alpha' }, { title: 'Zulu' }, false, {}, null, ''] },
        { ...issue, identifier: 'WEB-2', name: 'Patch', cycles: ['Cycle 1'], releases: [{ title: 'Alpha' }] },
      ]));
      if (!includeScrum) await page.locator('[data-field="scrum"] input[type="checkbox"]').uncheck();
      await page.locator('.js-import-without-mapping').click();
      await waitForImportedBoard(page);
      const boardId = page.url().split('/b/')[1].split('/')[0];
      boardIds.push(boardId);
      const releases = db.find('scrumReleases', { boardId });
      expect(releases.map(row => row.name).sort()).toEqual(includeScrum ? ['Alpha', 'Zulu'] : []);
      const launch = db.findOne('cards', { boardId, title: 'Launch' });
      const patch = db.findOne('cards', { boardId, title: 'Patch' });
      const moduleField = db.findOne('customFields', { boardIds: boardId, name: 'Module' });
      expect(launch.customFields.find(field => field._id === moduleField._id).value).toBe('Frontend');
      const ids = ['Zulu', 'Alpha'].map(name => releases.find(row => row.name === name)?._id);
      expect(launch.scrum?.releaseIds ?? []).toEqual(includeScrum ? ids : []);
      expect(launch.scrum?.releaseId ?? '').toBe(ids[0] ?? '');
      expect(patch.scrum?.releaseId ?? '').toBe(ids[1] ?? '');
      expect(launch.scrum?.sprintId ?? '').toBe('');
      const sprints = db.find('scrumSprints', { boardId });
      expect(sprints.map(row => row.name)).toEqual(includeScrum ? ['Cycle 1'] : []);
      expect(patch.scrum?.sprintId ?? '').toBe(sprints[0]?._id ?? '');
    }
  } finally { db.cleanup({ boardIds }); }
});

test('Mailbox and Evernote export selected releases in assignment order', async ({ request, board, user }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const sprintId = db.uid('sprint');
  const releases = ['Zulu & beta', 'Alpha <final>', 'Cancelled version'].map((name, index) => ({
    _id: db.uid('release'), boardId, name, state: index === 2 ? 'cancelled' : 'planned',
  }));
  const [first, second, cancelled] = releases.map(row => row._id);
  try {
    db.insertOne('scrumSprints', { _id: sprintId, boardId, name: 'Spring cycle', state: 'planned' });
    db.insertMany('scrumReleases', releases);
    db.updateOne('cards', { _id: card._id }, { $set: {
      description: 'Original notes',
      scrum: { sprintId, releaseId: first, releaseIds: [second, first, cancelled, second] },
    } });
    for (const format of ['mbox', 'enex']) {
      for (const fields of ['description,scrum', 'scrum', 'description']) {
        const response = await request.get(`/api/boards/${boardId}/export/${format}`, {
          headers: { Authorization: `Bearer ${user.token}` }, params: { fields },
        });
        expect(response.status()).toBe(200);
        const body = await response.text();
        expect(body.includes('Original notes')).toBe(fields.includes('description'));
        expect(body).not.toContain('Cancelled version');
        expect(body).not.toContain('wekan:release');
        const expected = format === 'mbox'
          ? ['Release: Zulu & beta', 'Release: Alpha <final>']
          : ['Release: Zulu &amp; beta', 'Release: Alpha &lt;final&gt;'];
        expect(body.match(/Release: /g) || []).toHaveLength(fields.includes('scrum') ? 2 : 0);
        expect(body.includes('Sprint: Spring cycle')).toBe(fields.includes('scrum'));
        if (fields.includes('scrum')) {
          expect(body.indexOf(expected[0])).toBeGreaterThan(body.indexOf('Sprint: Spring cycle'));
          expect(body.indexOf(expected[1])).toBeGreaterThan(body.indexOf(expected[0]));
        }
      }
    }
  } finally {
    db.deleteMany('scrumReleases', { boardId });
    db.deleteMany('scrumSprints', { boardId });
  }
});

test('Mailbox and Evernote exports include custom fields only when selected', async ({ request, board, user }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const fieldId = db.uid('field');
  db.insertOne('customFields', { _id: fieldId, boardIds: [boardId], name: 'Batch & reference', type: 'text' });
  try {
    db.updateOne('cards', { _id: card._id }, { $set: {
      description: 'Original card description',
      customFields: [{ _id: fieldId, value: 'Batch <42>' }],
    } });
    for (const [format, fieldText] of [
      ['mbox', 'Batch & reference: Batch <42>'],
      ['enex', 'Batch &amp; reference: Batch &lt;42&gt;'],
    ]) {
      for (const [fields, includesDescription, includesField] of [
        ['description,custom-fields', true, true],
        ['custom-fields', false, true],
        ['description', true, false],
      ]) {
        const response = await request.get(`/api/boards/${boardId}/export/${format}`, {
          headers: { Authorization: `Bearer ${user.token}` },
          params: { fields },
        });
        expect(response.status()).toBe(200);
        const body = await response.text();
        expect(body.includes('Original card description')).toBe(includesDescription);
        expect(body.includes(fieldText)).toBe(includesField);
      }
    }
  } finally {
    db.deleteOne('customFields', { _id: fieldId });
  }
});

test('Planner workbook maps selected progress priority and completion fields', async ({ request, board, user }) => {
  const ExcelJS = require('../node_modules/@wekanteam/exceljs');
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const fields = ['Progress', 'Priority', 'Completed By'].map(name => ({
    _id: db.uid('field'), name, type: 'text', boardIds: [boardId],
  }));
  const [progress, priority, completedBy] = fields;
  const download = async selection => {
    const response = await request.get(`/api/boards/${boardId}/export/planner`, {
      headers: { Authorization: `Bearer ${user.token}` }, params: { fields: selection },
    });
    expect(response.status()).toBe(200);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await response.body());
    const sheet = book.getWorksheet('Tasks');
    const cardRow = sheet.getRows(6, sheet.rowCount - 5).find(row => row.getCell(2).text === card.title);
    return [4, 5, 11, 12, 13].map(column => cardRow.getCell(column).text);
  };
  try {
    db.insertMany('customFields', fields);
    db.updateOne('cards', { _id: card._id }, { $set: {
      endAt: new Date('2024-01-03T00:00:00Z'),
      dueAt: new Date('2024-01-02T00:00:00Z'),
      customFields: [
        { _id: progress._id, value: 'In progress' },
        { _id: priority._id, value: 'Urgent' },
        { _id: completedBy._id, value: 'Reviewer' },
      ],
    } });
    expect(await download('dates,custom-fields')).toEqual(['In progress', 'Urgent', 'true', '', '']);
    expect(await download('dates')).toEqual(['Completed', 'Medium', 'false', '01/03/2024', '']);
    db.updateOne('cards', { _id: card._id, 'customFields._id': progress._id }, {
      $set: { 'customFields.0.value': 'Completed' },
    });
    expect(await download('dates,custom-fields')).toEqual(['Completed', 'Urgent', 'false', '01/03/2024', 'Reviewer']);
  } finally {
    db.deleteMany('customFields', { _id: { $in: fields.map(field => field._id) } });
  }
});

test('Monday workbook exports selected typed fields without duplicate reserved columns', async ({ request, board, user }) => {
  const ExcelJS = require('../node_modules/@wekanteam/exceljs');
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const fields = [
    ['Priority', 'text', 'High'],
    ['Budget', 'number', 0],
    ['Approved', 'checkbox', false],
    ['Owner', 'text', 'Reserved alias'],
  ].map(([name, type, value]) => ({ _id: db.uid('field'), name, type, value }));
  try {
    db.insertMany('customFields', fields.map(({ value, ...field }) => ({ ...field, boardIds: [boardId] })));
    db.updateOne('cards', { _id: card._id }, { $set: {
      customFields: fields.map(({ _id, value }) => ({ _id, value })),
    } });
    for (const selection of ['custom-fields', 'dates']) {
      const response = await request.get(`/api/boards/${boardId}/export/monday`, {
        headers: { Authorization: `Bearer ${user.token}` }, params: { fields: selection },
      });
      expect(response.status()).toBe(200);
      const book = new ExcelJS.Workbook();
      await book.xlsx.load(await response.body());
      const sheet = book.worksheets[0];
      const header = sheet.getRow(1).values;
      const row = sheet.getRows(2, sheet.rowCount - 1).find(entry => entry.getCell(1).text === card.title);
      expect(header).not.toContain('Owner');
      expect(header.filter(name => name === 'Priority')).toHaveLength(1);
      if (selection === 'custom-fields') {
        expect(row.getCell(header.indexOf('Priority')).text).toBe('High');
        expect(row.getCell(header.indexOf('Budget')).value).toBe(0);
        expect(row.getCell(header.indexOf('Approved')).value).toBe(false);
      } else {
        expect(row.getCell(header.indexOf('Priority')).text).toBe('');
        expect(header).not.toContain('Budget');
        expect(header).not.toContain('Approved');
      }
    }
  } finally {
    db.deleteMany('customFields', { _id: { $in: fields.map(field => field._id) } });
  }
});

test('Teamwork workbook maps selected priority estimate and completion fields', async ({ request, board, user }) => {
  const ExcelJS = require('../node_modules/@wekanteam/exceljs');
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const fields = [
    ['Priority', 'text', 'HIGH'],
    ['Estimated time (hours)', 'number', 1.275],
    ['Complete', 'checkbox', true],
  ].map(([name, type, value]) => ({ _id: db.uid('field'), name, type, value }));
  try {
    db.insertMany('customFields', fields.map(({ value, ...field }) => ({ ...field, boardIds: [boardId] })));
    db.updateOne('cards', { _id: card._id }, { $set: { customFields: fields.map(({ _id, value }) => ({ _id, value })) } });
    for (const [selection, expected] of [
      ['custom-fields', ['high', '01:17', 'Complete']],
      ['dates', ['', '', 'Active']],
    ]) {
      const response = await request.get(`/api/boards/${boardId}/export/teamwork`, {
        headers: { Authorization: `Bearer ${user.token}` }, params: { fields: selection },
      });
      expect(response.status()).toBe(200);
      const book = new ExcelJS.Workbook();
      await book.xlsx.load(await response.body());
      const sheet = book.worksheets[0];
      const row = sheet.getRows(2, sheet.rowCount - 1).find(entry => entry.getCell(2).text === card.title);
      expect([7, 8, 10].map(column => row.getCell(column).text)).toEqual(expected);
    }
  } finally {
    db.deleteMany('customFields', { _id: { $in: fields.map(field => field._id) } });
  }
});

test('Businessmap workbook exports selected typed fields and parent IDs', async ({ request, board, user }) => {
  const ExcelJS = require('../node_modules/@wekanteam/exceljs');
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const parent = db.findOne('cards', { boardId, title: 'Beta Card' });
  const fields = [
    ['Card ID', 'text', 'BM-12'],
    ['Priority', 'text', 'urgent'],
    ['Size', 'number', 0],
    ['Approved', 'checkbox', false],
    ['Comments 2', 'text', 'Reserved alias'],
  ].map(([name, type, value]) => ({ _id: db.uid('field'), name, type, value }));
  try {
    db.insertMany('customFields', fields.map(({ value, ...field }) => ({ ...field, boardIds: [boardId] })));
    db.updateOne('cards', { _id: parent._id }, { $set: { customFields: [{ _id: fields[0]._id, value: 'BM-11' }] } });
    db.updateOne('cards', { _id: card._id }, { $set: {
      parentId: parent._id, customFields: fields.map(({ _id, value }) => ({ _id, value })),
    } });
    for (const selection of ['custom-fields,subtasks', 'dates,subtasks']) {
      const response = await request.get(`/api/boards/${boardId}/export/businessmap`, {
        headers: { Authorization: `Bearer ${user.token}` }, params: { fields: selection },
      });
      expect(response.status()).toBe(200);
      const book = new ExcelJS.Workbook();
      await book.xlsx.load(await response.body());
      const sheet = book.worksheets[0];
      const header = sheet.getRow(1).values;
      const row = sheet.getRows(2, sheet.rowCount - 1).find(entry => entry.getCell(header.indexOf('Title')).text === card.title);
      expect(row).toBeDefined();
      expect(header).not.toContain('Comments 2');
      const expected = { 'Card ID': 'BM-12', Priority: 'critical', Size: 0, Approved: false, Parent: 'BM-11' };
      for (const [name, value] of Object.entries(expected)) {
        if (selection.startsWith('custom-fields')) expect(row.getCell(header.indexOf(name)).value).toBe(value);
        else expect(header).not.toContain(name);
      }
    }
  } finally {
    db.deleteMany('customFields', { _id: { $in: fields.map(field => field._id) } });
  }
});

test('Wrike workbook exports selected priority duration and typed fields', async ({ request, board, user }) => {
  const ExcelJS = require('../node_modules/@wekanteam/exceljs');
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const fields = [
    ['priority', 'text', 'urgent'],
    ['Duration', 'text', '2d'],
    ['Budget', 'number', 0],
    ['Approved', 'checkbox', false],
    ['Workflow', 'text', 'Reserved alias'],
  ].map(([name, type, value]) => ({ _id: db.uid('field'), name, type, value }));
  try {
    db.insertMany('customFields', fields.map(({ value, ...field }) => ({ ...field, boardIds: [boardId] })));
    db.updateOne('cards', { _id: card._id }, { $set: { customFields: fields.map(({ _id, value }) => ({ _id, value })) } });
    for (const selection of ['custom-fields', 'dates']) {
      const response = await request.get(`/api/boards/${boardId}/export/wrike`, {
        headers: { Authorization: `Bearer ${user.token}` }, params: { fields: selection },
      });
      expect(response.status()).toBe(200);
      const book = new ExcelJS.Workbook();
      await book.xlsx.load(await response.body());
      const sheet = book.getWorksheet('Tasks');
      const header = sheet.getRow(1).values;
      const row = sheet.getRows(2, sheet.rowCount - 1).find(entry => entry.getCell(header.indexOf('Title')).text === card.title);
      expect(row).toBeDefined();
      expect(header.filter(name => name === 'Workflow')).toHaveLength(1);
      expect(row.getCell(header.indexOf('Workflow')).text).not.toBe('Reserved alias');
      const selected = selection === 'custom-fields';
      expect(row.getCell(header.indexOf('Priority')).text).toBe(selected ? 'High' : '');
      expect(row.getCell(header.indexOf('Duration')).text).toBe(selected ? '2d' : '');
      if (selected) {
        expect(row.getCell(header.indexOf('Budget')).value).toBe(0);
        expect(row.getCell(header.indexOf('Approved')).value).toBe(false);
      } else {
        expect(header).not.toContain('Budget');
        expect(header).not.toContain('Approved');
      }
    }
  } finally {
    db.deleteMany('customFields', { _id: { $in: fields.map(field => field._id) } });
  }
});

test('Vikunja archive maps selected completion fields and retains custom notes', async ({ request, board, user }) => {
  const { unzipSync, strFromU8 } = require('fflate');
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const fields = [
    ['Done', 'checkbox', true],
    ['Percent Done', 'number', 125],
    ['Priority', 'number', 3],
    ['Reference', 'text', 'Batch <42>'],
  ].map(([name, type, value]) => ({ _id: db.uid('field'), name, type, value }));
  const download = async selection => {
    const response = await request.get(`/api/boards/${boardId}/export/vikunja`, {
      headers: { Authorization: `Bearer ${user.token}` }, params: { fields: selection },
    });
    expect(response.status()).toBe(200);
    const files = unzipSync(new Uint8Array(await response.body()));
    const projects = JSON.parse(strFromU8(files['data.json']));
    return projects.flatMap(project => project.tasks).find(task => task.title === card.title);
  };
  try {
    db.insertMany('customFields', fields.map(({ value, ...field }) => ({ ...field, boardIds: [boardId] })));
    const write = doneId => db.updateOne('cards', { _id: card._id }, { $set: { customFields: [
      { _id: doneId, value: doneId === fields[0]._id ? true : 'true' },
      ...fields.slice(1, 4).map(({ _id, value }) => ({ _id, value })),
    ] } });
    write(fields[0]._id);
    const selected = await download('custom-fields');
    expect(selected).toMatchObject({ done: true, percent_done: 1, priority: 3 });
    expect(selected.description).toContain('Reference: Batch &lt;42&gt;');
    expect(selected.description).not.toContain('Percent Done:');
    expect(await download('description')).toMatchObject({ done: false, percent_done: 0, priority: 0 });
    const textDone = db.uid('field');
    fields.push({ _id: textDone });
    db.insertOne('customFields', { _id: textDone, name: 'Done', type: 'text', boardIds: [boardId] });
    write(textDone);
    expect(await download('custom-fields')).toMatchObject({ done: false });
  } finally {
    db.deleteMany('customFields', { _id: { $in: fields.map(field => field._id) } });
  }
});

test('Zenkit exports retain selected typed custom fields', async ({ request, board, user }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const definitions = [
    { _id: db.uid('field'), name: 'Budget', type: 'number' },
    { _id: db.uid('field'), name: 'Approved', type: 'checkbox' },
    { _id: db.uid('field'), name: 'Stage', type: 'dropdown', settings: {
      dropdownItems: [{ _id: 'waiting', name: 'Waiting & review' }],
    } },
  ];
  try {
    for (const definition of definitions) db.insertOne('customFields', { ...definition, boardIds: [boardId] });
    db.updateOne('cards', { _id: card._id }, { $set: {
      customFields: definitions.map(({ _id }, index) => ({ _id, value: [0, false, 'waiting'][index] })),
    } });
    for (const fields of ['custom-fields', 'description']) {
      const response = await request.get(`/api/boards/${boardId}/export/zenkit`, {
        headers: { Authorization: `Bearer ${user.token}` }, params: { fields },
      });
      expect(response.status()).toBe(200);
      const item = (await response.json()).items.find(entry => entry.id === card._id);
      expect(item).toBeTruthy();
      if (fields === 'custom-fields') {
        expect(item.fields).toEqual({ Budget: 0, Approved: false, Stage: 'Waiting & review' });
      } else {
        expect(item).not.toHaveProperty('fields');
      }
    }
  } finally {
    db.deleteMany('customFields', { _id: { $in: definitions.map(definition => definition._id) } });
  }
});

test('GitLab exports map selected time estimates without replacing spent time', async ({ request, board, user }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const fieldId = db.uid('estimate');
  db.insertOne('customFields', { _id: fieldId, boardIds: [boardId], name: 'Time estimate (hours)', type: 'number' });
  try {
    db.updateOne('cards', { _id: card._id }, { $set: {
      spentTime: 0.5, customFields: [{ _id: fieldId, value: 1.25 }],
    } });
    for (const [fields, expected] of [
      ['dates,custom-fields', { total_time_spent: 1800, time_estimate: 4500 }],
      ['dates', { total_time_spent: 1800 }],
      ['custom-fields', { time_estimate: 4500 }],
    ]) {
      const response = await request.get(`/api/boards/${boardId}/export/gitlab`, {
        headers: { Authorization: `Bearer ${user.token}` }, params: { fields },
      });
      expect(response.status()).toBe(200);
      const issue = (await response.json()).find(item => item.title === card.title);
      expect(issue?.time_stats).toEqual(expected);
    }
  } finally {
    db.deleteOne('customFields', { _id: fieldId });
  }
});

test('GitHub-compatible exports map legacy string time estimates only when selected', async ({ request, board, user }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const fieldId = db.uid('estimate');
  db.insertOne('customFields', { _id: fieldId, boardIds: [boardId], name: 'Time estimate (hours)', type: 'text' });
  try {
    db.updateOne('cards', { _id: card._id }, { $set: { customFields: [{ _id: fieldId, value: '1.25' }] } });
    for (const format of ['github', 'gitea', 'forgejo']) {
      for (const fields of ['custom-fields', 'dates']) {
        const response = await request.get(`/api/boards/${boardId}/export/${format}`, {
          headers: { Authorization: `Bearer ${user.token}` }, params: { fields },
        });
        expect(response.status()).toBe(200);
        const issue = (await response.json()).find(item => item.title === card.title);
        expect(issue).toBeTruthy();
        if (fields === 'custom-fields') expect(issue.time_estimate).toBe(4500);
        else expect(issue).not.toHaveProperty('time_estimate');
      }
    }
  } finally {
    db.deleteOne('customFields', { _id: fieldId });
  }
});

test('Git issue imports convert time estimates to numeric hours', async ({ loggedInPage: page, user }) => {
  for (const format of ['gitlab', 'github', 'gitea', 'forgejo']) {
    const estimate = format === 'gitlab' ? { time_stats: { time_estimate: '4500', total_time_spent: '1800' } } : { time_estimate: '4500' };
    const imported = await page.evaluate(({ format, estimate }) => Meteor.callAsync('importBoard', [
      { id: 1, title: 'Estimated issue', ...estimate },
      { id: 2, title: 'Issue without estimate' },
    ], {}, format), { format, estimate });
    const boardId = typeof imported === 'string' ? imported : imported.boardId;
    expect(boardId).toBeTruthy();
    try {
      const field = db.findOne('customFields', { boardIds: boardId, name: 'Time estimate (hours)' });
      expect(field).toMatchObject({ type: 'number' });
      const estimated = db.findOne('cards', { boardId, title: 'Estimated issue' });
      if (format === 'gitlab') expect(estimated.spentTime).toBe(0.5);
      expect(estimated.customFields).toContainEqual({ _id: field._id, value: 1.25 });
      const unestimated = db.findOne('cards', { boardId, title: 'Issue without estimate' });
      expect(unestimated.customFields ?? []).toEqual([]);
      const response = await page.request.get(`/api/boards/${boardId}/export/${format}`, {
        headers: { Authorization: `Bearer ${user.token}` }, params: { fields: 'dates,custom-fields' },
      });
      expect(response.status()).toBe(200);
      const exported = (await response.json()).find(issue => issue.title === estimated.title);
      if (format === 'gitlab') expect(exported.time_stats).toEqual({ time_estimate: 4500, total_time_spent: 1800 });
      else expect(exported.time_estimate).toBe(4500);
    } finally {
      if (boardId) db.cleanup({ boardIds: [boardId] });
    }
  }
});

test('GitLab issue weight survives import and selected export, including zero', async ({ loggedInPage: page, user }) => {
  const fixtures = [
    { id: 1, title: 'Heavy issue', weight: 5 },
    { id: 2, title: 'Zero weight issue', weight: 0 },
    { id: 3, title: 'Unweighted issue' },
  ];
  const imported = await page.evaluate(input => Meteor.callAsync('importBoard', input, {}, 'gitlab'), fixtures);
  const boardId = typeof imported === 'string' ? imported : imported.boardId;
  expect(boardId).toBeTruthy();
  try {
    const field = db.findOne('customFields', { boardIds: boardId, name: 'Weight' });
    expect(field).toMatchObject({ type: 'number' });
    for (const fields of ['custom-fields', 'dates']) {
      const response = await page.request.get(`/api/boards/${boardId}/export/gitlab`, {
        headers: { Authorization: `Bearer ${user.token}` }, params: { fields },
      });
      expect(response.status()).toBe(200);
      const issues = await response.json();
      for (const fixture of fixtures) {
        const card = db.findOne('cards', { boardId, title: fixture.title });
        const issue = issues.find(item => item.title === fixture.title);
        expect(issue).toBeTruthy();
        expect(card.customFields ?? []).toEqual(fixture.weight === undefined ? [] : [{ _id: field._id, value: fixture.weight }]);
        if (fields === 'custom-fields' && fixture.weight !== undefined) expect(issue.weight).toBe(fixture.weight);
        else expect(issue).not.toHaveProperty('weight');
      }
    }
  } finally {
    db.cleanup({ boardIds: [boardId] });
  }
});

test('GitLab task completion survives import and selected export', async ({ loggedInPage: page, user }) => {
  const fixtures = [
    { id: 1, title: 'Started issue', task_completion_status: { count: 4, completed_count: 2 } },
    { id: 2, title: 'Unstarted issue', task_completion_status: { count: 3, completed_count: 0 } },
    { id: 3, title: 'Issue without tasks' },
  ];
  const imported = await page.evaluate(input => Meteor.callAsync('importBoard', input, {}, 'gitlab'), fixtures);
  const boardId = typeof imported === 'string' ? imported : imported.boardId;
  expect(boardId).toBeTruthy();
  try {
    const field = db.findOne('customFields', { boardIds: boardId, name: 'Tasks' });
    expect(field).toMatchObject({ type: 'text' });
    for (const fields of ['custom-fields', 'dates']) {
      const response = await page.request.get(`/api/boards/${boardId}/export/gitlab`, {
        headers: { Authorization: `Bearer ${user.token}` }, params: { fields },
      });
      expect(response.status()).toBe(200);
      const issues = await response.json();
      for (const fixture of fixtures) {
        const card = db.findOne('cards', { boardId, title: fixture.title });
        const issue = issues.find(item => item.title === fixture.title);
        const status = fixture.task_completion_status;
        expect(issue).toBeTruthy();
        expect(card.customFields ?? []).toEqual(status ? [{ _id: field._id, value: status.completed_count + '/' + status.count }] : []);
        if (fields === 'custom-fields' && status) expect(issue.task_completion_status).toEqual(status);
        else expect(issue).not.toHaveProperty('task_completion_status');
      }
    }
  } finally {
    db.cleanup({ boardIds: [boardId] });
  }
});

test('GitLab keeps original iteration and milestone IDs when Scrum is selected', async ({ loggedInPage: page, user }) => {
  const fixtures = [
    { id: 1, title: 'Planned issue', iteration: { id: 1, iid: 2, title: 'Iteration 1', state: 1 },
      milestone: { id: 1, iid: 2, title: 'Milestone 1', state: 'active' } },
    { id: 2, title: 'Another planned issue', iteration: { id: 1, iid: 2, title: 'Iteration 1', state: 1 },
      milestone: { id: 1, iid: 2, title: 'Milestone 1', state: 'active' } },
    { id: 3, title: 'Locally planned issue' },
  ];
  const imported = await page.evaluate(input => Meteor.callAsync('importBoard', input, {}, 'gitlab'), fixtures);
  const boardId = typeof imported === 'string' ? imported : imported.boardId;
  expect(boardId).toBeTruthy();
  const boardIds = [boardId];
  try {
    const sprintId = db.uid('local-sprint');
    const releaseId = db.uid('local-release');
    db.insertOne('scrumSprints', { _id: sprintId, boardId, name: 'Local iteration', state: 'planned' });
    db.insertOne('scrumReleases', { _id: releaseId, boardId, name: 'Local milestone', state: 'planned' });
    db.updateOne('cards', { boardId, title: 'Locally planned issue' }, {
      $set: { 'scrum.sprintId': sprintId, 'scrum.releaseId': releaseId },
    });
    const cancelledRelease = db.uid('cancelled-release');
    const originalRelease = db.findOne('scrumReleases', { boardId, name: 'Milestone 1' });
    db.insertOne('scrumReleases', { _id: cancelledRelease, boardId, name: 'Cancelled milestone', state: 'cancelled' });
    db.updateOne('cards', { boardId, title: 'Planned issue' }, {
      $set: { 'scrum.releaseId': cancelledRelease, 'scrum.releaseIds': [cancelledRelease, originalRelease._id] },
    });
    const missingRelease = db.uid('missing-release');
    db.updateOne('cards', { boardId, title: 'Another planned issue' }, {
      $set: { 'scrum.releaseId': missingRelease, 'scrum.releaseIds': [missingRelease, originalRelease._id] },
    });
    for (const fields of ['scrum', 'dates']) {
      const response = await page.request.get(`/api/boards/${boardId}/export/gitlab`, {
        headers: { Authorization: `Bearer ${user.token}` }, params: { fields },
      });
      expect(response.status()).toBe(200);
      const issues = await response.json();
      expect(issues).toHaveLength(3);
      if (fields === 'scrum') {
        const reimported = await page.evaluate(input => Meteor.callAsync('importBoard', input, {}, 'gitlab'), issues);
        const reimportedId = typeof reimported === 'string' ? reimported : reimported.boardId;
        expect(reimportedId).toBeTruthy();
        expect(reimportedId).not.toBe(boardId);
        boardIds.push(reimportedId);
        const again = await page.request.get(`/api/boards/${reimportedId}/export/gitlab`, {
          headers: { Authorization: `Bearer ${user.token}` }, params: { fields },
        });
        expect(again.status()).toBe(200);
        const roundTrip = await again.json();
        expect(roundTrip).toHaveLength(issues.length);
        for (const source of issues) {
          expect(roundTrip.find(issue => issue.title === source.title)).toMatchObject({
            iteration: source.iteration, milestone: source.milestone,
          });
        }
      }
      for (const issue of issues) {
        if (fields === 'scrum') {
          if (issue.title === 'Locally planned issue') {
            expect(issue.iteration).toMatchObject({ id: 2, iid: 3, title: 'Local iteration' });
            expect(issue.milestone).toMatchObject({ id: 2, iid: 3, title: 'Local milestone' });
          } else {
            expect(issue.iteration).toMatchObject({ id: 1, iid: 2, title: 'Iteration 1' });
            expect(issue.milestone).toMatchObject({ id: 1, iid: 2, title: 'Milestone 1' });
          }
        } else {
          expect(issue).not.toHaveProperty('iteration');
          expect(issue).not.toHaveProperty('milestone');
        }
      }
    }
  } finally {
    db.cleanup({ boardIds });
  }
});

test('GitLab generated planning IIDs stay within the safe integer range', async ({ request, board, user }) => {
  const max = Number.MAX_SAFE_INTEGER;
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  for (const [collection, field] of [['scrumSprints', 'sprintId'], ['scrumReleases', 'releaseId']]) {
    const assigned = db.uid('planning');
    db.insertOne(collection, {
      _id: assigned, boardId, name: 'Assigned planning', state: 'planned',
      provenance: { system: 'gitlab', recordId: String(max) },
    });
    db.insertOne(collection, {
      _id: db.uid('planning'), boardId, name: 'Reserved IID', state: 'planned',
      provenance: { system: 'gitlab', recordId: '4', gitlabIID: String(max) },
    });
    db.updateOne('cards', { _id: card._id }, { $set: { ['scrum.' + field]: assigned } });
  }
  const response = await request.get(`/api/boards/${boardId}/export/gitlab`, {
    headers: { Authorization: `Bearer ${user.token}` }, params: { fields: 'scrum' },
  });
  expect(response.status()).toBe(200);
  const issue = (await response.json()).find(item => item.title === card.title);
  expect(issue?.iteration).toMatchObject({ id: max, iid: 1 });
  expect(issue?.milestone).toMatchObject({ id: max, iid: 1 });
});

test('Asana milestones import as Scrum releases with their blockers', async ({ loggedInPage: page, user }) => {
  const imported = await page.evaluate(input => Meteor.callAsync('importBoard', input, {}, 'asana'), {
    data: [
      { gid: 'direct', name: 'Direct blocker' },
      { gid: 'reverse', name: 'Reverse blocker', dependents: [{ gid: 'ship' }] },
      { gid: 'ship', name: 'Ship', resource_subtype: 'milestone', completed: true,
        completed_at: '2026-11-18T08:00:00Z', due_on: '2026-11-20',
        dependencies: [{ gid: 'direct' }, { gid: 'missing' }] },
      { gid: 'later', name: 'Later', resource_subtype: 'milestone', start_on: '2026-12-01',
        due_on: '2026-11-01', dependencies: [{ gid: 'reverse' }] },
      { gid: 'independent', name: 'Independent' },
    ],
  });
  const boardId = typeof imported === 'string' ? imported : imported.boardId;
  expect(boardId).toBeTruthy();
  const boardIds = [boardId];
  try {
    const ship = db.findOne('scrumReleases', { boardId, name: 'Ship' });
    const later = db.findOne('scrumReleases', { boardId, name: 'Later' });
    expect(ship).toMatchObject({ state: 'released', provenance: { system: 'asana', recordId: 'ship' } });
    expect(new Date(ship.plannedEnd).toISOString()).toBe('2026-11-20T00:00:00.000Z');
    expect(new Date(ship.releasedAt).toISOString()).toBe('2026-11-18T08:00:00.000Z');
    expect(later).toMatchObject({ state: 'planned' });
    expect(later).not.toHaveProperty('plannedStart');
    const reports = await page.evaluate(id => Meteor.callAsync('importReportForBoard', id), boardId);
    const detail = reports.map(report => report.detail).join('\n');
    expect(detail).toContain('task missing of the milestone was absent from the import');
    expect(db.findOne('cards', { boardId, title: 'Reverse blocker' }).scrum.releaseIds)
      .toEqual(expect.arrayContaining([ship._id, later._id]));
    expect(detail).toContain('reversed planned dates were omitted');
    for (const title of ['Ship', 'Direct blocker', 'Reverse blocker']) {
      expect(db.findOne('cards', { boardId, title }).scrum.releaseId).toBe(ship._id);
    }
    expect(db.findOne('cards', { boardId, title: 'Later' }).scrum.releaseId).toBe(later._id);
    expect(db.findOne('cards', { boardId, title: 'Independent' })).not.toHaveProperty('scrum.releaseId');
    db.insertOne('scrumReleases', {
      _id: db.uid('release'), boardId, name: 'Unassigned release', state: 'planned',
    });
    db.insertOne('scrumReleases', {
      _id: db.uid('release'), boardId, name: 'Cancelled release', state: 'cancelled',
    });
    const extraReleaseId = db.uid('release');
    db.insertOne('scrumReleases', {
      _id: extraReleaseId, boardId, name: 'Zebra release', state: 'planned',
    });
    db.updateOne('cards', { boardId, title: 'Reverse blocker' }, {
      $set: { 'scrum.releaseIds': [ship._id, extraReleaseId, later._id] },
    });
    const sprintId = db.uid('asana-sprint');
    db.insertOne('scrumSprints', { _id: sprintId, boardId, name: 'Valve testing', state: 'planned' });
    db.updateOne('cards', { boardId, title: 'Direct blocker' }, { $set: { 'scrum.sprintId': sprintId, description: 'Original notes' } });
    db.updateOne('cards', { boardId, title: 'Independent' }, { $set: { 'scrum.sprintId': sprintId } });
    const exportWith = (fields, scope = {}) => page.request.get(`/api/boards/${boardId}/export/asana`, {
      headers: { Authorization: `Bearer ${user.token}` }, params: { fields, ...scope },
    });
    const withScrum = await exportWith('scrum,description');
    expect(withScrum.status()).toBe(200);
    const exported = await withScrum.json();
    const milestone = exported.data.find(task => task.resource_subtype === 'milestone' && task.name === 'Ship');
    expect(milestone).toMatchObject({ gid: 'ship', completed: true });
    expect(new Date(milestone.completed_at).toISOString()).toBe('2026-11-18T08:00:00.000Z');
    expect(new Date(milestone.due_on).toISOString()).toBe('2026-11-20T00:00:00.000Z');
    expect(exported.data.find(task => task.name === 'Unassigned release')).toMatchObject({
      resource_subtype: 'milestone', completed: false,
    });
    const blockerId = db.findOne('cards', { boardId, title: 'Direct blocker' })._id;
    const scoped = await exportWith('scrum', { cardId: blockerId });
    expect(scoped.status()).toBe(200);
    expect((await scoped.json()).data.map(task => task.name).sort()).toEqual(['Direct blocker', 'Ship']);
    const withoutScrum = await exportWith('dates');
    expect(withoutScrum.status()).toBe(200);
    expect((await withoutScrum.json()).data.some(task => task.resource_subtype === 'milestone' || task.wekan_sprint)).toBe(false);
    const exportedBlocker = exported.data.find(task => task.name === 'Direct blocker');
    expect(exportedBlocker.wekan_sprint).toEqual({ gid: sprintId, name: 'Valve testing' });
    expect(exportedBlocker.notes).toBe('Original notes');
    exportedBlocker.dependencies = [{ gid: milestone.gid }];
    exportedBlocker.parent = { gid: milestone.gid };
    const reimported = await page.evaluate(input => Meteor.callAsync('importBoard', input, {}, 'asana'), exported);
    const newId = typeof reimported === 'string' ? reimported : reimported.boardId;
    expect(newId).toBeTruthy();
    boardIds.push(newId);
    expect(db.findOne('scrumReleases', { boardId: newId, name: 'Cancelled release' }))
      .toMatchObject({ state: 'cancelled' });
    const newRelease = db.findOne('scrumReleases', { boardId: newId, name: 'Ship' });
    expect(newRelease).toMatchObject({ state: 'released', provenance: { system: 'asana', recordId: 'ship' } });
    const newDirectBlocker = db.findOne('cards', { boardId: newId, title: 'Direct blocker' });
    expect(newDirectBlocker.scrum.releaseId).toBe(newRelease._id);
    const sprints = db.find('scrumSprints', { boardId: newId });
    expect(sprints).toHaveLength(1);
    expect(sprints[0]).toMatchObject({ name: 'Valve testing', state: 'planned' });
    expect(newDirectBlocker.scrum.sprintId).toBe(sprints[0]._id);
    expect(newDirectBlocker.description).toBe('Original notes');
    expect(db.findOne('cards', { boardId: newId, title: 'Independent' }).scrum.sprintId).toBe(sprints[0]._id);
    expect(newDirectBlocker.parentId || '').toBe('');
    expect(newDirectBlocker.cardDependencies ?? []).toEqual([]);
    const newLater = db.findOne('scrumReleases', { boardId: newId, name: 'Later' });
    const newBlocker = db.findOne('cards', { boardId: newId, title: 'Reverse blocker' });
    expect(newBlocker.scrum.releaseId).toBe(newRelease._id);
    const newExtra = db.findOne('scrumReleases', { boardId: newId, name: 'Zebra release' });
    expect(newBlocker.scrum.releaseIds).toEqual([newRelease._id, newExtra._id, newLater._id]);
    expect(db.find('cards', { boardId: newId }).map(card => card.title).sort())
      .toEqual(db.find('cards', { boardId }).map(card => card.title).sort());
  } finally {
    db.cleanup({ boardIds });
  }
});

test('Asana import can omit Scrum while keeping milestone cards', async ({ loggedInPage: page }) => {
  let boardId;
  try {
    await navigateInApp(page, '/import/asana');
    await page.locator('#import-textarea').fill(JSON.stringify({ data: [
      { gid: 'task', name: 'Ordinary task', wekan_sprint: { gid: 's1', name: 'Ignored sprint' } },
      { gid: 'ship', name: 'Ship', resource_subtype: 'milestone',
        dependencies: [{ gid: 'task' }, { gid: 'missing' }] },
    ] }));
    await page.getByRole('checkbox', { name: 'Scrum settings' }).uncheck();
    await page.locator('.js-import-without-mapping').click();
    await waitForImportedBoard(page);
    boardId = new URL(page.url()).pathname.split('/')[2];
    const cards = db.find('cards', { boardId });
    expect(cards.map(card => card.title).sort()).toEqual(['Ordinary task', 'Ship']);
    for (const card of cards) expect(card).not.toHaveProperty('scrum.releaseId');
    expect(db.find('scrumSprints', { boardId })).toHaveLength(0);
    expect(db.find('scrumReleases', { boardId })).toHaveLength(0);
    const reports = await page.evaluate(id => Meteor.callAsync('importReportForBoard', id), boardId);
    expect(reports.map(report => report.detail).join('\n')).not.toContain('of the milestone was absent');
  } finally {
    if (boardId) db.cleanup({ boardIds: [boardId] });
  }
});

test('Asana task relationships survive export and reimport without duplicate subtasks', async ({ loggedInPage: page, user }) => {
  const imported = await page.evaluate(input => Meteor.callAsync('importBoard', input, {}, 'asana'), {
    project: { name: 'Release coordination' },
    data: [
      { gid: 'parent', name: 'Parent', memberships: [{ section: { gid: 'first', name: 'Incoming' } }], subtasks: [
        { gid: 'child', name: 'Child' }, { gid: 'embedded', name: 'Checklist only', completed: true },
      ] },
      { gid: 'child', name: 'Child', notes: 'Task notes', permalink_url: 'https://app.asana.com/0/project/child',
        actual_time_minutes: '75', completed: true, completed_at: '2026-11-18T08:00:00Z',
        memberships: [{ section: { gid: 'second', name: 'Incoming' } }], parent: { gid: 'parent' },
        dependencies: [{ gid: 'blocker' }], custom_fields: [
          { gid: 'estimate', name: 'Estimate', resource_subtype: 'number', number_value: 0 },
          { gid: 'reference', name: 'Reference', resource_subtype: 'text', text_value: 'TASK-1' },
        ] },
      { gid: 'blocker', name: 'Blocker', dependents: [{ gid: 'child' }] },
      { gid: 'reverse-only', name: 'Reverse only', completed: false,
        memberships: [{ section: { name: 'Done' } }], dependents: [{ gid: 'child' }] },
    ],
  });
  const boardId = typeof imported === 'string' ? imported : imported.boardId;
  expect(boardId).toBeTruthy();
  const boardIds = [boardId];
  const verifyRelationships = boardId => {
    expect(db.findOne('boards', { _id: boardId }).title).toBe('Release coordination');
    const parent = db.findOne('cards', { boardId, title: 'Parent' });
    const child = db.findOne('cards', { boardId, title: 'Child' });
    const blocker = db.findOne('cards', { boardId, title: 'Blocker' });
    expect(child.description).toBe('Task notes\n\nSource: https://app.asana.com/0/project/child');
    expect(child.spentTime).toBe(1.25);
    expect(child.dueComplete).toBe(true);
    expect(new Date(child.endAt).toISOString()).toBe('2026-11-18T08:00:00.000Z');
    expect(child.listId).not.toBe(parent.listId);
    for (const listId of [child.listId, parent.listId]) {
      expect(db.findOne('lists', { _id: listId, boardId }).title).toBe('Incoming');
    }
    expect(child.parentId).toBe(parent._id);
    for (const [name, type, value] of [['Estimate', 'number', 0], ['Reference', 'text', 'TASK-1']]) {
      const field = db.findOne('customFields', { boardIds: boardId, name });
      expect(field).toMatchObject({ type });
      expect(child.customFields).toContainEqual(expect.objectContaining({ _id: field._id, value }));
    }
    const reverse = db.findOne('cards', { boardId, title: 'Reverse only' });
    expect(reverse.dueComplete).toBe(false);
    expect(child.cardDependencies).toHaveLength(2);
    expect(child.cardDependencies).toEqual(expect.arrayContaining([
      expect.objectContaining({ cardId: blocker._id, type: 'is-blocked-by' }),
      expect.objectContaining({ cardId: reverse._id, type: 'is-blocked-by' }),
    ]));
    const checklist = db.findOne('checklists', { cardId: parent._id });
    expect(db.find('checklistItems', { checklistId: checklist._id })).toEqual([
      expect.objectContaining({ title: 'Checklist only', isFinished: true }),
    ]);
  };
  try {
    verifyRelationships(boardId);
    const response = await page.request.get(`/api/boards/${boardId}/export/asana`, {
      headers: { Authorization: `Bearer ${user.token}` },
      params: { fields: 'subtasks,checklists,dependencies,custom-fields,dates,description' },
    });
    expect(response.status()).toBe(200);
    const exported = await response.json();
    expect(exported.data.find(task => task.name === 'Child').actual_time_minutes).toBe(75);
    const noDates = await page.request.get(`/api/boards/${boardId}/export/asana`, {
      headers: { Authorization: `Bearer ${user.token}` }, params: { fields: 'subtasks' },
    });
    expect(noDates.status()).toBe(200);
    const undatedTasks = (await noDates.json()).data;
    const completedChild = undatedTasks.find(task => task.name === 'Child');
    expect(completedChild.completed).toBe(true);
    expect(completedChild).not.toHaveProperty('completed_at');
    expect(undatedTasks.find(task => task.name === 'Reverse only').completed).toBe(false);
    expect(completedChild.parent).toEqual({ gid: undatedTasks.find(task => task.name === 'Parent').gid });
    expect(undatedTasks.find(task => task.name === 'Parent')).not.toHaveProperty('subtasks');
    const checklistOnly = await page.request.get(`/api/boards/${boardId}/export/asana`, {
      headers: { Authorization: `Bearer ${user.token}` }, params: { fields: 'checklists' },
    });
    expect(checklistOnly.status()).toBe(200);
    const checklistTasks = (await checklistOnly.json()).data;
    expect(checklistTasks.find(task => task.name === 'Child')).not.toHaveProperty('parent');
    expect(checklistTasks.find(task => task.name === 'Parent').subtasks)
      .toEqual([{ name: 'Checklist only', completed: true }]);
    const reimported = await page.evaluate(input => Meteor.callAsync('importBoard', input, {}, 'asana'), exported);
    const reimportedId = typeof reimported === 'string' ? reimported : reimported.boardId;
    expect(reimportedId).toBeTruthy();
    boardIds.push(reimportedId);
    expect(reimportedId).not.toBe(boardId);
    verifyRelationships(reimportedId);
  } finally {
    db.cleanup({ boardIds });
  }
});

test('Asana round trip keeps a release on a board without cards', async ({ loggedInPage: page, user }) => {
  const importAsana = input => page.evaluate(data => Meteor.callAsync('importBoard', data, {}, 'asana'), input);
  const boardIds = [];
  try {
    let exported = {
      project: { name: 'Release planning' },
      data: [{
        gid: 'future', name: 'Future release', resource_subtype: 'milestone',
        wekan_release_only: true, due_on: '2027-02-01',
      }],
    };
    for (let pass = 0; pass < 2; pass += 1) {
      const imported = await importAsana(exported);
      const boardId = typeof imported === 'string' ? imported : imported.boardId;
      expect(boardId).toBeTruthy();
      boardIds.push(boardId);
      expect(db.find('cards', { boardId })).toHaveLength(0);
      const releases = db.find('scrumReleases', { boardId });
      expect(releases).toHaveLength(1);
      expect(releases[0]).toMatchObject({
        name: 'Future release', state: 'planned', provenance: { system: 'asana', recordId: 'future' },
      });
      const response = await page.request.get(`/api/boards/${boardId}/export/asana`, {
        headers: { Authorization: `Bearer ${user.token}` }, params: { fields: 'scrum' },
      });
      expect(response.status()).toBe(200);
      exported = await response.json();
      expect(exported.data).toHaveLength(1);
      expect(exported.data[0]).toMatchObject({
        gid: 'future', name: 'Future release', resource_subtype: 'milestone', wekan_release_only: true,
      });
      expect(new Date(exported.data[0].due_on).toISOString()).toBe('2027-02-01T00:00:00.000Z');
    }
  } finally {
    db.cleanup({ boardIds });
  }
});

for (const split of [false, true]) {
  test(`Kanri maps different people across ${split ? 'split' : 'combined'} projects`, async ({ loggedInPage: page, user, user2 }) => {
    const names = [db.uid('first-person'), db.uid('second-person')];
    const titles = [db.uid('first-project'), db.uid('second-project')];
    const boardIds = new Set();
    try {
      await navigateInApp(page, '/import/kanri');
      await page.locator('#import-textarea').fill(JSON.stringify({
        boards: titles.map((title, i) => ({
          title, columns: [{ title: 'Todo', cards: [{ name: title, wekanAssignees: [names[i]] }] }],
        })),
      }));
      if (split) await page.locator('.js-import-split-toggle').click();
      await page.locator('.js-import-members-mode[data-mode="map"]').click();
      await page.locator('form:has(#import-textarea) [type="submit"]:visible').first().click();
      const mapping = page.locator('.map-members');
      await expect(mapping.locator('.mapping-item')).toHaveCount(2);
      expect(db.find('cards', { title: { $in: titles } })).toHaveLength(0);
      for (const [i, account] of [user, user2].entries()) {
        await mapping.locator('.mapping-item', { hasText: names[i] }).locator('input[type="text"]').fill(account.username);
      }
      await mapping.locator('[type="submit"]').first().click();
      await waitForImportedBoard(page);
      for (const [i, account] of [user, user2].entries()) {
        const card = db.findOne('cards', { title: titles[i] });
        boardIds.add(card.boardId);
        expect([...new Set([...(card.members ?? []), ...(card.assignees ?? [])])]).toEqual([account.id]);
      }
      expect(boardIds.size).toBe(split ? 2 : 1);
    } finally {
      for (const card of db.find('cards', { title: { $in: titles } })) boardIds.add(card.boardId);
      db.cleanup({ boardIds: [...boardIds] });
      db.deleteMany('users', { importUsernames: { $in: names } });
    }
  });
}

for (const source of ['csv', 'excel']) {
  for (const mode of ['map', 'placeholder', 'me']) {
    test(source + ' column mapping imports owners and participants in ' + mode + ' mode', async ({ loggedInPage: page, user }) => {
      const prefix = db.uid('sheet');
      const names = [prefix + ' owner', prefix + ' other'];
      const titles = source === 'csv' ? [prefix] : [prefix, prefix + 'B'];
      const rows = titles.map((title, i) => [title, 'Doing', names[0], names[i], names[i]]);
      const headers = ['Title', 'List', 'Owner', 'Members', 'Assignees'];
      const boardIds = [];
      try {
        await navigateInApp(page, '/import/' + source);
        if (source === 'csv') {
          await page.locator('#import-textarea').fill([headers, ...rows].map(row => row.join(',')).join('\n'));
        } else {
          const ExcelJS = require('../node_modules/@wekanteam/exceljs');
          const book = new ExcelJS.Workbook();
          rows.forEach(row => book.addWorksheet(row[0]).addRows([headers, row]));
          await page.locator('.js-import-file').setInputFiles({
            name: 'people.xlsx', buffer: Buffer.from(await book.xlsx.writeBuffer()),
            mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          });
        }
        await page.locator('form:has(.js-import-file) [type="submit"], form:has(#import-textarea) [type="submit"]').first().click();
        const mapping = page.locator('.js-csv-mapping');
        for (const [i, field] of ['title', 'list', 'owner', 'members', 'assignees'].entries()) {
          await mapping.locator('#csv-map-' + field).selectOption(String(i));
        }
        await mapping.locator('.js-csv-people-mode').selectOption(mode);
        const submit = mapping.locator('.js-csv-mapping-import');
        if (mode === 'map') {
          await submit.click();
          const fields = mapping.locator('.js-csv-people-fields');
          await expect(fields.locator('input')).toHaveCount(titles.length);
          expect(db.findOne('cards', { title: prefix })).toBeFalsy();
          if (source === 'excel') {
            await fields.getByLabel(names[0]).fill(user.username);
            await fields.getByLabel(names[1]).fill(prefix + '-missing');
            await submit.click();
            await expect(mapping.locator('.js-csv-mapping-error')).toBeVisible();
            for (const title of titles) expect(db.findOne('boards', { title })).toBeFalsy();
          }
          for (const name of names.slice(0, titles.length)) await fields.getByLabel(name).fill(user.username);
        }
        await submit.click();
        await waitForImportedBoard(page);
        for (const [i, title] of titles.entries()) {
          const card = db.findOne('cards', { title });
          boardIds.push(card.boardId);
          if (mode === 'placeholder') {
            for (const [id, name] of [[card.userId, names[0]], [card.assignees[0], names[i]]]) {
              const person = db.findOne('users', { _id: id });
              expect(person.loginDisabled).toBe(true);
              expect(person.profile.fullname).toBe(name);
            }
          } else {
            expect(card.userId).toBe(user.id);
            expect(card.assignees).toEqual([user.id]);
          }
          expect(card.members).toEqual(card.assignees);
        }
      } finally {
        if (boardIds.length) db.cleanup({ boardIds });
        for (const name of names) db.deleteMany('users', { importUsernames: name });
      }
    });
  }
}
