'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

for (const [language, direction] of [['en', 'ltr'], ['ar', 'rtl']]) {
  test('long list titles wrap between the toolbar controls in ' + direction, async ({ boardPage: page, board, user }) => {
    const [listId] = board.listIds;
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': language } });
    await page.reload();
    const header = page.locator('#js-list-' + listId + ' .list-header');
    const title = header.locator('.list-header-name');
    await expect(header).toHaveCSS('direction', direction);
    const short = await title.boundingBox();
    const text = 'LongListTitleWithoutSpaces'.repeat(4);
    db.updateOne('lists', { _id: listId }, { $set: { title: text } });
    await page.reload();
    await expect(title).toHaveText(text);

    const row = await header.evaluate(el => {
      const rect = selector => el.querySelector(selector).getBoundingClientRect();
      const bounds = el.getBoundingClientRect();
      const left = getComputedStyle(el).direction === 'ltr' ? '.js-collapse' : '.js-open-list-menu';
      const right = left === '.js-collapse' ? '.js-open-list-menu' : '.js-collapse';
      return { overflow: el.scrollWidth - el.clientWidth, left: rect(left).left, right: rect(right).right,
        menuTop: rect('.js-open-list-menu').top, caretTop: rect('.js-collapse').top,
        headerLeft: bounds.left, headerRight: bounds.right };
    });
    expect((await title.boundingBox()).height).toBeGreaterThan(short.height);
    expect(row.overflow).toBeLessThanOrEqual(1);
    expect(row.left).toBeGreaterThanOrEqual(row.headerLeft);
    expect(row.right).toBeLessThanOrEqual(row.headerRight);
    expect(row.menuTop).toBeCloseTo(row.caretTop, 0);
    await header.locator('.js-open-list-menu').click();
    await expect(page.locator('.js-pop-over')).toBeVisible();
    await page.keyboard.press('Escape');
    await title.click();
    const editor = header.locator('textarea.list-name-input');
    await expect(editor).toHaveValue(text);
    const editorBounds = await editor.boundingBox();
    const renameBounds = await header.locator('.list-rename').boundingBox();
    expect(editorBounds.x).toBeGreaterThanOrEqual(renameBounds.x - 1);
    expect(editorBounds.x + editorBounds.width).toBeLessThanOrEqual(renameBounds.x + renameBounds.width + 1);
    await editor.fill('Updated list title');
    await header.locator('.list-rename button[type="submit"]').click();
    await expect(title).toHaveText('Updated list title');

  });
}
