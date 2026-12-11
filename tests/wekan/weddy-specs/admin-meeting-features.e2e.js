'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken } = require('../tests/playwright/helpers/auth');

test('site admins can switch Scrum meeting helpers off and on', { tag: '@site-wide' }, async ({ page, adminUser, user }) => {
  const saved = db.findOne('settings', {});
  const read = () => db.findOne('settings', { _id: saved._id }).featureStates;
  await loginWithToken(page, user.id, user.token);
  expect((await page.goto('/admin/settings/features')).status()).toBe(404);
  await loginWithToken(page, adminUser.id, adminUser.token);
  try {
    await page.goto('/admin/settings/features');
    const form = page.locator('.js-admin-meeting-features');
    for (const enabled of [false, true]) {
      await form.locator('[name=standup]').setChecked(enabled);
      await form.locator('[name=retrospective]').setChecked(enabled);
      await Promise.all([
        page.waitForEvent('load'),
        form.locator('button[type=submit]').click(),
      ]);
      await expect(form.locator('[name=standup]')).toBeChecked({ checked: enabled });
      await expect(form.locator('[name=retrospective]')).toBeChecked({ checked: enabled });
      expect(read()).toEqual({
        ...saved.featureStates, 'standup-timer': enabled, 'retrospective-board': enabled,
      });
    }
  } finally {
    db.updateOne('settings', { _id: saved._id }, saved.featureStates
      ? { $set: { featureStates: saved.featureStates } } : { $unset: { featureStates: 1 } });
  }
});
