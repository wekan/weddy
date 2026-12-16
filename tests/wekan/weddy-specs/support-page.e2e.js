'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('Support content follows public and signed-in visibility', async ({ request, boardPage }) => {
  const before = db.findOne('settings', {}) || {};
  const text = `Support-${db.uid('text')}`;
  const title = `Support-${db.uid('title')}`;
  const set = fields => db.updateOne('settings', {}, { $set: fields });
  try {
    set({ supportPageEnabled: true, supportPagePublic: true, supportPageText: text, supportTitle: title });
    const pub = await request.get('/support', { maxRedirects: 0 });
    expect(pub.status()).toBe(200);
    const publicHtml = await pub.text();
    expect(publicHtml).toContain(text);
    expect(publicHtml).toContain('<h1>' + title + '</h1>');

    set({ supportPagePublic: false });
    const guest = await request.get('/support', { maxRedirects: 0 });
    expect(guest.status()).toBe(200);
    const guestHtml = await guest.text();
    expect(guestHtml).toContain('Support info is only for logged in users.');
    expect(guestHtml).not.toContain(text);
    expect(guestHtml).not.toContain(title);
    expect(guest.headers()['cache-control']).toContain('no-store');
    await boardPage.goto('/');
    await boardPage.locator('.js-open-header-member-menu').first().click();
    await boardPage.locator('.pop-over a[href="/support"]').click();
    await expect(boardPage.locator('.support-page-content')).toContainText(text);

    set({ supportPagePublic: true, supportPageText: '' });
    await boardPage.reload();
    await expect(boardPage.locator('.support-page-content')).toContainText('Support info has not been added yet');

    set({ supportPageEnabled: false, supportPageText: text });
    await boardPage.reload();
    await expect(boardPage.locator('.support-page-content')).not.toContainText(text);
    await boardPage.goto('/');
    await boardPage.locator('.js-open-header-member-menu').first().click();
    await expect(boardPage.locator('.pop-over a[href="/support"]')).toHaveCount(0);
  } finally {
    set({
      supportPageEnabled: before.supportPageEnabled ?? false,
      supportPagePublic: before.supportPagePublic ?? false,
      supportPageText: before.supportPageText ?? '',
      supportTitle: before.supportTitle ?? '',
    });
  }
});

test('Site admins can save Support settings from Appearance', async ({ page, adminUser, boardPage }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const before = db.findOne('settings', {});
  const fields = ['supportPageEnabled', 'supportPagePublic', 'supportTitle', 'supportPageText'];
  try {
    expect((await boardPage.goto('/admin/settings/appearance')).status()).toBe(404);
    await loginWithToken(page, adminUser.id, adminUser.token);
    await page.goto('/admin/settings/appearance');
    const form = page.locator('.js-admin-support');
    await form.locator('[name=enabled]').check();
    await form.locator('[name=public]').check();
    await form.locator('[name=title]').fill('Support test title');
    await form.locator('[name=content]').fill('Support test content');
    await Promise.all([page.waitForEvent('load'), form.locator('button[type=submit]').click()]);
    await expect.poll(() => db.findOne('settings', {})).toMatchObject({
      supportPageEnabled: true, supportPagePublic: true,
      supportTitle: 'Support test title', supportPageText: 'Support test content',
    });
    await form.getByRole('link', { name: /^support$/i }).click();
    await expect(page).toHaveTitle(/Support test title/);
    await expect(page.getByRole('heading', { name: 'Support test title', exact: true })).toBeVisible();
    await expect(page.locator('.support-page-content')).toContainText('Support test content');
  } finally {
    const $set = {}, $unset = {};
    for (const field of fields) {
      if (Object.hasOwn(before, field)) $set[field] = before[field];
      else $unset[field] = '';
    }
    db.updateOne('settings', {}, { $set, $unset });
  }
});

test('Site admins can save Support settings with JavaScript disabled', async ({ browser, baseURL, adminUser, boardPage }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const before = db.findOne('settings', {});
  const fields = ['supportPageEnabled', 'supportPagePublic', 'supportTitle', 'supportPageText'];
  const loginContext = await browser.newContext({ baseURL });
  const guestContext = await browser.newContext({ baseURL, javaScriptEnabled: false });
  let context;
  try {
    const login = await loginContext.newPage();
    await loginWithToken(login, adminUser.id, adminUser.token);
    context = await browser.newContext({ baseURL, javaScriptEnabled: false, storageState: await loginContext.storageState() });
    const page = await context.newPage();
    await page.goto('/admin/settings/appearance');
    const form = page.locator('.js-admin-support');
    await form.locator('[name=enabled]').check();
    await form.locator('[name=public]').check();
    await form.locator('[name=title]').fill('Support without scripts');
    await form.locator('[name=content]').fill('First line\nSecond line');
    await form.locator('button[type=submit]').click();
    await expect(form.locator('[name=title]')).toHaveValue('Support without scripts');
    const denied = await boardPage.request.post('/admin/settings/support', { form: { title: 'Denied' } });
    expect(denied.status()).toBe(404);
    await form.getByRole('link', { name: /^support$/i }).click();
    await expect(page.getByRole('heading', { name: 'Support without scripts', exact: true })).toBeVisible();
    await expect(page.locator('.support-page-content')).toContainText('Second line');
    const guest = await guestContext.newPage();
    await guest.goto('/support');
    await expect(guest.locator('.support-page-content')).toContainText('Second line');

    await page.goto('/admin/settings/appearance');
    await form.locator('[name=public]').uncheck();
    await form.locator('button[type=submit]').click();
    await guest.reload();
    await expect(guest.locator('.support-page-content')).toContainText('Support info is only for logged in users.');
    await expect(guest.locator('.support-page-content')).not.toContainText('Second line');
    await page.goto('/support');
    await expect(page.locator('.support-page-content')).toContainText('Second line');

    await page.goto('/admin/settings/appearance');
    await form.locator('[name=enabled]').uncheck();
    await form.locator('button[type=submit]').click();
    await page.goto('/support');
    await expect(page.locator('.support-page-content')).not.toContainText('Second line');
    await guest.reload();
    await expect(guest.locator('.support-page-content')).not.toContainText('Second line');
  } finally {
    const $set = {}, $unset = {};
    for (const field of fields) {
      if (Object.hasOwn(before, field)) $set[field] = before[field];
      else $unset[field] = '';
    }
    db.updateOne('settings', {}, { $set, $unset });
    await guestContext.close();
    await context?.close();
    await loginContext.close();
  }
});

test('Accessibility page displays the configured statement to signed-in users', async ({ request, boardPage, board }) => {
  const before = db.findOne('accessibilitySettings', {});
  const id = before?._id ?? db.uid('accessibility');
  const statement = { enabled: true, title: 'Accessibility statement title', body: 'Accessibility statement body' };
  try {
    if (before) db.updateOne('accessibilitySettings', { _id: id }, { $set: statement });
    else db.insertOne('accessibilitySettings', { _id: id, ...statement });
    const guest = await request.get('/accessibility', { maxRedirects: 0 });
    expect(guest.status()).toBe(303);
    expect(await guest.text()).not.toContain(statement.body);
    const boardPath = `/b/${board.boardId}/${board.slug}`;
    await boardPage.goto(boardPath);
    await boardPage.locator('.js-toggle-page-sidebar').first().click();
    await boardPage.locator('.sidebar-accessibility').click();
    await expect(boardPage.getByRole('heading', { name: statement.title })).toBeVisible();
    await expect(boardPage.locator('.accessibility-page-content')).toContainText(statement.body);
    db.updateOne('accessibilitySettings', { _id: id }, { $set: { enabled: false } });
    await boardPage.reload();
    await expect(boardPage.locator('.accessibility-page-content')).toContainText('Accessibility info has not been added yet');
    expect(await boardPage.content()).not.toContain(statement.body);
    await boardPage.goto(boardPath);
    await expect(boardPage.locator('.sidebar-accessibility')).toHaveCount(0);
  } finally {
    db.deleteMany('accessibilitySettings', { _id: id });
    if (before) db.insertOne('accessibilitySettings', before);
  }
});

test('Site admins can save the Accessibility statement from Appearance', async ({ page, adminUser, boardPage }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const before = db.findOne('accessibilitySettings', {});
  try {
    const denied = await boardPage.request.post('/admin/settings/accessibility', {
      form: { enabled: 'on', title: 'Denied statement' }, maxRedirects: 0,
    });
    expect(denied.status()).toBe(404);
    await loginWithToken(page, adminUser.id, adminUser.token);
    await page.goto('/admin/settings/appearance');
    const form = page.locator('.js-admin-accessibility');
    await form.locator('[name=enabled]').check();
    await form.locator('[name=title]').fill('Saved accessibility title');
    const body = form.locator('[name=body]');
    await body.fill('');
    await form.locator('.js-accessibility-draft').click();
    await expect(body).toHaveValue(/## Feedback and contact/);
    await body.fill('Saved accessibility body');
    await form.locator('.js-accessibility-draft').click();
    await expect(body).toHaveValue('Saved accessibility body');
    await Promise.all([page.waitForEvent('load'), form.locator('button[type=submit]').click()]);
    await expect(form.locator('[name=enabled]')).toBeChecked();
    await expect(form.locator('[name=body]')).toHaveValue('Saved accessibility body');
    await form.getByRole('link', { name: 'Accessibility' }).click();
    await expect(page.getByRole('heading', { name: 'Saved accessibility title' })).toBeVisible();
    await expect(page.locator('.accessibility-page-content')).toContainText('Saved accessibility body');
  } finally {
    const after = db.findOne('accessibilitySettings', {});
    if (after) db.deleteMany('accessibilitySettings', { _id: after._id });
    if (before) db.insertOne('accessibilitySettings', before);
  }
});

test('Appearance saves Markdown text shown on the sign-in page', async ({ page, request, adminUser, browser }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const before = db.findOne('settings', {});
  try {
    await loginWithToken(page, adminUser.id, adminUser.token);
    await page.goto('/admin/settings/appearance');
    const form = page.locator('.js-admin-login-text');
    db.updateOne('settings', {}, { $set: { hideLogo: false } });
    const loginLogo = 'https://example.invalid/login-logo.png';
    const headerLogo = 'https://example.invalid/header-logo.png';
    await form.locator('[name=loginLogo]').fill(loginLogo);
    await form.locator('[name=headerLogo]').fill(headerLogo);
    const loginLink = 'https://example.invalid/login-help';
    const headerLink = 'https://example.invalid/home';
    await form.locator('[name=loginLink]').fill(loginLink);
    await form.locator('[name=headerLink]').fill(headerLink);
    await form.locator('[name=headerHeight]').fill('42');
    await form.locator('[name=loginBackground]').fill('#1b365d');
    const helpUrl = 'https://example.invalid/help';
    await form.locator('[name=helpLink]').fill(helpUrl);
    await form.locator('[name=productName]').fill('Example Workspace');
    await form.locator('textarea[name=content]').fill('**Sign-in instructions**');
    await Promise.all([page.waitForEvent('load'), form.locator('button[type=submit]').click()]);
    await expect(form.locator('textarea[name=content]')).toHaveValue('**Sign-in instructions**');
    const response = await request.get('/sign-in');
    expect(response.status()).toBe(200);
    const signInHtml = await response.text();
    expect(signInHtml).toContain('<strong>Sign-in instructions</strong>');
    expect(signInHtml).toContain(loginLogo);
    expect(signInHtml).toContain(' - Example Workspace</title>');
    expect(signInHtml).toContain('background-color:#1b365d');
    const guest = await browser.newContext();
    try {
      const login = await guest.newPage();
      await login.goto(new URL('/sign-in', page.url()).href);
      await expect(login.locator('body')).toHaveCSS('background-color', 'rgb(27, 54, 93)');
      await expect(login.locator('.auth-logo')).toHaveAttribute('alt', 'Example Workspace');
      await expect(login.locator('.textBelowCustomLoginLogo')).toHaveCSS('background-color', 'rgb(27, 54, 93)');
      await expect(login.locator('.textBelowCustomLoginLogo strong')).toHaveCSS('color', 'rgb(255, 255, 255)');
      db.updateOne('settings', {}, { $set: { loginBackgroundColor: '#eee' } });
      await login.reload();
      await expect(login.locator('.textBelowCustomLoginLogo strong')).toHaveCSS('color', 'rgb(0, 0, 0)');
      db.updateOne('settings', {}, { $set: { loginBackgroundColor: 'blue' } });
      await login.reload();
      await expect(login.locator('body')).not.toHaveCSS('background-color', 'rgb(27, 54, 93)');
    } finally {
      await guest.close();
    }
    expect(signInHtml).toContain('href="' + loginLink + '"');
    await expect(form.locator('[name=headerLogo]')).toHaveValue(headerLogo);
    await page.goto('/');
    await expect(page.locator('.header-logo')).toHaveAttribute('src', headerLogo);
    await expect(page.locator('.header-logo')).toHaveAttribute('height', '42');
    await expect(page.locator('.header-logo')).toHaveCSS('height', '42px');
    await expect(page.locator('.header-logo')).toHaveAttribute('alt', 'Example Workspace');
    await expect(page.locator('.js-custom-help')).toHaveAttribute('href', helpUrl);
    await expect(page.locator('.js-custom-help')).toHaveAttribute('rel', 'noopener noreferrer');
    await page.locator('.js-open-header-member-menu').first().click();
    await expect(page.locator('.pop-over .js-member-custom-help')).toHaveAttribute('href', helpUrl);
    await expect(page.locator('.pop-over .js-member-custom-help')).toHaveAttribute('target', '_blank');

    await expect(page.locator('a').filter({ has: page.locator('.header-logo') })).toHaveAttribute('href', headerLink);
    db.updateOne('settings', {}, { $set: { hideLogo: true } });
    await page.reload();
    await expect(page.locator('.header-logo')).toHaveCount(0);
    const failed = await request.post('/sign-in', {
      form: { username: db.uid('unknown-user'), password: 'invalid-test-password' },
      maxRedirects: 0,
    });
    expect([401, 403]).toContain(failed.status());
    const html = await failed.text();
    expect(html).toContain('js-login-error');
    expect(html).toContain('<strong>Sign-in instructions</strong>');
  } finally {
    const $set = {}, $unset = {};
    for (const field of ['textBelowCustomLoginLogo', 'customLoginLogoImageUrl', 'customTopLeftCornerLogoImageUrl', 'customTopLeftCornerLogoLinkUrl', 'customLoginLogoLinkUrl', 'customTopLeftCornerLogoHeight', 'loginBackgroundColor', 'customHelpLinkUrl', 'productName', 'hideLogo']) {
      if (Object.hasOwn(before, field)) $set[field] = before[field];
      else $unset[field] = '';
    }
    db.updateOne('settings', {}, { $set, $unset });
  }
});

test('Appearance saves local logo images', async ({ page, browser, adminUser }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const before = db.findOne('settings', {});
  const fields = ['customLoginLogoImageUrl', 'customTopLeftCornerLogoImageUrl', 'hideLogo'];
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a+V0AAAAASUVORK5CYII=';
  const image = 'data:image/png;base64,' + png;
  try {
    db.updateOne('settings', {}, { $set: { hideLogo: false } });
    await loginWithToken(page, adminUser.id, adminUser.token);
    await page.goto('/admin/settings/appearance');
    const form = page.locator('.js-admin-login-text');
    for (const field of ['loginLogo', 'headerLogo']) {
      const upload = form.locator(`input[type=file][data-field="${field}"]`);
      await upload.setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
      await expect(form.locator(`[name="${field}"]`)).toHaveValue(image);
    }
    const loginFile = form.locator('input[type=file][data-field="loginLogo"]');
    await loginFile.setInputFiles({ name: 'logo.txt', mimeType: 'text/plain', buffer: Buffer.from('Not an image') });
    await expect(form.locator('.js-admin-login-text-error')).toBeVisible();
    await expect(form.locator('[name=loginLogo]')).toHaveValue(image);
    await Promise.all([page.waitForEvent('load'), form.locator('button[type=submit]').click()]);
    await expect(page.locator('.header-logo')).toHaveAttribute('src', image);
    const guest = await browser.newContext();
    try {
      const login = await guest.newPage();
      await login.goto(new URL('/sign-in', page.url()).href);
      await expect(login.locator('.auth-logo')).toHaveAttribute('src', image);
    } finally {
      await guest.close();
    }
  } finally {
    const $set = {}, $unset = {};
    for (const field of fields) {
      if (Object.hasOwn(before, field)) $set[field] = before[field];
      else $unset[field] = '';
    }
    db.updateOne('settings', {}, { $set, $unset });
  }
});

test('Site admins can enable and disable an instance announcement', async ({ browser, baseURL, adminUser, boardPage }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const before = db.findOne('announcements', {});
  const adminContext = await browser.newContext({ baseURL });
  const page = await adminContext.newPage();
  try {
    expect((await boardPage.request.post('/admin/settings/announcement', {
      form: { enabled: 'on', body: 'Denied notice' }, maxRedirects: 0,
    })).status()).toBe(404);
    await loginWithToken(page, adminUser.id, adminUser.token);
    await page.goto('/admin/settings/appearance');
    const form = page.locator('.js-admin-announcement');
    await form.locator('[name=enabled]').check();
    await form.locator('[name=title]').fill('Notice title');
    await form.locator('[name=body]').fill('**Scheduled maintenance**');
    await Promise.all([page.waitForEvent('load'), form.locator('button[type=submit]').click()]);
    await boardPage.goto('/');
    await expect(boardPage.locator('.site-announcement strong')).toHaveText('Scheduled maintenance');
    await expect(boardPage.locator('.site-announcement-title')).toHaveText('Notice title');
    const oldVersion = await boardPage.locator('.site-announcement input[name=version]').inputValue();
    await boardPage.locator('.js-dismiss-site-announcement').click();
    await expect(boardPage.locator('.site-announcement')).toHaveCount(0);
    await boardPage.reload();
    await expect(boardPage.locator('.site-announcement')).toHaveCount(0);
    await page.goto('/admin/settings/appearance');
    await expect(page.locator('.site-announcement')).toContainText('Scheduled maintenance');
    await form.locator('[name=enabled]').check();
    await form.locator('[name=title]').fill('Updated notice title');
    await form.locator('[name=body]').fill('**Scheduled maintenance**');
    await Promise.all([page.waitForEvent('load'), form.locator('button[type=submit]').click()]);
    await expect.poll(() => db.findOne('announcements', {})).toMatchObject({ enabled: true, title: 'Updated notice title' });
    await boardPage.goto('/');
    await expect(boardPage.locator('.site-announcement-title')).toHaveText('Updated notice title');
    const stale = await boardPage.request.post('/announcement/dismiss', {
      form: { version: oldVersion }, maxRedirects: 0,
    });
    expect(stale.status()).toBe(303);
    await boardPage.reload();
    await expect(boardPage.locator('.site-announcement-title')).toHaveText('Updated notice title');


    await page.goto('/admin/settings/appearance');
    await form.locator('[name=enabled]').uncheck();
    await Promise.all([page.waitForEvent('load'), form.locator('button[type=submit]').click()]);
    await boardPage.reload();
    await expect(boardPage.locator('.site-announcement')).toHaveCount(0);
  } finally {
    await adminContext.close();
    const after = db.findOne('announcements', {});
    if (after) db.deleteMany('announcements', { _id: after._id });
    if (before) db.insertOne('announcements', before);
  }
});

test('Appearance hides the board activities section without changing boards', async ({ browser, baseURL, adminUser, boardPage, board }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const before = db.findOne('settings', {});
  const context = await browser.newContext({ baseURL });
  const admin = await context.newPage();
  const field = 'hideBoardActivitiesOnAllBoards';
  try {
    db.updateOne('settings', {}, { $set: { [field]: false, hideCardCounterList: false, hideBoardMemberList: false } });
    const path = `/b/${board.boardId}/${board.slug}`;
    const tile = boardPage.locator(`.js-board[data-id="${board.boardId}"]`);
    await boardPage.goto('/allboards/remaining');
    await expect(tile).toBeVisible();
    await expect(tile.locator('.minicard-lists')).toHaveCount(0);
    await expect(tile.locator('.minicard-members')).toHaveCount(0);
    await boardPage.goto(path);
    const menu = boardPage.locator('.board-sidebar .js-open-board-menu');
    if (!(await menu.isVisible())) await boardPage.locator('.js-toggle-page-sidebar').first().click();
    await menu.click();
    const counters = boardPage.locator('.js-pop-over .js-board-list-counters');
    await counters.locator('[name=enabled]').check();
    await Promise.all([boardPage.waitForEvent('load'), counters.locator('button').click()]);
    if (!(await menu.isVisible())) await boardPage.locator('.js-toggle-page-sidebar').first().click();
    await menu.click();
    const members = boardPage.locator('.js-pop-over .js-board-tile-members');
    await members.locator('[name=enabled]').check();
    await Promise.all([boardPage.waitForEvent('load'), members.locator('button').click()]);
    await boardPage.goto('/allboards/remaining');
    await expect(tile.locator('.minicard-lists .item').first()).toContainText('(1)');
    await expect(tile.locator('.minicard-members .member')).toHaveCount(1);
    await boardPage.goto(path);
    await expect(boardPage.locator('.js-toggle-show-activities')).toHaveCount(1);
    const original = db.findOne('boards', { _id: board.boardId }).showActivities;
    await loginWithToken(admin, adminUser.id, adminUser.token);
    await admin.goto('/admin/settings/appearance');
    const form = admin.locator('.js-admin-login-text');
    await form.locator('[name=hideBoardActivities]').check();
    await form.locator('[name=hideCardCounters]').check();
    await form.locator('[name=hideBoardMembers]').check();
    await Promise.all([admin.waitForEvent('load'), form.locator('button[type=submit]').click()]);
    await boardPage.reload();
    await expect(boardPage.locator('.js-toggle-show-activities')).toHaveCount(0);
    expect(db.findOne('boards', { _id: board.boardId }).showActivities).toBe(original);
    await boardPage.goto('/allboards/remaining');
    await expect(tile.locator('.minicard-lists')).toHaveCount(0);
    await expect(tile.locator('.minicard-members')).toHaveCount(0);
    await form.locator('[name=hideBoardActivities]').uncheck();
    await form.locator('[name=hideCardCounters]').uncheck();
    await form.locator('[name=hideBoardMembers]').uncheck();
    await Promise.all([admin.waitForEvent('load'), form.locator('button[type=submit]').click()]);
    await boardPage.reload();
    await expect(tile.locator('.minicard-lists .item').first()).toContainText('(1)');
    await expect(tile.locator('.minicard-members .member')).toHaveCount(1);
    await boardPage.goto(path);
    await expect(boardPage.locator('.js-toggle-show-activities')).toHaveCount(1);
    expect(db.findOne('boards', { _id: board.boardId }).showActivities).toBe(original);

  } finally {
    await context.close();
    const $set = {}, $unset = {};
    for (const key of [field, 'hideCardCounterList', 'hideBoardMemberList']) {
      if (Object.hasOwn(before, key)) $set[key] = before[key];
      else $unset[key] = '';
    }
    db.updateOne('settings', {}, { $set, $unset });
  }
});

test('Appearance customizes board visibility descriptions', async ({ browser, baseURL, adminUser, boardPage }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const before = db.findOne('settings', {});
  const context = await browser.newContext({ baseURL });
  const admin = await context.newPage();
  const fields = { private: 'customPrivateBoardDesc', public: 'customPublicBoardDesc' };
  const labels = { private: 'Only project members <internal>', public: 'Visible to partner teams' };
  const picker = boardPage.locator('.js-change-visibility');
  const description = mode => boardPage.locator(`.js-pop-over form:has([value="${mode}"]) .sub-name`);
  try {
    db.updateOne('settings', {}, { $unset: Object.fromEntries(Object.values(fields).map(field => [field, ''])) });
    await boardPage.reload();
    await picker.click();
    const defaults = {};
    for (const mode of Object.keys(fields)) {
      await expect(description(mode)).toBeVisible();
      defaults[mode] = await description(mode).textContent();
      expect(defaults[mode]).toBeTruthy();
    }
    await loginWithToken(admin, adminUser.id, adminUser.token);
    await admin.goto('/admin/settings/appearance');
    const form = admin.locator('.js-admin-login-text');
    for (const [mode, field] of Object.entries(fields)) {
      await form.locator(`[name=${field}]`).fill(`  ${labels[mode]}  `);
    }
    await Promise.all([admin.waitForEvent('load'), form.locator('button[type=submit]').click()]);
    await boardPage.reload();
    await picker.click();
    for (const mode of Object.keys(fields)) await expect(description(mode)).toHaveText(labels[mode]);

    for (const field of Object.values(fields)) await form.locator(`[name=${field}]`).fill('   ');
    await Promise.all([admin.waitForEvent('load'), form.locator('button[type=submit]').click()]);
    await boardPage.reload();
    await picker.click();
    for (const mode of Object.keys(fields)) await expect(description(mode)).toHaveText(defaults[mode]);
  } finally {
    await context.close();
    const $set = {}, $unset = {};
    for (const field of Object.values(fields)) {
      if (Object.hasOwn(before, field)) $set[field] = before[field];
      else $unset[field] = '';
    }
    db.updateOne('settings', {}, { $set, $unset });
  }
});

test('Appearance restricts board creation to site admins', async ({ browser, baseURL, adminUser, boardPage }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const collection = 'tableVisibilityModeSettings';
  const selector = { _id: 'tableVisibilityMode-boardCreationAdminOnly' };
  const before = db.findOne(collection, selector);
  const context = await browser.newContext({ baseURL });
  const admin = await context.newPage();
  const createBoard = page => page.locator('#header-new-board-icon');
  try {
    await loginWithToken(admin, adminUser.id, adminUser.token);
    await admin.goto('/admin/settings/appearance');
    const form = admin.locator('.js-admin-board-creation');
    const checkbox = form.locator('[name=adminOnly]');
    await checkbox.check();
    await Promise.all([admin.waitForEvent('load'), form.locator('button').click()]);
    await expect(checkbox).toBeChecked();
    await expect(createBoard(admin)).toBeAttached();
    await boardPage.goto('/allboards/remaining');
    await expect(createBoard(boardPage)).toHaveCount(0);
    await expect(boardPage.locator('.js-add-board-form')).toHaveCount(0);

    await checkbox.uncheck();
    await Promise.all([admin.waitForEvent('load'), form.locator('button').click()]);
    await expect(checkbox).not.toBeChecked();
    await boardPage.reload();
    await expect(createBoard(boardPage)).toBeAttached();
  } finally {
    await context.close();
    db.deleteMany(collection, selector);
    if (before) db.insertOne(collection, before);
  }
});

test('Appearance limits boards to private visibility', async ({ browser, baseURL, adminUser, boardPage, board }) => {
  const { loginWithToken } = require('../tests/playwright/helpers/auth');
  const collection = 'tableVisibilityModeSettings';
  const selector = { _id: 'tableVisibilityMode-allowPrivateOnly' };
  const before = db.findOne(collection, selector);
  const scope = { _id: board.boardId };
  const path = `/b/${board.boardId}/${board.slug}`;
  const context = await browser.newContext({ baseURL });
  const admin = await context.newPage();
  try {
    await loginWithToken(admin, adminUser.id, adminUser.token);
    await admin.goto('/admin/settings/appearance');
    const form = admin.locator('.js-admin-private-boards');
    const checkbox = form.locator('[name=privateOnly]');
    await checkbox.check();
    await Promise.all([admin.waitForEvent('load'), form.locator('button').click()]);
    await expect(checkbox).toBeChecked();
    await boardPage.goto(path);
    await boardPage.locator('.js-change-visibility').click();
    const popup = boardPage.locator('.js-pop-over');
    await expect(popup.locator('[name=visibility][value=private]')).toBeAttached();
    await expect(popup.locator('[name=visibility][value=public], [name=visibility][value=instance]')).toHaveCount(0);
    const response = await boardPage.request.post(`/b/${board.boardId}/visibility`, { form: { visibility: 'public' } });
    expect(response.status()).toBe(403);
    db.updateOne('boards', scope, { $set: { permission: 'public' } });
    await boardPage.goto(path);
    await expect(boardPage.getByText('Boards visibility: Allow private boards only')).toBeVisible();
    await expect(boardPage.locator('.board-canvas')).toHaveCount(0);
    await checkbox.uncheck();
    await Promise.all([admin.waitForEvent('load'), form.locator('button').click()]);
    await boardPage.reload();
    await expect(boardPage.locator('.board-canvas')).toBeVisible();
  } finally {
    await context.close();
    db.updateOne('boards', scope, { $set: { permission: 'private' } });
    db.deleteMany(collection, selector);
    if (before) db.insertOne(collection, before);
  }
});

test('Member settings show list card counts above the chosen threshold', async ({ boardPage: page, board }) => {
  const count = page.locator('.js-list .cardCount', { hasText: /^1 Card$/ });
  async function setThreshold(value) {
    await page.locator('.js-open-header-member-menu').first().click();
    await page.locator('.js-pop-over .js-change-settings').click();
    const settings = page.locator('.js-pop-over[data-popup=changeSettingsPopup]');
    await settings.locator('#show-cards-count-at').fill(value);
    await Promise.all([page.waitForEvent('load'), settings.locator('.js-apply-user-settings').click()]);
  }
  await expect(count).toHaveCount(0);
  await setThreshold('0');
  await expect(count.filter({ visible: true }).first()).toBeVisible();
  await page.evaluate(() => localStorage.setItem('wekan-mobile-mode', 'true'));
  await page.reload();
  const compact = page.locator(`.mini-list.js-select-list[data-list="${board.listIds[0]}"]`);
  await expect(compact.locator('.cardCount')).toHaveText('1 Card');
  await compact.click();
  const expanded = page.locator(`.list.js-list[data-list="${board.listIds[0]}"]`);
  await expect(expanded.locator('.cardCount')).toHaveText('1 Card');
  await setThreshold('1');
  await expect(count).toHaveCount(0);
});

test('Member settings can rescue an unsaved card description on Escape', async ({ boardPage: page }) => {
  const card = page.locator('.js-minicard', { hasText: 'Alpha Card' });
  const description = page.locator('.js-card-details .card-details-group-description');
  const input = description.locator('.js-new-description-input');
  await page.locator('.js-open-header-member-menu').first().click();
  await page.locator('.js-pop-over .js-change-settings').click();
  const setting = page.locator('.js-pop-over .js-rescue-card-description');
  await setting.click();
  await expect(setting).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Escape');
  await card.click();
  const edit = description.locator('[data-opens=edit-description]').first();
  await edit.click();
  await input.fill('Discard this draft');
  page.once('dialog', dialog => dialog.dismiss());
  await input.press('Escape');
  await expect(input).toHaveCount(0);
  await edit.click();
  await expect(input).not.toHaveValue('Discard this draft');
  await input.fill('Keep this draft');
  page.once('dialog', dialog => dialog.accept());
  await input.press('Escape');
  await expect(description.locator('.card-description-view')).toHaveText('Keep this draft');
  await page.reload();
  if (!(await description.isVisible())) await card.click();
  await expect(description.locator('.card-description-view')).toHaveText('Keep this draft');
});

test('Board links can filter by member username and label name', async ({ boardPage: page, board, user, user2 }) => {
  db.addBoardMember({ boardId: board.boardId, userId: user2.id });
  const scope = { boardId: board.boardId };
  const labels = [{ _id: 'urgent-url', name: 'Urgent', color: 'red' }];
  db.updateOne('boards', { _id: board.boardId }, { $set: { labels } });
  db.updateOne('cards', { ...scope, title: 'Alpha Card' }, {
    $set: { members: [user.id], labelIds: [labels[0]._id] },
  });
  db.updateOne('cards', { ...scope, title: 'Beta Card' }, { $set: { members: [user2.id] } });
  const path = `/b/${board.boardId}/${board.slug}`;
  const alpha = page.locator('.js-minicard', { hasText: 'Alpha Card' });
  const beta = page.locator('.js-minicard', { hasText: 'Beta Card' });

  await page.goto(`${path}?member=${user.username}&label=missing`);
  await expect(alpha).toBeVisible();
  await expect(beta).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`member=${user.username}$`));
  await page.locator('.js-open-filter-view:visible').first().click();
  const member = page.locator(`.js-people-filter[data-kind=member][data-filter-id="${user.id}"] input`);
  await expect(member).toBeChecked();
  await member.uncheck();
  await expect(beta).toBeVisible();
  await expect(page).not.toHaveURL(/member=/);

  await page.goto(`${path}?member=missing&label=URGENT`);
  await page.reload();
  await expect(alpha).toBeVisible();
  await expect(beta).toHaveCount(0);
  await expect(page).toHaveURL(/\?label=URGENT$/);
  const label = page.locator('.js-toggle-label-filter[data-filter-id=urgent-url]');
  if (!(await label.isVisible())) await page.locator('.js-open-filter-view:visible').first().click();
  await expect(label.locator('input')).toBeChecked();
  await label.click();
  await expect(beta).toBeVisible();
  await expect(alpha).toHaveCount(0);
  await expect(page).not.toHaveURL(/[?&]label=/);
  await expect(page).toHaveURL(/xlabels=urgent-url/);
});

for (const linked of [false, true]) {
  test(`Minicard checklist folds persist across reloads on right-to-left boards${linked ? ' for linked cards' : ''}`, async ({ boardPage: page, board, user }) => {
    const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
    const shownCardId = linked ? db.uid('linked') : card._id;
    if (linked) db.insertOne('cards', {
      ...card, _id: shownCardId, title: 'Linked Alpha', listId: board.listIds[1],
      linkedId: card._id, type: 'cardType-linkedCard', sort: 50,
    });
    const checklistId = db.uid('checklist');
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': 'fa' } });
    db.updateOne('boards', { _id: board.boardId }, { $set: { sharedListHeaders: true } });
    db.insertOne('checklists', {
      _id: checklistId, boardId: board.boardId, cardId: card._id,
      title: 'Checklist for fold testing', sort: 0, showChecklistAtMinicard: true,
    });
    db.insertOne('checklistItems', {
      _id: db.uid('item'), boardId: board.boardId, cardId: card._id,
      checklistId, title: 'Check this item', sort: 0, isFinished: false,
    });
    const group = page.locator(`.js-minicard[data-card-id="${shownCardId}"] .minicard-checklist`);
    const caret = group.locator('.js-collapse-checklist');
    const item = group.locator('.js-checklist-item');
    const stored = () => db.findOne('users', { _id: user.id }).profile.collapsedCardSections?.[shownCardId]?.[`checklist-${checklistId}`];
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(item).toBeVisible();
    await caret.click();
    await expect.poll(stored).toBe(true);
    await page.reload();
    await expect(caret).toHaveAttribute('aria-expanded', 'false');
    await expect(item).toHaveCount(0);
    await caret.click();
    await expect.poll(stored).not.toBe(true);
    await page.reload();
    await expect(caret).toHaveAttribute('aria-expanded', 'true');
    await expect(item).toBeVisible();
    await expect(page.locator('.js-card-details')).toHaveCount(0);
    if (linked) {
      await expect(page.locator(`.js-minicard[data-card-id="${card._id}"] .js-checklist-item`)).toBeVisible();
    }
  });
}

test('Parent card filter shows direct subtasks and clears from the sidebar', async ({ boardPage: page, board }) => {
  const scope = { boardId: board.boardId };
  const alpha = db.findOne('cards', { ...scope, title: 'Alpha Card' });
  const beta = db.findOne('cards', { ...scope, title: 'Beta Card' });
  db.updateOne('cards', { _id: beta._id }, { $set: { parentId: alpha._id } });
  db.updateOne('cards', { ...scope, title: 'Gamma Card' }, { $set: { parentId: beta._id } });
  await page.reload();
  await page.locator('.js-open-filter-view:visible').first().click();
  const options = page.locator('.js-toggle-parent-filter');
  await expect(options).toHaveCount(2);
  await options.filter({ hasText: 'Alpha Card' }).click();
  const cards = page.locator('.board-canvas .js-minicard');
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('Beta Card');
  await page.reload();
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('Beta Card');
  const clear = options.filter({ hasText: 'Alpha Card' });
  if (!(await clear.isVisible())) await page.locator('.js-open-filter-view:visible').first().click();
  await expect(clear).toHaveAttribute('aria-pressed', 'true');
  await clear.click();
  await expect(cards).toHaveCount(3);
  expect(db.findOne('cards', { _id: beta._id }).parentId).toBe(alpha._id);
});

test('Subtasks shortcut on a card without children shows an empty filter', async ({ boardPage: page, board }) => {
  const parent = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  await page.locator('.js-minicard', { hasText: 'Alpha Card' }).click();
  await page.locator('.js-card-details .js-open-subtasks-menu').click();
  await page.locator('.js-pop-over .js-filter-subtasks').click();
  await expect(page.locator('.js-card-details')).toHaveCount(0);
  const option = page.locator(`.js-toggle-parent-filter[data-parent-id="${parent._id}"]`);
  await expect(option).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.board-canvas .js-minicard')).toHaveCount(0);
  await option.click();
  await expect(page.locator('.board-canvas .js-minicard')).toHaveCount(3);
});
