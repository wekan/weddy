'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

for (const [mode, quantifier, replacement, expectedCapture] of [
  ['greedy outer and inner', '{1,}', '$1/$<part>', value => value + '/' + value],
  ['lazy outer and inner', '{1,}?', '$1/$<part>', value => value + '/' + value],
]) {
  test(`String Template renders ${mode} captures of an open-ended nullable repeat`, async ({ boardPage: page, board }) => {
    const { boardId } = board;
    const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
    const id = db.uid('nullable-template');
    const value = 'a'.repeat(601) + 'b';
    const stringtemplateFormat = '$' + JSON.stringify({
      regex: '^((?<part>a{600,601}b)?)' + quantifier + '!$',
      replace: 'Matched [' + replacement + ']',
    });
    db.updateOne('boards', { _id: boardId }, { $set: { allowsCustomFieldsOnMinicard: true } });
    db.insertOne('customFields', {
      _id: id, boardIds: [boardId], name: 'Nullable template', type: 'stringtemplate',
      showOnCard: true, showLabelOnMiniCard: true, settings: { stringtemplateFormat },
    });
    db.updateOne('cards', { _id: card._id }, { $push: { customFields: { _id: id, value: [value + '!'] } } });
    try {
      await page.reload();
      const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
      await expect(mini).toContainText('Matched [' + expectedCapture(value) + ']');
      await mini.locator('.minicard-title').click();
      await expect(page.locator('.js-card-details .card-details-item-customfield')
        .filter({ hasText: 'Nullable template' })).toContainText('Matched [' + expectedCapture(value) + ']');
    } finally {
      db.deleteMany('customFields', { _id: id });
    }
  });
}
