'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');

for (const [mode, regex, prefix, suffix, requiredPrefix = '', empty = false, value = 'a'.repeat(601) + 'b'] of [
  ['anchored greedy', '^((?<part>a{600,601}b)?){1,}!$', '', ''],
  ['anchored lazy', '^((?<part>a{600,601}b)?){1,}?!$', '', ''],
  ['unanchored greedy', '((?<part>a{600,601}b)?){1,}!', 'prefix ', ' suffix'],
  ['unanchored without a delimiter', '((?<part>a{600,601}b)?){1,}', '', '! suffix'],
  ['two consuming required iterations', '((?<part>a{600,601}b)?){2,}', '', ' suffix', 'a'.repeat(600) + 'b'],
  ['empty required iteration', '((?<part>a{600,601}b)?){2,}', '', ' suffix', '', true],
  ['lazy alternatives of different widths', '((?<part>a{600}b|c{601}d)?){2,}?', '', ' suffix',
    'a'.repeat(600) + 'b', false, 'c'.repeat(601) + 'd'],
]) {
  test(`String Template renders ${mode} captures of an open-ended nullable repeat`, async ({ boardPage: page, board }) => {
    const { boardId } = board;
    const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
    const id = db.uid('nullable-template');
    const expected = prefix + 'Matched [' + (empty ? '/' : value + '/' + value) + ']' + suffix;
    const stringtemplateFormat = '$' + JSON.stringify({
      regex,
      replace: 'Matched [$1/$<part>]',
    });
    db.updateOne('boards', { _id: boardId }, { $set: { allowsCustomFieldsOnMinicard: true } });
    db.insertOne('customFields', {
      _id: id, boardIds: [boardId], name: 'Nullable template', type: 'stringtemplate',
      showOnCard: true, showLabelOnMiniCard: true, settings: { stringtemplateFormat },
    });
    db.updateOne('cards', { _id: card._id }, { $push: { customFields: { _id: id, value: [prefix + requiredPrefix + value + (regex.endsWith('!') || regex.endsWith('!$') ? '!' : '') + suffix] } } });
    try {
      await page.reload();
      const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
      await expect(mini).toContainText(expected);
      await mini.locator('.minicard-title').click();
      await expect(page.locator('.js-card-details .card-details-item-customfield')
        .filter({ hasText: 'Nullable template' })).toContainText(expected);
    } finally {
      db.deleteMany('customFields', { _id: id });
    }
  });
}

test('String Template renders the final named capture at the subject limit', async ({ boardPage: page, board }) => {
  const { boardId } = board;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const id = db.uid('wide-template');
  const value = 'a'.repeat(9999) + 'A';
  const stringtemplateFormat = '$' + JSON.stringify({
    regex: '^(?<last>a{1}){10000}$',
    flags: 'i',
    replace: 'Final capture [$<last>]',
  });
  db.updateOne('boards', { _id: boardId }, { $set: { allowsCustomFieldsOnMinicard: true } });
  db.insertOne('customFields', {
    _id: id, boardIds: [boardId], name: 'Wide template', type: 'stringtemplate',
    showOnCard: true, showLabelOnMiniCard: true, settings: { stringtemplateFormat },
  });
  db.updateOne('cards', { _id: card._id }, { $push: { customFields: { _id: id, value: [value] } } });
  try {
    await page.reload();
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await expect(mini).toContainText('Final capture [A]');
    await mini.locator('.minicard-title').click();
    await expect(page.locator('.js-card-details .card-details-item-customfield')
      .filter({ hasText: 'Wide template' })).toContainText('Final capture [A]');
  } finally {
    db.deleteMany('customFields', { _id: id });
  }
});
