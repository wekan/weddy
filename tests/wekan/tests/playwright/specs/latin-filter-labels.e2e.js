'use strict';
const { test, expect } = require('../fixtures');

test('Latin due-date filters distinguish missing dates from today', async ({ boardPage: page }) => {
  await page.evaluate(() => Meteor.callAsync('setLanguage', 'la'));
  await page.locator('.js-open-filter-view').click();
  const noDate = page.locator('.js-toggle-no-due-date-filter');
  const today = page.locator('.js-toggle-due-today-filter');
  await expect(noDate.locator('..')).toContainText('Sine die debito');
  await expect(today.locator('..')).toContainText('Debitum hodie');
  await expect(today.locator('..')).not.toContainText('Latine:');
  await today.check();
  await expect(today).toBeChecked();
  await expect(noDate).not.toBeChecked();
  await noDate.check();
  await expect(noDate).toBeChecked();
  await expect(today).not.toBeChecked();
});
