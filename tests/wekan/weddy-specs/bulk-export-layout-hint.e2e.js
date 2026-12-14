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
