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
  await expect(page.locator('.js-import-zip-file')).toBeVisible();
});
