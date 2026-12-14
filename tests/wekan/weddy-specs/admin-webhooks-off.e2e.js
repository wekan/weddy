'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken, openBoard } = require('../tests/playwright/helpers/auth');
const { holdSharedSetting } = require('../tests/playwright/helpers/sharedSettingLock');

holdSharedSetting(test, 'webhooks-switch');

test('Features can pause webhook writes and restore the board menu', { tag: '@site-wide' }, async ({ page, boardPage, board, adminUser }) => {
  const { boardId, slug } = board;
  const settings = db.findOne('settings', {});
  const selector = { _id: settings._id };
  const hookId = db.uid('hook');
  db.addBoardMember({ boardId, userId: adminUser.id, isAdmin: true });
  db.updateOne('settings', selector, { $set: { webhooksDisabled: false } });
  db.insertOne('integrations', { _id: hookId, boardId, userId: adminUser.id, type: 'outgoing-webhooks',
    url: 'https://hooks.example/kept', enabled: false, activities: [] });
  try {
    expect((await boardPage.goto('/admin/settings/features')).status()).toBe(404);
    await loginWithToken(page, adminUser.id, adminUser.token);
    await openBoard(page, boardId, slug);
    const menu = page.locator('.board-sidebar .js-open-board-menu');
    const webhookLink = page.locator('.pop-over .js-outgoing-webhooks');
    if (!(await menu.isVisible())) await page.locator('.js-toggle-page-sidebar').first().click();
    await menu.click();
    await expect(webhookLink).toBeVisible();
    const editorUrl = await webhookLink.getAttribute('href');
    if (process.env.WEKAN_PLAYWRIGHT_TARGET !== 'welite-html5') {
      expect((await page.request.get(editorUrl)).status()).toBe(200);
    }

    await page.goto('/admin/settings/features');
    const toggle = page.getByRole('checkbox', { name: 'Turn off all webhooks' });
    await expect(toggle).not.toBeChecked();
    await toggle.check();
    await expect.poll(() => db.findOne('settings', selector).webhooksDisabled).toBe(true);
    await page.reload();
    await expect(toggle).toBeChecked();
    if (process.env.WEKAN_PLAYWRIGHT_TARGET !== 'welite-html5') {
      expect((await page.request.get(editorUrl)).status()).toBe(404);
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
  } finally {
    db.updateOne('settings', selector, settings.webhooksDisabled === undefined
      ? { $unset: { webhooksDisabled: '' } }
      : { $set: { webhooksDisabled: settings.webhooksDisabled } });
    db.deleteOne('integrations', { _id: hookId });
  }
});
