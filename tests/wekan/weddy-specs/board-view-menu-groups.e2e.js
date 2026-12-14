'use strict';

const { test, expect } = require('../tests/playwright/fixtures');

test('board view menus group available views and keep headings inert', async ({ boardPage: page }) => {
  await page.locator('.js-toggle-board-view').first().click();
  const menu = page.locator('.js-pop-over .pop-over-list');
  const headings = menu.locator('.board-view-group-heading');
  await expect(headings.first()).toHaveText('Board');
  const rows = await menu.locator('li').evaluateAll(items => items.map(item => ({
    heading: item.classList.contains('board-view-group-heading') ? item.textContent.trim() : '',
    classes: item.querySelector('a')?.className || '',
  })));
  const orders = ['Board', 'Calendar and time', 'Scrum', 'Kanban flow', 'Overview', 'Communication and code'];
  const actual = rows.filter(row => row.heading).map(row => row.heading);
  expect(actual.slice(0, 3)).toEqual(orders.slice(0, 3));
  expect(actual).toEqual(orders.filter(heading => actual.includes(heading)));
  let group;
  const groups = new Map();
  for (const row of rows) {
    if (row.heading) group = row.heading;
    else for (const name of row.classes.split(' ')) groups.set(name, group);
  }
  expect(groups.get('js-open-swimlanes-view')).toBe('Board');
  expect(groups.get('js-open-cal-view')).toBe('Calendar and time');
  expect(groups.get('js-open-sprints-view')).toBe('Scrum');
  const url = page.url();
  await headings.first().click();
  await expect(menu).toBeVisible();
  expect(page.url()).toBe(url);
});
