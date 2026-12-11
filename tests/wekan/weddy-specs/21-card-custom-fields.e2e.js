'use strict';
// WeKan's card custom fields on Weddy: a field created from the section's
// picker (createCustomFieldPopup), put on the card from it, and a text and a
// dropdown value saved through their cardCustomField-* editors.
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

test('a custom field is created from the card, put on it, and its text and dropdown values saved', async ({ boardPage: page, board }) => {
  const card = db.findCardIdByTitle({ boardId: board.boardId, title: 'Alpha Card' });
  const drop = db.uid('cf');
  db.insertOne('customFields', { _id: drop, boardIds: [board.boardId], name: 'E2E Size', type: 'dropdown', showOnCard: true,
    settings: { dropdownItems: [{ _id: 'small', name: 'Small' }, { _id: 'large', name: 'Large' }] } });
  db.updateOne('cards', { _id: card }, { $push: { customFields: { _id: drop, value: null } } });
  await page.goto(`/b/${board.boardId}/${board.slug}/${card}`);
  const details = page.locator('.board-wrapper > .js-card-details');

  // Create a text field from the picker, then put it on the card.
  await details.locator('.js-open-custom-fields-settings').click();
  await page.locator('.js-pop-over .js-open-create-custom-field').click();
  await page.locator('.js-pop-over .js-field-name').fill('E2E Notes');
  await page.locator('.js-pop-over .js-field-type').selectOption('text');
  await page.locator('.js-pop-over button[type="submit"]').click();
  await expect.poll(() => db.find('customFields', { boardIds: board.boardId, name: 'E2E Notes' }).length).toBe(1);
  // The board drawn again with the new field: the picker is built from the
  // page's template, so opening it before the redraw lands shows the old one.
  await expect.poll(() => page.evaluate(() => {
    const t = document.querySelector('template.js-pop-over-template[data-pop="card-custom-fields"]');
    return !!t && t.innerHTML.includes('E2E Notes');
  })).toBe(true);
  await details.locator('.js-open-custom-fields-settings').click();
  await page.locator('.js-pop-over li.item').filter({ hasText: 'E2E Notes' }).locator('.js-select-field').click();
  const notes = details.locator('.card-details-item-customfield').filter({ hasText: 'E2E Notes' });
  await expect(notes).toBeVisible();

  // Its text, through the editor its title opens.
  await notes.locator('.card-details-item-title.js-edit-card-custom-field-value').click();
  await notes.locator('.js-card-customfield-text textarea').fill('Measured twice');
  await notes.locator('.js-card-customfield-text button[type="submit"]').click();
  await expect(notes.locator('.viewer')).toHaveText('Measured twice');
  const notesId = db.findOne('customFields', { name: 'E2E Notes', boardIds: board.boardId })._id;
  expect(db.getCard(card).customFields.find(f => f._id === notesId).value).toBe('Measured twice');

  // The dropdown's choice.
  const size = details.locator('.card-details-item-customfield').filter({ hasText: 'E2E Size' });
  await size.locator('a.js-edit-card-custom-field-value').click();
  await size.locator('.js-card-customfield-dropdown select').selectOption('large');
  await size.locator('.js-card-customfield-dropdown button[type="submit"]').click();
  await expect(size).toContainText('Large');
  expect(db.getCard(card).customFields.find(f => f._id === drop).value).toBe('large');
});

test('a multi-select and a string template are saved through their editors', async ({ boardPage: page, board }) => {
  const card = db.findCardIdByTitle({ boardId: board.boardId, title: 'Alpha Card' });
  const multi = db.uid('cf'), tpl = db.uid('cf');
  db.insertMany('customFields', [
    { _id: multi, boardIds: [board.boardId], name: 'E2E Tags', type: 'dropdownMultiSelect', showOnCard: true,
      settings: { dropdownItems: [{ _id: 'red', name: 'Red' }, { _id: 'blue', name: 'Blue' }] } },
    { _id: tpl, boardIds: [board.boardId], name: 'E2E Codes', type: 'stringtemplate', showOnCard: true,
      settings: { stringtemplateFormat: '#%{value}', stringtemplateSeparator: ', ' } },
  ]);
  db.updateOne('cards', { _id: card }, { $push: { customFields: { $each: [{ _id: multi, value: null }, { _id: tpl, value: null }] } } });
  await page.goto(`/b/${board.boardId}/${board.slug}/${card}`);
  const details = page.locator('.board-wrapper > .js-card-details');

  const tags = details.locator('.card-details-item-customfield').filter({ hasText: 'E2E Tags' });
  await tags.locator('a.js-edit-card-custom-field-value').click();
  await tags.locator('input[value="red"]').check();
  await tags.locator('input[value="blue"]').check();
  await tags.locator('button[type="submit"]').click();
  await expect(tags).toContainText('Red, Blue');
  expect(db.getCard(card).customFields.find(f => f._id === multi).value).toEqual(['red', 'blue']);

  const codes = details.locator('.card-details-item-customfield').filter({ hasText: 'E2E Codes' });
  await codes.locator('a.js-edit-card-custom-field-value').click();
  await codes.locator('.js-card-customfield-stringtemplate-item.last').fill('A1');
  await codes.locator('.js-card-customfield-stringtemplate-item.last').press('Enter');
  await codes.locator('.js-card-customfield-stringtemplate-item.last').fill('B2');
  await codes.locator('button[type="submit"]').click();
  await expect(codes).toContainText('#A1, #B2');
  expect(db.getCard(card).customFields.find(f => f._id === tpl).value).toEqual(['A1', 'B2']);

  db.updateOne('cards', { _id: card, 'customFields._id': tpl }, { $set: { 'customFields.$.value': '[]' } });
  await page.reload();
  await codes.locator('a.js-edit-card-custom-field-value').click();
  await codes.locator('.js-card-customfield-stringtemplate-item.last').fill('C3');
  await codes.locator('button[type="submit"]').click();
  await expect(codes).toContainText('#C3');
  expect(db.getCard(card).customFields.find(f => f._id === tpl).value).toEqual(['C3']);
});

test('Custom field controls follow the card language direction', async ({ boardPage: page, board, user }) => {
  const card = db.findCardIdByTitle({ boardId: board.boardId, title: 'Alpha Card' });
  const field = db.uid('cf');
  db.insertOne('customFields', { _id: field, boardIds: [board.boardId], name: 'RTL field', type: 'text', showOnCard: true });
  db.updateOne('cards', { _id: card }, { $push: { customFields: { _id: field, value: 'Example' } } });
  for (const [language, direction, start, end] of [['ar', 'rtl', 'right', 'left'], ['en', 'ltr', 'left', 'right']]) {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': language } });
    await page.goto(`/b/${board.boardId}/${board.slug}/${card}`);
    await expect(page.locator('html')).toHaveCSS('direction', direction);
    const menu = page.locator('.js-open-custom-fields-settings');
    const copy = page.locator('.card-details-item-customfield').filter({ hasText: 'RTL field' }).locator('.js-copy-custom-field');
    await expect(menu).toHaveCSS(`margin-${start}`, /^[1-9]/);
    await expect(menu).toHaveCSS(`margin-${end}`, '0px');
    await page.locator('.card-details-item-customfield').filter({ hasText: 'RTL field' }).locator('h3.js-edit-card-custom-field-value').click();
    await expect(copy).toHaveCSS(`margin-${end}`, /^[1-9]/);
    await expect(copy).toHaveCSS(`margin-${start}`, '0px');
    await menu.click();
    await expect(page.locator('.js-pop-over .js-select-field').filter({ hasText: 'RTL field' })).toHaveCSS('text-align', 'start');
  }
});

test('Minicard completion and comment authors use spacing in the page direction', async ({ boardPage: page, board, user }) => {
  const { boardId, slug } = board;
  const card = db.findCardIdByTitle({ boardId, title: 'Alpha Card' });
  db.updateOne('boards', { _id: boardId }, { $set: { allowsDueCompleteOnMinicard: true } });
  db.insertOne('card_comments', { _id: db.uid('comment'), boardId, cardId: card,
    userId: user.id, text: 'Direction fixture', createdAt: new Date() });
  for (const [language, direction, start, end] of [['ar', 'rtl', 'right', 'left'], ['en', 'ltr', 'left', 'right']]) {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': language } });
    await page.goto(`/b/${boardId}/${slug}/${card}`);
    await expect(page.locator('html')).toHaveCSS('direction', direction);
    const complete = page.locator(`.js-minicard[data-card-id="${card}"] .minicard-complete-toggle`);
    const author = page.locator('.js-card-details .comment-member');
    for (const target of [complete, author]) {
      await expect(target).toHaveCSS(`margin-${end}`, /^[1-9]/);
      await expect(target).toHaveCSS(`margin-${start}`, '0px');
    }
  }
});

test('Import people checkmarks follow the page direction', async ({ boardPage: page, user }) => {
  for (const [language, direction, start, end] of [['ar', 'rtl', 'right', 'left'], ['en', 'ltr', 'left', 'right']]) {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': language } });
    await page.goto('/import/trello');
    await expect(page.locator('html')).toHaveCSS('direction', direction);
    const mode = page.locator('.js-import-members-mode[data-mode="me"]');
    await mode.click();
    const check = mode.locator('.materialCheckBox.is-checked');
    await expect(check).toHaveCSS(start, '-3px');
    await expect(check).toHaveCSS(`margin-${end}`, '6px');
    await expect(check).toHaveCSS(`margin-${start}`, '0px');
  }
});
