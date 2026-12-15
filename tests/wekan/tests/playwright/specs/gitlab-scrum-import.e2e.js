'use strict';
// GitLab iterations and milestones import as Scrum sprints and releases
// (models/lib/externalScrumPlanning.js), export back to GitLab, and are left
// out when the import page's Scrum settings part is not selected.
// Pure coverage: tests/externalScrumPlanning.test.cjs.
const { test, expect } = require('../fixtures');
const db = require('../helpers/db');
const { navigateInApp } = require('../helpers/auth');
const { waitForImportedBoard } = require('../helpers/import');
const fs = require('node:fs');
const path = require('node:path');

const fixture = fs.readFileSync(path.resolve(__dirname, '../../fixtures/import-formats/gitlab-scrum.json'), 'utf8');

test('a GitLab iteration and milestone import as a sprint and a release, and export back', async ({ loggedInPage: page, request, user }) => {
  const ids = [];
  try {
    await navigateInApp(page, '/import/gitlab');
    await page.locator('#import-textarea').fill(fixture);
    await page.locator('.js-import-without-mapping').click();
    // An upcoming iteration and an active milestone lose nothing: no report.
    expect(await waitForImportedBoard(page)).toBeNull();
    const id = page.url().match(/\/b\/([^/]+)/)[1]; ids.push(id);

    const sprints = db.find('scrumSprints', { boardId: id });
    expect(sprints.map(s => [s.name, s.state, s.provenance.system, s.provenance.recordId])).toEqual([['Sprint 12', 'planned', 'gitlab', '90']]);
    expect(new Date(sprints[0].plannedStart).toISOString().slice(0, 10)).toBe('2026-10-05');
    expect(new Date(sprints[0].plannedEnd).toISOString().slice(0, 10)).toBe('2026-10-16');
    expect(sprints[0].scrumImportPending).toBeUndefined();
    const releases = db.find('scrumReleases', { boardId: id });
    expect(releases.map(r => [r.name, r.state, r.notes])).toEqual([['v3.0', 'planned', 'Spring release']]);
    expect(new Date(releases[0].plannedEnd).toISOString().slice(0, 10)).toBe('2026-10-30');
    const pump = db.findOne('cards', { boardId: id, title: 'Pump controller' });
    const notes = db.findOne('cards', { boardId: id, title: 'Release notes' });
    expect([pump.scrum.sprintId, pump.scrum.releaseId]).toEqual([sprints[0]._id, releases[0]._id]);
    expect([notes.scrum.sprintId || null, notes.scrum.releaseId]).toEqual([null, releases[0]._id]);
    expect(db.findOne('boards', { _id: id }).scrum.enabled).toBe(true);
    expect(db.find('scrumImportPending', { _id: id })).toHaveLength(0);

    // The Scrum view offers the imported sprint.
    await page.locator('.js-toggle-board-view').first().click();
    await page.locator('.pop-over .js-open-sprints-view').click();
    await expect(page.locator(`.js-scrum-sprint option[value="${sprints[0]._id}"]`)).toHaveText(/Sprint 12/);

    // GitLab export carries them as iteration and milestone; importing that
    // export makes the same sprint and release again.
    const response = await request.get(`/api/boards/${id}/export/gitlab`, { headers: { Authorization: `Bearer ${user.token}` } });
    expect(response.status()).toBe(200);
    const exported = await response.json();
    const issue = exported.find(i => i.title === 'Pump controller');
    expect(issue.iteration).toMatchObject({ title: 'Sprint 12', state: 1, start_date: '2026-10-05', due_date: '2026-10-16' });
    expect(issue.milestone).toMatchObject({ title: 'v3.0', state: 'active', due_date: '2026-10-30' });
    const imported = await page.evaluate(doc => Meteor.callAsync('importBoard', doc, {}, 'gitlab'), exported);
    const copied = typeof imported === 'string' ? imported : imported.boardId;
    expect(copied).toBeTruthy();
    ids.push(copied);
    expect(db.find('scrumSprints', { boardId: copied }).map(s => s.name)).toEqual(['Sprint 12']);
    expect(db.find('scrumReleases', { boardId: copied }).map(r => r.name)).toEqual(['v3.0']);
    expect(db.findOne('cards', { boardId: copied, title: 'Pump controller' }).scrum.sprintId).toBeTruthy();
  } finally {
    for (const id of ids) {
      db.deleteMany('scrumSprints', { boardId: id });
      db.deleteMany('scrumReleases', { boardId: id });
      db.deleteMany('scrumImportSteps', { boardId: id });
      db.cleanup({ boardIds: [id] });
    }
  }
});

test('a closed GitLab iteration is reported on the import page and not invented', async ({ loggedInPage: page }) => {
  const issues = JSON.parse(fixture);
  issues[0].iteration.state = 3;
  let id;
  try {
    await navigateInApp(page, '/import/gitlab');
    await page.locator('#import-textarea').fill(JSON.stringify(issues));
    await page.locator('.js-import-without-mapping').click();
    const report = await waitForImportedBoard(page);
    expect(report.join('\n')).toMatch(/closed iteration .*?(?:is not imported|was skipped)/);
    expect(report.join('\n')).toContain('commitment and close snapshots');
    id = page.url().match(/\/b\/([^/]+)/)[1];
    expect(db.find('scrumSprints', { boardId: id })).toHaveLength(0);
    expect(db.find('scrumReleases', { boardId: id })).toHaveLength(1);
    expect(db.findOne('cards', { boardId: id, title: 'Pump controller' }).scrum.sprintId || null).toBeNull();
  } finally {
    if (id) {
      db.deleteMany('scrumReleases', { boardId: id });
      db.deleteMany('recoveryEvents', { boardIds: id });
      db.cleanup({ boardIds: [id] });
    }
  }
});

test('a current GitLab iteration without a snapshot imports as planned with a warning', async ({ loggedInPage: page }) => {
  const issues = JSON.parse(fixture);
  issues[0].iteration.state = 2;
  let id;
  try {
    await navigateInApp(page, '/import/gitlab');
    await page.locator('#import-textarea').fill(JSON.stringify(issues));
    await page.locator('.js-import-without-mapping').click();
    const report = await waitForImportedBoard(page);
    id = page.url().match(/\/b\/([^/]+)/)[1];
    expect(report.join('\n')).toContain('current iteration imported as planned because the export lacks a commitment snapshot');
    const sprints = db.find('scrumSprints', { boardId: id });
    expect(sprints).toHaveLength(1);
    expect(sprints[0]).toMatchObject({ name: 'Sprint 12', state: 'planned' });
    expect(sprints[0].startSnapshot).toBeUndefined();
    expect(db.findOne('cards', { boardId: id, title: 'Pump controller' }).scrum.sprintId).toBe(sprints[0]._id);
  } finally {
    if (id) {
      for (const collection of ['scrumSprints', 'scrumReleases', 'recoveryEvents']) {
        db.deleteMany(collection, collection === 'recoveryEvents' ? { boardIds: id } : { boardId: id });
      }
      db.cleanup({ boardIds: [id] });
    }
  }
});

test('GitLab import reports missing and unknown iteration states', async ({ loggedInPage: page }) => {
  const issues = JSON.parse(fixture);
  delete issues[0].iteration.state;
  issues[1].iteration = { id: 91, title: 'Unknown iteration', state: 'unrecognized' };
  let id;
  try {
    await navigateInApp(page, '/import/gitlab');
    await page.locator('#import-textarea').fill(JSON.stringify(issues));
    await page.locator('.js-import-without-mapping').click();
    const report = await waitForImportedBoard(page);
    id = page.url().match(/\/b\/([^/]+)/)[1];
    expect(report.join('\n')).toContain('iteration has no state; imported as planned');
    expect(report.join('\n')).toContain('unknown iteration state; iteration was not imported');
    expect(db.find('scrumSprints', { boardId: id }).map(sprint => [sprint.name, sprint.state])).toEqual([['Sprint 12', 'planned']]);
  } finally {
    if (id) {
      db.deleteMany('scrumSprints', { boardId: id });
      db.deleteMany('scrumReleases', { boardId: id });
      db.deleteMany('recoveryEvents', { boardIds: id });
      db.cleanup({ boardIds: [id] });
    }
  }
});

test('GitLab import reports invalid and reversed planning dates', async ({ loggedInPage: page }) => {
  const issues = JSON.parse(fixture);
  issues[0].iteration.start_date = '2026-10-20';
  for (const issue of issues) issue.milestone.due_date = 'invalid-date';
  let id;
  try {
    await navigateInApp(page, '/import/gitlab');
    await page.locator('#import-textarea').fill(JSON.stringify(issues));
    await page.locator('.js-import-without-mapping').click();
    const report = await waitForImportedBoard(page);
    id = page.url().match(/\/b\/([^/]+)/)[1];
    expect(report.join('\n')).toContain('invalid planned dates were omitted');
    expect(report.join('\n')).toContain('reversed planned dates were omitted');
    const sprint = db.findOne('scrumSprints', { boardId: id });
    const release = db.findOne('scrumReleases', { boardId: id });
    expect(sprint.name).toBe('Sprint 12');
    expect(release.name).toBe('v3.0');
    expect(sprint.plannedStart ?? null).toBeNull();
    expect(sprint.plannedEnd ?? null).toBeNull();
    expect(release.plannedEnd ?? null).toBeNull();
  } finally {
    if (id) {
      db.deleteMany('scrumSprints', { boardId: id });
      db.deleteMany('scrumReleases', { boardId: id });
      db.deleteMany('recoveryEvents', { boardIds: id });
      db.cleanup({ boardIds: [id] });
    }
  }
});

test('GitLab import preserves unnamed iterations and reports unnamed milestones', async ({ loggedInPage: page }) => {
  const issues = JSON.parse(fixture);
  delete issues[0].iteration.title;
  for (const issue of issues) delete issue.milestone.title;
  let id;
  try {
    await navigateInApp(page, '/import/gitlab');
    await page.locator('#import-textarea').fill(JSON.stringify(issues));
    await page.locator('.js-import-without-mapping').click();
    const report = await waitForImportedBoard(page);
    id = page.url().match(/\/b\/([^/]+)/)[1];
    expect(report.join('\n')).toContain('unnamed milestone was not imported');
    const sprint = db.findOne('scrumSprints', { boardId: id });
    expect(sprint.name).toBe('2026-10-05 – 2026-10-16');
    expect(db.findOne('scrumReleases', { boardId: id })).toBeFalsy();
  } finally {
    if (id) {
      db.deleteMany('scrumSprints', { boardId: id });
      db.deleteMany('scrumReleases', { boardId: id });
      db.deleteMany('recoveryEvents', { boardIds: id });
      db.cleanup({ boardIds: [id] });
    }
  }
});

test('GitLab import reports milestones with incomplete release state information', async ({ loggedInPage: page }) => {
  const issues = JSON.parse(fixture);
  issues[0].milestone.state = 'closed';
  issues[1].milestone.id = 12;
  issues[1].milestone.title = 'Next release';
  delete issues[1].milestone.state;
  let id;
  try {
    await navigateInApp(page, '/import/gitlab');
    await page.locator('#import-textarea').fill(JSON.stringify(issues));
    await page.locator('.js-import-without-mapping').click();
    const report = await waitForImportedBoard(page);
    id = page.url().match(/\/b\/([^/]+)/)[1];
    expect(report.join('\n')).toContain('closed milestone imported as released without a release date');
    expect(report.join('\n')).toContain('missing or unknown milestone state; imported as planned');
    const closed = db.findOne('scrumReleases', { boardId: id, name: 'v3.0' });
    const planned = db.findOne('scrumReleases', { boardId: id, name: 'Next release' });
    expect(closed.state).toBe('released');
    expect(closed.releasedAt ?? null).toBeNull();
    expect(planned.state).toBe('planned');
  } finally {
    if (id) {
      db.deleteMany('scrumSprints', { boardId: id });
      db.deleteMany('scrumReleases', { boardId: id });
      db.deleteMany('recoveryEvents', { boardIds: id });
      db.cleanup({ boardIds: [id] });
    }
  }
});

test('without the Scrum settings part, a GitLab import makes no sprints or releases', async ({ loggedInPage: page }) => {
  let id;
  const issues = JSON.parse(fixture);
  issues[0].labels = [...(issues[0].labels || []), 'milestone:v3.0'];
  try {
    await navigateInApp(page, '/import/gitlab');
    await page.locator('.js-import-part-toggle[data-field="scrum"]').click();
    await page.locator('#import-textarea').fill(JSON.stringify(issues));
    await page.locator('.js-import-without-mapping').click();
    await waitForImportedBoard(page);
    id = page.url().match(/\/b\/([^/]+)/)[1];
    expect(db.find('scrumSprints', { boardId: id })).toHaveLength(0);
    expect(db.find('scrumReleases', { boardId: id })).toHaveLength(0);
    expect(db.find('cards', { boardId: id }).every(card => !card.scrum)).toBe(true);
    // The milestone and iteration tags stay, as before.
    const board = db.findOne('boards', { _id: id });
    expect(board.labels.map(l => l.name)).toEqual(expect.arrayContaining(['milestone:v3.0', 'iteration:Sprint 12']));
    const label = board.labels.find(l => l.name === 'milestone:v3.0');
    const card = db.findOne('cards', { boardId: id, title: 'Pump controller' });
    expect(card.labelIds.filter(labelId => labelId === label._id)).toHaveLength(1);
  } finally {
    if (id) db.cleanup({ boardIds: [id] });
  }
});
