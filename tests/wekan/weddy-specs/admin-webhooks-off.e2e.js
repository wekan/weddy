'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken, openBoard } = require('../tests/playwright/helpers/auth');
const { holdSharedSetting } = require('../tests/playwright/helpers/sharedSettingLock');

holdSharedSetting(test, 'webhooks-switch');

test('Features can pause webhook writes and restore the board menu', { tag: '@site-wide' }, async ({ page, boardPage, board, adminUser, browser, baseURL }) => {
  const { boardId, slug } = board;
  const settings = db.findOne('settings', {});
  const selector = { _id: settings._id };
  const hookId = db.uid('hook');
  db.addBoardMember({ boardId, userId: adminUser.id, isAdmin: true });
  db.updateOne('settings', selector, { $set: { webhooksDisabled: false } });
  db.insertOne('integrations', { _id: hookId, boardId, userId: adminUser.id, type: 'outgoing-webhooks',
    url: 'https://hooks.example/kept', enabled: false, activities: [] });
  const native = process.env.WEKAN_PLAYWRIGHT_TARGET === 'welite-html5'
    ? await browser.newContext({ baseURL, userAgent: 'Welite-test', javaScriptEnabled: false }) : null;
  try {
    if (native) {
      // The HTML5 seed uses a resume token. Bind a known test password before login.
      db.updateOne('users', { _id: adminUser.id }, { $set: {
        'services.password.bcrypt': '$2b$04$......................b8CYpLYfgS/XMWDCU3/.oCRJREnOf3y',
      } });
    }
    expect((await boardPage.goto('/admin/settings/features')).status()).toBe(404);
    await loginWithToken(page, adminUser.id, adminUser.token);
    await openBoard(page, boardId, slug);
    const menu = page.locator('.board-sidebar .js-open-board-menu');
    const webhookLink = page.locator('.pop-over .js-outgoing-webhooks');
    if (!(await menu.isVisible())) await page.locator('.js-toggle-page-sidebar').first().click();
    await menu.click();
    await expect(webhookLink).toBeVisible();
    const editorUrl = new URL(await webhookLink.getAttribute('href'), page.url());
    const editor = native ? await native.newPage() : page;
    if (native) {
      await editor.goto('/sign-in?lang=en');
      await editor.locator('input[name="username"]').fill(adminUser.username);
      await editor.locator('input[name="password"]').fill('test-password');
      await editor.getByRole('button', { name: 'Log In', exact: true }).click();
      const session = await editor.locator('input[name="sessionId"]').first().inputValue();
      expect(session).toMatch(/^[a-f0-9]{64}$/);
      editorUrl.searchParams.set('sessionId', session);
      const nativeBoard = new URL('/board', editorUrl);
      nativeBoard.searchParams.set('id', boardId);
      nativeBoard.searchParams.set('sessionId', session);
      await editor.goto(nativeBoard.href);
      await expect(editor.locator('form[action^="/board/webhooks?id="]')).toHaveCount(1);
    }
    expect((await editor.request.get(editorUrl.href)).status()).toBe(200);

    await page.goto('/admin/settings/features');
    const toggle = page.getByRole('checkbox', { name: 'Turn off all webhooks' });
    await expect(toggle).not.toBeChecked();
    await toggle.check();
    await expect.poll(() => db.findOne('settings', selector).webhooksDisabled).toBe(true);
    await page.reload();
    await expect(toggle).toBeChecked();
    expect((await editor.request.get(editorUrl.href)).status()).toBe(404);
    if (native) {
      await editor.reload();
      await expect(editor.locator('form[action^="/board/webhooks?id="]')).toHaveCount(0);
    }

    const rejected = await page.request.post(`/api/boards/${boardId}/integrations`, {
      headers: { Authorization: `Bearer ${adminUser.token}` },
      data: { url: 'https://hooks.example/new', type: 'outgoing-webhooks' },
    });
    expect(rejected.status()).toBe(403);
    expect(await rejected.json()).toMatchObject({ error: 'webhooks-disabled' });
    expect(db.findOne('integrations', { _id: hookId }).url).toBe('https://hooks.example/kept');

    await openBoard(page, boardId, slug);
    if (!(await menu.isVisible())) await page.locator('.js-toggle-page-sidebar').first().click();
    await menu.click();
    await expect(page.locator('.pop-over .js-open-board-notifications')).toBeVisible();
    await expect(page.locator('.pop-over .js-outgoing-webhooks')).toHaveCount(0);

    await page.goto('/admin/settings/features');
    await toggle.uncheck();
    await expect.poll(() => db.findOne('settings', selector).webhooksDisabled).toBe(false);
    await openBoard(page, boardId, slug);
    if (!(await menu.isVisible())) await page.locator('.js-toggle-page-sidebar').first().click();
    await menu.click();
    await expect(page.locator('.pop-over .js-outgoing-webhooks')).toBeVisible();
    expect((await editor.request.get(editorUrl.href)).status()).toBe(200);
  } finally {
    db.updateOne('settings', selector, settings.webhooksDisabled === undefined
      ? { $unset: { webhooksDisabled: '' } }
      : { $set: { webhooksDisabled: settings.webhooksDisabled } });
    db.deleteOne('integrations', { _id: hookId });
    if (native) await native.close();
  }
});
