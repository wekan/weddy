'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken } = require('../tests/playwright/helpers/auth');

test('Admin Appearance configures the authentication legal notice link', async ({ browser, adminUser, baseURL, loggedInPage: member }) => {
  const saved = db.findOne('settings', {});
  const context = await browser.newContext({ baseURL });
  const loginContext = await browser.newContext({ baseURL });
  try {
    const page = await loginContext.newPage();
    await loginWithToken(page, adminUser.id, adminUser.token);
    const noScripts = await browser.newContext({ baseURL, javaScriptEnabled: false, storageState: await page.context().storageState() });
    try {
      const admin = await noScripts.newPage();
      await admin.goto('/admin/settings/appearance');
      const form = admin.locator('.admin-legal-notice');
      const input = form.locator('[name="legalNotice"]');
      const signIn = await context.newPage();
      for (const [value, visible] of [
        ['https://example.com/legal', true],
        ['mailto:legal@example.com', false],
        ['', false],
      ]) {
        await input.fill(value);
        await form.locator('button[type="submit"]').click();
        await expect.poll(() => db.findOne('settings', { _id: saved._id }).legalNotice).toBe(value);
        for (const path of ['/sign-in', '/sign-up']) {
          await signIn.goto(path);
          const link = signIn.locator('#legalNoticeAtLink');
          if (visible) {
            await expect(link).toHaveAttribute('href', value);
            await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
          } else {
            await expect(link).toHaveCount(0);
          }
        }
        if (visible) {
          expect((await member.goto('/admin/settings/appearance')).status()).toBe(404);
          const denied = await member.request.post('/admin/settings/legal-notice', {
            form: { legalNotice: 'https://example.com/unauthorized' },
          });
          expect(denied.status()).toBe(404);
          expect(db.findOne('settings', { _id: saved._id }).legalNotice).toBe(value);
          for (const [path, formId, fields] of [
            ['/sign-up', '#at-signup-form', { username: '', email: '', password: '', password2: '', confirm: '' }],
            ['/sign-in', '#at-pwd-form', { username: 'no-such-legal-notice-test-user', password: 'invalid-password' }],
          ]) {
            await signIn.goto(path);
            const failed = await signIn.request.post(path, { form: fields });
            expect([400, 401, 403]).toContain(failed.status());
            await signIn.setContent(await failed.text());
            await expect(signIn.locator(formId)).toBeVisible();
            await expect(signIn.locator('#legalNoticeAtLink')).toHaveAttribute('href', value);
          }
        }
      }
    } finally { await noScripts.close(); }
  } finally {
    db.updateOne('settings', { _id: saved._id }, saved.legalNotice === undefined
      ? { $unset: { legalNotice: '' } }
      : { $set: { legalNotice: saved.legalNotice } });
    await loginContext.close();
    await context.close();
  }
});
