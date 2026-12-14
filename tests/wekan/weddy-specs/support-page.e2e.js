'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('Support content follows public and signed-in visibility', async ({ request, boardPage }) => {
  const before = db.findOne('settings', {}) || {};
  const text = `Support-${db.uid('text')}`;
  const set = fields => db.updateOne('settings', {}, { $set: fields });
  try {
    set({ supportPageEnabled: true, supportPagePublic: true, supportPageText: text });
    const pub = await request.get('/support', { maxRedirects: 0 });
    expect(pub.status()).toBe(200);
    expect(await pub.text()).toContain(text);

    set({ supportPagePublic: false });
    const guest = await request.get('/support', { maxRedirects: 0 });
    expect(guest.status()).toBe(200);
    expect(await guest.text()).not.toContain(text);
    expect(guest.headers()['cache-control']).toContain('no-store');
    await boardPage.goto('/');
    await boardPage.locator('.js-open-header-member-menu').first().click();
    await boardPage.locator('.pop-over a[href="/support"]').click();
    await expect(boardPage.locator('.support-page-content')).toContainText(text);

    set({ supportPageEnabled: false });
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
    });
  }
});
