'use strict';
const { test, expect } = require('../fixtures');
const db = require('../helpers/db');
const { openBoard } = require('../helpers/auth');

for (const language of ['en', 'ku', 'ckb', 'tt', 'so', 'ny', 'mi', 'sm', 'tk_TM', 'yi', 'bho', 'mai', 'or_IN', 'kok', 'pap', 'ary', 'st', 'tn', 'nso', 'zu', 'zu-ZA', 'xh', 'ss', 'nd', 'ts', 've', 'bi', 'tpi', 'fj', 'to', 'haw', 'om', 'rw', 'rn', 'lg', 'wa', 'wa-RR', 'ace', 'gv', 'se', 've-CC', 'rup', 'ak', 'bm', 'ee', 'wo', 'ff', 'ks', 'bua', 'cv', 'sah', 'bo', 'dz', 'ti', 'qu', 'ay', 'gn', 've-PP', 'vo', 'tlh', 'nah', 'wal', 'zgh', 'kl', 'chr', 'iu', 'tig']) {
  const locale = require(`../../../imports/i18n/data/${language}.i18n.json`);
  test(`String Template help preserves literal examples and is hidden for other field types (${language})`, async ({ loggedInPage: page, board }) => {
    await page.evaluate(language => Meteor.callAsync('setLanguage', language), language);
    await openBoard(page, board.boardId, board.slug);
    await page.locator('.js-minicard .minicard-title').first().click();
    // The opened card is still drawing: a popup opened in that moment closed
    // again before its button could be clicked (ve-CC, Firefox, 1 in 67).
    // Open it until its Create button is there.
    await expect(async () => {
      if (!await page.locator('.js-open-create-custom-field').isVisible()) await page.locator('.js-open-custom-fields-settings').click();
      await expect(page.locator('.js-open-create-custom-field')).toBeVisible({ timeout: 3000 });
    }).toPass({ timeout: 30000 });
    await page.locator('.js-open-create-custom-field').click();
    await page.locator('.js-field-type').selectOption('stringtemplate');
    const hint = page.locator('.js-field-settings-stringtemplate p.quiet');
    await expect(hint).toBeVisible();
    await expect(hint).toHaveText(locale['custom-field-stringtemplate-context-hint']);
    await page.locator('.js-field-type').selectOption('text');
    await expect(hint).toBeHidden();
  });
}

function seedField(board, format, values) {
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsCustomFieldsOnMinicard: true } });
  const card = db.find('cards', { boardId: board.boardId })[0];
  const id = db.uid('stringTemplate');
  db.insertOne('customFields', {
    _id: id, boardIds: [board.boardId], name: 'Context template', type: 'stringtemplate',
    settings: { stringtemplateFormat: format, stringtemplateSeparator: ' / ' },
    showOnCard: true, showLabelOnMiniCard: true, automaticallyOnCard: false,
    alwaysOnCard: false, showSumAtTopOfList: false, createdAt: new Date(), modifiedAt: new Date(),
  });
  db.updateOne('cards', { _id: card._id }, { $push: { customFields: { _id: id, value: values } } });
  return { card, id };
}

test('String Template context updates on minicards and open details after titles, location and format change', async ({ loggedInPage: page, board }) => {
  const { card, id } = seedField(board,
    'C=%{card.title}; B=%{board.title}; L=%{list.title}; S={%swimlane.title}; V=%{value}', ['x']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await expect(mini).toContainText(`C=${card.title};`);
    await mini.click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    const expected = (title, listId) => `C=${title}; B=${db.findOne('boards', { _id: board.boardId }).title}; L=${db.findOne('lists', { _id: listId }).title}; S=${db.findOne('swimlanes', { _id: card.swimlaneId }).title}; V=x`;
    await expect(detail).toContainText(expected(card.title, card.listId));
    db.updateOne('cards', { _id: card._id }, { $set: { title: 'Renamed & card', listId: board.listIds[1] } });
    db.updateOne('swimlanes', { _id: card.swimlaneId }, { $set: { title: 'Renamed lane' } });
    for (const view of [mini, detail]) await expect(view).toContainText(expected('Renamed & card', board.listIds[1]));
    db.updateOne('customFields', { _id: id }, { $set: { 'settings.stringtemplateFormat': 'NEW=%{card.title|urlencode}:%{value}' } });
    for (const view of [mini, detail]) await expect(view).toContainText('NEW=Renamed%20%26%20card:x');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

for (const [description, regex, flags, input, replacement, expected] of [
  ['wide fixed-width groups', '^(?<part>a{2}){1200}!$', 'i', 'a'.repeat(2398) + 'AA!', 'Matched [$<part>]', 'Matched [AA]'],
  ['wide grouped alternatives', '^pre(?<part>a{1200}|b{1300})end$', '', 'pre' + 'b'.repeat(1300) + 'end', 'Matched [$<part>]', 'Matched [' + 'b'.repeat(1300) + ']'],
  ['wide nullable groups', '^(?:(?<part>a{600})?){1,10000}!$', '', 'a'.repeat(600) + '!', 'Matched [$<part>]', 'Matched [' + 'a'.repeat(600) + ']'],
  ['Unicode property line alternatives', String.raw`^(\p{L}+)$|^(\d+)$`, 'gmu', '猫é\n123', '[$1/$2]', /\[猫é\/\]\s*\[\/123\]/],
  ['line-prefix alternatives', String.raw`^(\d+)|^(cat)`, 'gm', '12 tail\ncatapult', '[$1/$2]', /\[12\/\] tail\s*\[\/cat\]apult/],
  ['absolute line-end alternatives', String.raw`(\d+)\z|(cat)$`, 'gm', '123\ncat\n456', '[$1/$2]', /123\s*\[\/cat\]\s*\[456\/\]/],
  ['nullable line-end alternatives', String.raw`(?<digits>\d*)$|(cat)$`, 'gm', 'x123\ncat', '[$<digits>/$2]', /x\[123\/\]\[\/\]\s*\[\/cat\]\[\/\]/],
  ['cross-line suffix alternatives', String.raw`(start\n\d+)$|(cat)$`, 'g', 'prefix\nstart\n456', '[$1/$2]', /prefix\s*\[start\s*456\/\]/],
  ['CRLF line alternatives', String.raw`^(\d+)\r?$|^(cat)\r?$`, 'gm', '12\r\ncat\r\n34', '[$1/$2]', /\[12\/\]\s*\[\/cat\]\s*\[34\/\]/],
  ['unanchored variable-width alternatives', String.raw`(\d+)|(cat)`, 'gu', '猫12 cat 003', '[$1/$2]', '猫[12/] [/cat] [003/]'],
  ['unanchored before-match alternatives', String.raw`(\d+)|(cat)`, 'gu', '猫12 cat', "$`|$1|$2", '猫猫|12| 猫12 ||cat'],
  ['unanchored word-boundary alternatives', String.raw`(\d+)|\b(cat)`, 'gu', '猫12cat cat 003', '[$1/$2]', '猫[12/]cat [/cat] [003/]'],
  ['cross-line multiline alternatives', String.raw`^start\n(\d+)$|^(cat)$`, 'gm', 'start\n12\ncat\nstart\n345', '[$1/$2]', /\[12\/\]\s*\[\/cat\]\s*\[345\/\]/],
  ['nested variable-width alternatives', String.raw`(?<outer>(?<run>\d+|cat))`, 'g', '12 cat 003', '[$<run>/$1/$2/$<missing>]', '[12/12/12/] [cat/cat/cat/] [003/003/003/]'],
  ['anchored branch-local alternatives', String.raw`^(?:(\d+)|(cat))$`, 'gm', '12\ncat\nx12', '[$1/$2]', /\[12\/\]\s*\[\/cat\]\s*x12/],
  ['literal-wrapped branch alternatives', String.raw`pre((\d+)|(cat))end`, 'g', 'pre12end precatend prexend', '[$&/$1/$2/$3]', '[pre12end/12/12/] [precatend/cat//cat] prexend'],
  ['distinct enclosing capture spans', String.raw`(pre((\d+)|(cat))end)`, 'g', 'pre12end precatend', '[$1/$2/$3/$4]', '[pre12end/12/12/] [precatend/cat//cat]'],
  ['lazy line-end alternatives', String.raw`(\d{2,3}?)$|(ca+t)$`, 'gm', 'x123\nbobcat', '[$1/$2]', /x\[123\/\]\s*bob\[\/cat\]/],
  ['line-anchored bracket alternatives', String.raw`^([^\n!]+!)$|^([0-9\]]+)$`, 'gm', 'one!\n123\n]]]', '[$1/$2]', /\[one!\/\]\s*\[\/123\]\s*\[\/\]\]\]\]/],
  ['caseless Unicode alternatives', 'k(a)|ſ(b)', 'giu', 'Ka ſb ka Sb', '[$&/$1/$2]', '[Ka/a/] [ſb//b] [ka/a/] [Sb//b]'],
]) {
  test(`String Template regex preserves captures in ${description}`, async ({ loggedInPage: page, board }) => {
    const format = '$' + JSON.stringify({ regex, flags, replace: replacement });
    const { card, id } = seedField(board, format, [input]);
    try {
      await openBoard(page, board.boardId, board.slug);
      const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
      await expect(mini).toContainText(expected);
      await mini.locator('.minicard-title').click();
      const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
      await expect(detail).toContainText(expected);
    } finally { db.deleteMany('customFields', { _id: id }); }
  });
}

test('String Template URLs encode parameters, retain regex formatting and leave unknown fields visible', async ({ loggedInPage: page, board }) => {
  const { card, id } = seedField(board,
    '[Print](https://example.org/?v=%{value|urlencode}&c=%{card.title|urlencode}) REGEX=${"regex":"a{2}","replace":"X"} UNKNOWN=%{card.secret}', ['aa & ö']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await expect(mini).toContainText('REGEX=X & ö UNKNOWN=%{card.secret}');
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) {
      await expect(view.getByRole('link', { name: 'Print', exact: true })).toHaveAttribute('href',
        `https://example.org/?v=aa%20%26%20%C3%B6&c=${encodeURIComponent(card.title)}`);
      await expect(view).toContainText('REGEX=X & ö UNKNOWN=%{card.secret}');
    }
    db.updateOne('customFields', { _id: id }, { $set: { 'settings.stringtemplateFormat': '${"regex":"[","replace":"x"} %{card.title}' } });
    // Refresh explicitly after writing directly to the fixture database.
    await openBoard(page, board.boardId, board.slug);
    await mini.locator('.minicard-title').click();
    // The Markdown viewer applies typographic quotes to ordinary prose.
    for (const view of [mini, detail]) {
      await expect.poll(async () => (await view.innerText()).replace(/[“”]/g, '"'))
        .toContain('${"regex":"[","replace":"x"}');
    }
  } finally { db.deleteMany('customFields', { _id: id }); }
});


test('String Template regex substitutes global matches and optional capture groups', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '(a)(b)?', flags: 'gi', replace: '[$1/$2/$&/$$]' });
  const { card, id } = seedField(board, '$' + expression, ['A ab']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('[A//A/$] [a/b/ab/$]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex substitutes named captures and skips missing names', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '(?<word>a+)?(?<number>[0-9]+)', flags: 'gi', replace: '[$<word>:$<number>:$<missing>]' });
  const { card, id } = seedField(board, '$' + expression, ['猫aaa12 34']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[aaa:12:] [:34:]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex repeats a zero-width word boundary group', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`((\b)){2,4}(a[0-9]+)`, flags: 'g', replace: '[$1:$2:$3]' });
  const { card, id } = seedField(board, '$' + expression, ['a12 xa34 a56']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('[::a12] xa34 [::a56]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex replaces only complete matching lines', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '^cat$', flags: 'gim', replace: '[$&]' });
  const { card, id } = seedField(board, '$' + expression, ['scat\ncat\nCAT\ncatfish']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText(/scat\s*\[cat\]\s*\[CAT\]\s*catfish/);
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex replaces escaped Unicode code points', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '\\x{1F600}', flags: 'g', replace: 'Smile' });
  const { card, id } = seedField(board, '$' + expression, ['猫😀😀猫']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫SmileSmile猫');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex applies greedy and lazy bounded repetition', async ({ loggedInPage: page, board }) => {
  const pattern = String.raw`\d{2,4}`;
  const greedy = JSON.stringify({ regex: pattern, flags: 'g', replace: 'X' });
  const lazy = JSON.stringify({ regex: pattern + '?', flags: 'g', replace: 'X' });
  const { card, id } = seedField(board, `Greedy: $${greedy} / Lazy: $${lazy}`, ['猫12345a67']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('Greedy: 猫X5aX / Lazy: 猫XX5aX');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex applies greedy and lazy literal repetition', async ({ loggedInPage: page, board }) => {
  const pattern = String.raw`a{2,4}`;
  const greedy = JSON.stringify({ regex: pattern, flags: 'g', replace: 'X' });
  const lazy = JSON.stringify({ regex: pattern + '?', flags: 'g', replace: 'X' });
  const { card, id } = seedField(board, `Greedy: $${greedy} / Lazy: $${lazy}`, ['猫aaaaabaaa']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('Greedy: 猫XabX / Lazy: 猫XXabXa');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex leaves room for literal text after a bounded repeat', async ({ loggedInPage: page, board }) => {
  const pattern = String.raw`a{2,4}`;
  const greedy = JSON.stringify({ regex: pattern + 'a', flags: 'g', replace: 'X' });
  const lazy = JSON.stringify({ regex: pattern + '?a', flags: 'g', replace: 'X' });
  const { card, id } = seedField(board, `Greedy: $${greedy} / Lazy: $${lazy}`, ['猫aaaaa']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('Greedy: 猫X / Lazy: 猫Xaa');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex leaves room for literal text after an open-ended repeat', async ({ loggedInPage: page, board }) => {
  const pattern = String.raw`a{2,}`;
  const greedy = JSON.stringify({ regex: pattern + 'a', flags: 'g', replace: 'X' });
  const lazy = JSON.stringify({ regex: pattern + '?a', flags: 'g', replace: 'X' });
  const { card, id } = seedField(board, `Greedy: $${greedy} / Lazy: $${lazy}`, ['猫aaaaa']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('Greedy: 猫X / Lazy: 猫Xaa');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex substitutes the text before and after each match', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '[0-9]', flags: 'g', replace: "$`|$&|$'" });
  const { card, id } = seedField(board, '$' + expression, ['猫1a2']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫猫|1|a2a猫1a|2|');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex mixes shorthand and escaped bracket members', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`[\d\]\-]+`, flags: 'g', replace: 'X' });
  const { card, id } = seedField(board, '$' + expression, ['猫12-]abc3']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫XabcX');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex matches hexadecimal bracket range endpoints', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`[\x41-\x{43}]+`, flags: 'gi', replace: 'X' });
  const { card, id } = seedField(board, '$' + expression, ['猫ABC-abc!D']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫X-X!D');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex prefers the first matching literal alternative', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: 'cat|cats|dog', flags: 'gi', replace: '[$&]' });
  const { card, id } = seedField(board, '$' + expression, ['DOG cats cat']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('[DOG] [cat]s [cat]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex advances by character after an empty alternative', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '|a', flags: 'g', replace: 'X' });
  const { card, id } = seedField(board, '$' + expression, ['猫😀a']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('X猫X😀XaX');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex substitutes empty capture groups at character boundaries', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '()()', flags: 'g', replace: '[$1:$2]' });
  const { card, id } = seedField(board, '$' + expression, ['猫😀a']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('[:]猫[:]😀[:]a[:]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex substitutes captures from grouped literal alternatives', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '(cat|dog)', flags: 'gi', replace: '[$1]' });
  const { card, id } = seedField(board, '$' + expression, ['DOG cats cat']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('[DOG] [cat]s [cat]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex substitutes nested captures of the same text', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '((cat|dog))', flags: 'gi', replace: '[$1:$2]' });
  const { card, id } = seedField(board, '$' + expression, ['DOG cats cat']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('[DOG:DOG] [cat:cat]s [cat:cat]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex substitutes nested captures of different lengths', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '(pre(cat|dog)!)', flags: 'gi', replace: '[$1:$2]' });
  const { card, id } = seedField(board, '$' + expression, ['猫preCAT! predog! cat']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[preCAT!:CAT] [predog!:dog] cat');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex substitutes consecutive fixed-text captures', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '(cat)-(dog)', flags: 'gi', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫CAT-dog cat-DOG! cat']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[dog:CAT] [DOG:cat]! cat');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex substitutes consecutive captures with escaped punctuation', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(a\.)(b\$)`, flags: 'gi', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫A.b$ aXb$']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[b$:A.] aXb$');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex matches escaped punctuation surrounding a repeat', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`\(a+\)!`, flags: 'gi', replace: 'X' });
  const { card, id } = seedField(board, '$' + expression, ['猫(AAA)! (a)! ()!']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫X X ()!');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex matches sequences with multiple variable repeats', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`\(a{1,3}?a{2,3}b+\)`, flags: 'gi', replace: 'X' });
  const { card, id } = seedField(board, '$' + expression, ['猫(AAAAB) (aaaBB) (Aaa) (aaaaaaabb)']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫X X (Aaa) (aaaaaaabb)');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex combines character classes with literal repeats', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`a+-[0-9]{2}`, flags: 'gi', replace: 'X' });
  const { card, id } = seedField(board, '$' + expression, ['猫AAA-12 a-34 a-5 a-b']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫X X a-5 a-b');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex substitutes captures from mixed repeat sequences', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(a+)-([0-9]{2})`, flags: 'gi', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫AAA-12 a-34 a-5 a-b']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[12:AAA] [34:a] a-5 a-b');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex substitutes captures from quantified hexadecimal escapes', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(\x{1F600}{2})-([0-9]{2})`, flags: 'g', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫😀😀-12 😀-34 😀😀-5']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[12:😀😀] 😀-34 😀😀-5');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex captures zero-padded hexadecimal escapes', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(\x{00000001F600}{2})-([0-9]{2})`, flags: 'g', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫😀😀-12 😀-34 😀😀-5']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[12:😀😀] 😀-34 😀😀-5');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex substitutes the last iteration of a repeated capture', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`([a-z]){2,3}-([0-9]{2})`, flags: 'gi', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫ABC-12 de-34 a-56']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[12:C] [34:e] a-56');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex repeats a group containing several atoms', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(([a-z])([0-9])){2,3}!`, flags: 'gi', replace: '[$1:$2:$3]' });
  const { card, id } = seedField(board, '$' + expression, ['猫A1B2! c3!']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[B2:B:2] c3!');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex applies word boundaries to mixed repeat sequences', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`\b(a+)-([0-9]{2})\b`, flags: 'gi', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫AAA-12 xaa-34 a-56z']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[12:AAA] xaa-34 a-56z');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex repeats a variable-width group an exact number of times', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`([a-z]+[0-9]){2}`, flags: 'gi', replace: '[$1:$&]' });
  const { card, id } = seedField(board, '$' + expression, ['猫AAA1b2 a1']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[b2:AAA1b2] a1');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex retains optional captures across nested exact repeats', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(((a+)?[0-9]){2}){2}`, flags: 'gi', replace: '[$1:$2:$3]' });
  const { card, id } = seedField(board, '$' + expression, ['猫a1AAA234 5678 a12']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[34:4:AAA] [78:8:] a12');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex skips zero-count captures inside unbounded repeats', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '(a(x{0})(yz){0}([b-d]))+', flags: 'g', replace: '[$1:$2:$3:$4:$&]' });
  const { card, id } = seedField(board, '$' + expression, ['猫abac ad']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[ac:::c:abac] [ad:::d:ad]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex keeps nested exact-count captures inside unbounded repeats', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '((([ac])[bd]){2}[ce])+', flags: 'g', replace: '[$1 / $2 / $3 / $&]' });
  const { card, id } = seedField(board, '$' + expression, ['猫ababccdcde']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[cdcde / cd / c / ababccdcde]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex keeps exact-count captures inside unbounded repeats', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '((a{2})([b-c]{2}))+', flags: 'g', replace: '[$1:$2:$3:$&]' });
  const { card, id } = seedField(board, '$' + expression, ['猫aabbaacc aabb']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[aacc:aa:cc:aabbaacc] [aabb:aa:bb:aabb]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex keeps exact-one captures inside unbounded repeats', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '(a{1}([b-d]){1,1}?)+', flags: 'g', replace: '[$1:$2:$&]' });
  const { card, id } = seedField(board, '$' + expression, ['猫abac ad']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[ac:c:abac] [ad:d:ad]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex preserves nested named captures in finite nullable ranges', async ({ loggedInPage: page, board }) => {
  const greedy = JSON.stringify({ regex: '((?<letter>a?)){1,3}b', flags: 'g', replace: '[$1/$<letter>/$&]' });
  const lazy = JSON.stringify({ regex: '((?<letter>a?)){1,3}?b', flags: 'g', replace: '[$1/$<letter>/$&]' });
  const { card, id } = seedField(board, '$' + greedy + ' / $' + lazy, ['猫ab aab aaab b']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[//ab] [//aab] [a/a/aaab] [//b] / 猫[a/a/ab] [a/a/aab] [a/a/aaab] [//b]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex retains inner captures from optional fixed-width groups', async ({ loggedInPage: page, board }) => {
  const greedy = JSON.stringify({ regex: '((ab)?){1,3}X', flags: 'g', replace: '[$1/$2/$&]' });
  const lazy = JSON.stringify({ regex: '((ab)?){1,3}?X', flags: 'g', replace: '[$1/$2/$&]' });
  const { card, id } = seedField(board, '$' + greedy + ' / $' + lazy, ['猫abX ababX X']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[/ab/abX] [/ab/ababX] [//X] / 猫[ab/ab/abX] [ab/ab/ababX] [//X]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex applies finite ranges to nullable atom groups', async ({ loggedInPage: page, board }) => {
  const greedy = JSON.stringify({ regex: '(a?){1,3}b', flags: 'g', replace: '[$1:$&]' });
  const lazy = JSON.stringify({ regex: '(a?){1,3}?b', flags: 'g', replace: '[$1:$&]' });
  const { card, id } = seedField(board, '$' + greedy + ' / $' + lazy, ['猫ab aab aaab b']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[:ab] [:aab] [a:aaab] [:b] / 猫[a:ab] [a:aab] [a:aaab] [:b]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex applies unbounded repeats to consuming variable-width groups', async ({ loggedInPage: page, board }) => {
  const greedy = JSON.stringify({ regex: '(a+[0-9]){1,}', flags: 'i', replace: '[$1:$&]' });
  const lazy = JSON.stringify({ regex: '(a+[0-9]){1,}?', flags: 'i', replace: '[$1:$&]' });
  const prefix = 'A'.repeat(160) + '1';
  const { card, id } = seedField(board, '$' + greedy + ' / $' + lazy, ['猫' + prefix + 'aa2aaa3']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText(`猫[aaa3:${prefix}aa2aaa3] / 猫[${prefix}:${prefix}]aa2aaa3`);
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex applies greedy and lazy ranges to variable-width groups', async ({ loggedInPage: page, board }) => {
  const greedy = JSON.stringify({ regex: '(a+[0-9]){1,3}', flags: 'i', replace: '[$1:$&]' });
  const lazy = JSON.stringify({ regex: '(a+[0-9]){1,3}?', flags: 'i', replace: '[$1:$&]' });
  const { card, id } = seedField(board, '$' + greedy + ' / $' + lazy, ['猫A1aa2aaa3']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[aaa3:A1aa2aaa3] / 猫[A1:A1]aa2aaa3');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex preserves captures in long nested repeats', async ({ loggedInPage: page, board }) => {
  const greedy = JSON.stringify({ regex: '^(a+){1,1000}a$', replace: '[$1]' });
  const lazy = JSON.stringify({ regex: '^(a+)*?a$', replace: '[$1]' });
  const { card, id } = seedField(board, '$' + greedy + ' / $' + lazy, ['a'.repeat(300)]);
  const capture = '[' + 'a'.repeat(299) + ']';
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText(capture + ' / ' + capture);
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex retains captures across skipped greedy repeats', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '((a+){0,500}[0-9]{2}){2}', flags: 'g', replace: '[$1:$2]' });
  const { card, id } = seedField(board, '$' + expression, ['a1234 5678']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('[34:a] [78:]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex caps large finite repeats to the available text', async ({ loggedInPage: page, board }) => {
  const greedy = JSON.stringify({ regex: '(a+[0-9]){1,1000}', flags: 'i', replace: '[$1:$&]' });
  const lazy = JSON.stringify({ regex: '(a+[0-9]){1,1000}?', flags: 'i', replace: '[$1:$&]' });
  const { card, id } = seedField(board, '$' + greedy + ' / $' + lazy, ['猫A1aa2aaa3']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[aaa3:A1aa2aaa3] / 猫[A1:A1]aa2aaa3');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex retains suffix and iteration captures in long finite lazy ranges', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '^(a{2,3}?){120,140}?(a+)X$', replace: '[$1:$2]' });
  const { card, id } = seedField(board, '$' + expression, ['a'.repeat(250) + 'X']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('[aa:aaaaaaaaaa]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex retains the last capture after a long exact count inside a repeated group', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '^(a{250}([0-9]))+$', replace: 'Last digit: $2' });
  const { card, id } = seedField(board, '$' + expression, ['a'.repeat(250) + '1' + 'a'.repeat(250) + '2']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('Last digit: 2');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex retains numbered captures across nested exact groups', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '^((a{2}){125}([0-9]))+$', replace: 'Last captures: [$2/$3]' });
  const { card, id } = seedField(board, '$' + expression, ['a'.repeat(250) + '1' + 'a'.repeat(250) + '2']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('Last captures: [aa/2]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex preserves capture numbers after a zero-count group', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`((a+)(b?)){0}([0-9]{2})`, flags: 'gi', replace: '[$1:$2:$3:$4]' });
  const { card, id } = seedField(board, '$' + expression, ['猫AAA12 a1']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫AAA[:::12] a1');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex substitutes captures from an optional variable-width group', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`((a+))?([0-9]{2})`, flags: 'gi', replace: '[$1:$2:$3]' });
  const { card, id } = seedField(board, '$' + expression, ['猫AAA12 34 a1']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[AAA:AAA:12] [::34] a1');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex preserves capture numbers after repeating an empty group', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(())*([0-9]{2})`, flags: 'gi', replace: '[$1:$2:$3]' });
  const { card, id } = seedField(board, '$' + expression, ['猫AAA12 34 a1']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫AAA[::12] [::34] a1');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex matches line anchors inside mixed capture groups', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(^a+)([0-9]{2}$)`, flags: 'gim', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫aa12\naa12\na34z\na56']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText(/猫aa12\s*\[12:aa\]\s*a34z\s*\[56:a\]/);
  } finally { db.deleteMany('customFields', { _id: id }); }
});


test('String Template regex repeats assertion-only groups', async ({ loggedInPage: page, board }) => {
  const required = JSON.stringify({ regex: String.raw`((\b)){2,4}(a[0-9]+)`, flags: 'g', replace: '[$1:$2:$3]' });
  const optional = JSON.stringify({ regex: String.raw`((\b))*(a[0-9]+)`, flags: 'g', replace: '[$1:$2:$3]' });
  const { card, id } = seedField(board, '$' + required + ' / $' + optional, ['猫a12 xa34']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[::a12] xa34 / 猫[::a12] x[::a34]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});


test('String Template regex repeats groups containing zero-count atoms', async ({ loggedInPage: page, board }) => {
  const required = JSON.stringify({ regex: String.raw`((\bz{0})){2,4}(a[0-9]+)`, flags: 'g', replace: '[$1:$2:$3]' });
  const optional = JSON.stringify({ regex: String.raw`((\bz{0}))*(a[0-9]+)`, flags: 'g', replace: '[$1:$2:$3]' });
  const { card, id } = seedField(board, '$' + required + ' / $' + optional, ['猫a12 xa34']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[::a12] xa34 / 猫[::a12] x[::a34]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});


test('String Template regex captures quoted literals beside repeats', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(\Q(a|b)\E)([0-9]{2})`, flags: 'g', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫(a|b)12 (a|b)3 a12']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[12:(a|b)] (a|b)3 a12');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex binds group quantifiers across empty quotes', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(a)\Q\E+([0-9]{2})`, flags: 'g', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫aaa12 a3 b12']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[12:a] a3 b12');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex captures octal bracket ranges', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`([\060-\062]+)-([a-z]+)`, flags: 'g', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫012-abc 3-def']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[abc:012] 3-def');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex captures bracket ranges with nonzero octal endpoints', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`([\101-\103]+)-([a-z]+)`, flags: 'g', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫ABC-abc D-def']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[abc:ABC] D-def');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex captures POSIX bracket classes', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`([[:upper:]]+)-([[:digit:]]+)`, flags: 'g', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫ABC-12 abc-34']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[12:ABC] abc-34');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex captures leading literal closing brackets', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`([]a]+)-([0-9]+)`, flags: 'g', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫]a]-12 b-34']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[12:]a]] b-34');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex captures literal opening brackets beside POSIX classes', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`([[[:upper:]]+)-([0-9]+)`, flags: 'g', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫[A[-12 b-34']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[12:[A[] b-34');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex captures escaped ASCII punctuation in a repeat', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`([\!\@]+)-([0-9]+)`, flags: 'g', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫!@!-12 b-34']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[12:!@!] b-34');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex preserves Kelvin sign and long s in caseless captures', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(k+)-(s+)`, flags: 'gi', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫kKK-sſS k-z']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[sſS:kKK] k-z');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex preserves Unicode folds in caseless bracket ranges', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`([j-l]+)-([r-t]+)`, flags: 'gi', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫kKK-sſS k-z']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[sſS:kKK] k-z');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex captures Unicode categories in bracket classes', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`([\p{L}_]+)-([\p{Nd}]+)`, flags: 'g', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫_𐐀-١2 x-z']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('[١2:猫_𐐀] x-z');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex captures printable ASCII with a Unicode property', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(\p{ASCII}+)(\p{L}+)`, flags: 'g', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫ABC𐐀']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[𐐀:ABC]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex captures an unassigned Unicode code point', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(\p{Cn})(\p{L}+)`, flags: 'g', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫A\u0378𐐀']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫A[𐐀:\u0378]');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex substitutes consecutive captures with hexadecimal escapes', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(\x61\x{1F600})(\x{732b})`, flags: 'g', replace: '[$2:$1]' });
  const { card, id } = seedField(board, '$' + expression, ['a😀猫! a🙂猫']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('[猫:a😀]! a🙂猫');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex respects word boundaries on alternatives', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(cat\b|dog\b)`, flags: 'gi', replace: '[$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫DOG cats cat dog_😀']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[DOG] cats [cat] dog_😀');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex substitutes repeated digit captures', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(\d{2,3})`, flags: 'gi', replace: '[$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫123a45b6']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[123]a[45]b6');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex substitutes exact literal counts in alternatives', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`(a{3}|b{4})`, flags: 'gi', replace: '[$1]' });
  const { card, id } = seedField(board, '$' + expression, ['猫Aaa BBBBb aa']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[Aaa] [BBBB]b aa');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex matches optional literals inside fixed text', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: 'colou?r', flags: 'gi', replace: '[$&]' });
  const { card, id } = seedField(board, '$' + expression, ['猫COLOR colour colur']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫[COLOR] [colour] colur');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex anchors grouped alternatives to complete lines', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '^(cat|dog)$', flags: 'gim', replace: '[$1]' });
  const { card, id } = seedField(board, '$' + expression, ['DOG\ncats\ncat']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText(/\[DOG\]\s*cats\s*\[cat\]/);
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex distinguishes captures from the whole match with surrounding text', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: 'pre(cat|dog)!', flags: 'gi', replace: '[$1:$&]' });
  const { card, id } = seedField(board, '$' + expression, ['preCAT! predog! cat']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('[CAT:preCAT!] [dog:predog!] cat');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex respects anchors on individual alternatives', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: '^cat|dog$', flags: 'gm', replace: '[$&]' });
  const { card, id } = seedField(board, '$' + expression, ['a cat\ncat dog\ndog a']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText(/a cat\s*\[cat\] \[dog\]\s*dog a/);
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex matches supplementary Unicode bracket ranges', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`[\x{1F600}-\x{1F601}]+`, flags: 'g', replace: 'X' });
  const { card, id } = seedField(board, '$' + expression, ['猫😀😁🙂😀']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText('猫X🙂X');
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex anchors repeated classes to complete lines', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`^\d{2}$`, flags: 'gm', replace: 'X' });
  const { card, id } = seedField(board, '$' + expression, ['猫12\n123\n45\n67']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText(/猫12\s*123\s*X\s*X/);
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex anchors literal repeat sequences to complete lines', async ({ loggedInPage: page, board }) => {
  const expression = JSON.stringify({ regex: String.raw`^prea+!$`, flags: 'gm', replace: 'X' });
  const { card, id } = seedField(board, '$' + expression, ['猫preaa!\nprea!\npreaaa!x\npreaaa!']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText(/猫preaa!\s*X\s*preaaa!x\s*X/);
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('String Template regex keeps absolute anchors at the value boundaries', async ({ loggedInPage: page, board }) => {
  const start = JSON.stringify({ regex: String.raw`\A\d+`, flags: 'gm', replace: 'Start' });
  const end = JSON.stringify({ regex: String.raw`\d+?\z`, flags: 'gm', replace: 'End' });
  const { card, id } = seedField(board, `$${start} / $${end}`, ['12\n34']);
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    for (const view of [mini, detail]) await expect(view).toContainText(/Start\s*34\s*\/\s*12\s*End/);
  } finally { db.deleteMany('customFields', { _id: id }); }
});

test('linked String Templates use the source card context rather than the viewing board', async ({ loggedInPage: page, board, user, user2 }) => {
  const hidden = db.seedBoard({ ownerId: user2.id, title: 'Private template board', listCount: 1, cardTitlesPerList: [['Secret title']] });
  const hiddenCard = db.find('cards', { boardId: hidden.boardId })[0];
  const source = db.seedBoard({ ownerId: user.id, title: 'Source template board', listCount: 1, cardTitlesPerList: [['Source title']] });
  const { card, id } = seedField(source, '%{card.title} / %{board.title} / %{list.title} / %{swimlane.title}', ['x']);
  const linkedId = db.uid('linkedTemplate');
  const targetCard = db.find('cards', { boardId: board.boardId })[0];
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsCustomFieldsOnMinicard: true } });
  db.insertOne('cards', { ...card, _id: linkedId, linkedId: card._id, type: 'cardType-linkedCard',
    title: 'Stale copied title', boardId: board.boardId, listId: targetCard.listId, swimlaneId: targetCard.swimlaneId });
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${linkedId}"]`);
    const expected = `Source title / Source template board / ${db.findOne('lists', { _id: card.listId }).title} / ${db.findOne('swimlanes', { _id: card.swimlaneId }).title}`;
    await expect(mini).toContainText(expected);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    await expect(detail).toContainText(expected);
    db.updateOne('cards', { _id: card._id }, { $set: { title: 'Changed source title' } });
    for (const view of [mini, detail]) await expect(view).toContainText(expected.replace('Source title', 'Changed source title'));
    // A forged source placement must not publish private-board titles.
    db.updateOne('cards', { _id: card._id }, { $set: { listId: hiddenCard.listId, swimlaneId: hiddenCard.swimlaneId } });
    for (const view of [mini, detail]) await expect(view).toContainText('%{list.title} / %{swimlane.title}');
    expect(await page.evaluate(card => ({
      list: !!Meteor.connection._stores.lists?._getCollection?.().findOne(card.listId),
      swimlane: !!Meteor.connection._stores.swimlanes?._getCollection?.().findOne(card.swimlaneId),
    }), hiddenCard)).toEqual({ list: false, swimlane: false });
  } finally {
    db.deleteMany('customFields', { _id: id });
    db.cleanup({ boardIds: [source.boardId, hidden.boardId] });
  }
});

test('linked String Templates render readable source context in both card views', async ({ loggedInPage: page, board, user }) => {
  const source = db.seedBoard({ ownerId: user.id, title: 'Source template board', listCount: 1, cardTitlesPerList: [['Source title']] });
  const { card, id } = seedField(source, '%{card.title} / %{board.title} / %{list.title} / %{swimlane.title}', ['x']);
  const linkedId = db.uid('linkedTemplate');
  const targetCard = db.find('cards', { boardId: board.boardId })[0];
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsCustomFieldsOnMinicard: true } });
  db.insertOne('cards', { ...card, _id: linkedId, linkedId: card._id, type: 'cardType-linkedCard',
    title: 'Stale copied title', boardId: board.boardId, listId: targetCard.listId, swimlaneId: targetCard.swimlaneId });
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${linkedId}"]`);
    const expected = `Source title / Source template board / ${db.findOne('lists', { _id: card.listId }).title} / ${db.findOne('swimlanes', { _id: card.swimlaneId }).title}`;
    await expect(mini).toContainText(expected);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    await expect(detail).toContainText(expected);
  } finally {
    db.deleteMany('customFields', { _id: id });
    db.cleanup({ boardIds: [source.boardId] });
  }
});

test('linked String Templates refresh readable source titles across boards', async ({ loggedInPage: page, board, user }) => {
  const source = db.seedBoard({ ownerId: user.id, title: 'Source template board', listCount: 1, cardTitlesPerList: [['Source title']] });
  const { card, id } = seedField(source, '%{card.title} / %{board.title} / %{list.title} / %{swimlane.title}', ['x']);
  const linkedId = db.uid('linkedTemplate');
  const targetCard = db.find('cards', { boardId: board.boardId })[0];
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsCustomFieldsOnMinicard: true } });
  db.insertOne('cards', { ...card, _id: linkedId, linkedId: card._id, type: 'cardType-linkedCard',
    title: 'Stale copied title', boardId: board.boardId, listId: targetCard.listId, swimlaneId: targetCard.swimlaneId });
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${linkedId}"]`);
    const expected = `Source title / Source template board / ${db.findOne('lists', { _id: card.listId }).title} / ${db.findOne('swimlanes', { _id: card.swimlaneId }).title}`;
    await expect(mini).toContainText(expected);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    await expect(detail).toContainText(expected);
    db.updateOne('cards', { _id: card._id }, { $set: { title: 'Updated source title' } });
    for (const view of [mini, detail]) await expect(view).toContainText(expected.replace('Source title', 'Updated source title'));
  } finally {
    db.deleteMany('customFields', { _id: id });
    db.cleanup({ boardIds: [source.boardId] });
  }
});

test('linked String Templates keep unresolved source placement tokens after refresh', async ({ loggedInPage: page, board, user, user2 }) => {
  const source = db.seedBoard({ ownerId: user.id, title: 'Source template board', listCount: 1, cardTitlesPerList: [['Source title']] });
  const { card, id } = seedField(source, '%{card.title} / %{board.title} / %{list.title} / %{swimlane.title}', ['x']);
  const hidden = db.seedBoard({ ownerId: user2.id, title: 'Private placement board', listCount: 1, cardTitlesPerList: [['Hidden card']] });
  const hiddenCard = db.find('cards', { boardId: hidden.boardId })[0];
  const listTitle = 'Private linked template list';
  const laneTitle = 'Private linked template lane';
  db.updateOne('lists', { _id: hiddenCard.listId }, { $set: { title: listTitle } });
  db.updateOne('swimlanes', { _id: hiddenCard.swimlaneId }, { $set: { title: laneTitle } });
  const linkedId = db.uid('linkedTemplate');
  const targetCard = db.find('cards', { boardId: board.boardId })[0];
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsCustomFieldsOnMinicard: true } });
  db.insertOne('cards', { ...card, _id: linkedId, linkedId: card._id, type: 'cardType-linkedCard',
    title: 'Stale copied title', boardId: board.boardId, listId: targetCard.listId, swimlaneId: targetCard.swimlaneId });
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${linkedId}"]`);
    const expected = `Source title / Source template board / ${db.findOne('lists', { _id: card.listId }).title} / ${db.findOne('swimlanes', { _id: card.swimlaneId }).title}`;
    await expect(mini).toContainText(expected);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    await expect(detail).toContainText(expected);
    db.updateOne('cards', { _id: card._id }, { $set: { title: 'Updated source title' } });
    for (const view of [mini, detail]) await expect(view).toContainText(expected.replace('Source title', 'Updated source title'));
    const rendered = page.waitForResponse(response => response.request().resourceType() === 'xhr' &&
      response.url().includes('/' + linkedId) && response.ok());
    db.updateOne('cards', { _id: card._id }, { $set: { listId: hiddenCard.listId, swimlaneId: hiddenCard.swimlaneId } });
    for (const view of [mini, detail]) {
      await expect(view).toContainText('Updated source title / Source template board / %{list.title} / %{swimlane.title}');
    }
    const detailHtml = await (await rendered).text();
    const boardResponse = await page.request.get(`/b/${board.boardId}/${board.slug}`);
    expect(boardResponse.ok()).toBe(true);
    for (const html of [detailHtml, await boardResponse.text()]) {
      expect(html).toContain('%{list.title} / %{swimlane.title}');
      for (const privateValue of [listTitle, laneTitle, hiddenCard.listId, hiddenCard.swimlaneId]) {
        expect(html).not.toContain(privateValue);
      }
    }
  } finally {
    db.deleteMany('customFields', { _id: id });
    db.cleanup({ boardIds: [source.boardId, hidden.boardId] });
  }
});

test('linked String Templates clear source context when access is revoked', async ({ loggedInPage: page, board, user }) => {
  const source = db.seedBoard({ ownerId: user.id, title: 'Source template board', listCount: 1, cardTitlesPerList: [['Source title']] });
  const { card, id } = seedField(source, '%{card.title} / %{board.title} / %{list.title} / %{swimlane.title}', ['x']);
  const linkedId = db.uid('linkedTemplate');
  const targetCard = db.find('cards', { boardId: board.boardId })[0];
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsCustomFieldsOnMinicard: true } });
  db.insertOne('cards', { ...card, _id: linkedId, linkedId: card._id, type: 'cardType-linkedCard',
    title: 'Stale copied title', boardId: board.boardId, listId: targetCard.listId, swimlaneId: targetCard.swimlaneId });
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${linkedId}"]`);
    const expected = `Source title / Source template board / ${db.findOne('lists', { _id: card.listId }).title} / ${db.findOne('swimlanes', { _id: card.swimlaneId }).title}`;
    await expect(mini).toContainText(expected);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    await expect(detail).toContainText(expected);
    db.updateOne('boards', { _id: source.boardId }, { $set: { permission: 'private', members: [] } });
    await expect(mini).not.toContainText('Source template board');
    await expect(detail).toHaveCount(0);
  } finally {
    db.deleteMany('customFields', { _id: id });
    db.cleanup({ boardIds: [source.boardId] });
  }
});

test('linked String Templates refresh readable source formats and values across boards', async ({ loggedInPage: page, board, user }) => {
  const source = db.seedBoard({ ownerId: user.id, title: 'Source template board', listCount: 1, cardTitlesPerList: [['Source title']] });
  const { card, id } = seedField(source, '%{card.title} / %{board.title} / %{list.title} / %{swimlane.title}', ['x']);
  const linkedId = db.uid('linkedTemplate');
  const targetCard = db.find('cards', { boardId: board.boardId })[0];
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsCustomFieldsOnMinicard: true } });
  db.insertOne('cards', { ...card, _id: linkedId, linkedId: card._id, type: 'cardType-linkedCard',
    title: 'Stale copied title', boardId: board.boardId, listId: targetCard.listId, swimlaneId: targetCard.swimlaneId });
  try {
    await openBoard(page, board.boardId, board.slug);
    const mini = page.locator(`.js-minicard[data-card-id="${linkedId}"]`);
    const expected = `Source title / Source template board / ${db.findOne('lists', { _id: card.listId }).title} / ${db.findOne('swimlanes', { _id: card.swimlaneId }).title}`;
    await expect(mini).toContainText(expected);
    await mini.locator('.minicard-title').click();
    const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Context template' });
    await expect(detail).toContainText(expected);
    db.updateOne('customFields', { _id: id }, { $set: { 'settings.stringtemplateFormat': 'Source format: %{card.title} / %{value}' } });
    for (const view of [mini, detail]) await expect(view).toContainText('Source format: Source title / x');
    db.updateOne('cards', { _id: card._id }, { $set: { customFields: [{ _id: id, value: ['updated value'] }] } });
    for (const view of [mini, detail]) await expect(view).toContainText('Source format: Source title / updated value');
    db.updateOne('customFields', { _id: id }, { $set: { name: 'Updated template label' } });
    await expect(mini).toContainText('Updated template label');
    await expect(page.locator('.js-card-details .card-details-item-customfield')
      .filter({ hasText: 'Updated template label' })).toContainText('Source format: Source title / updated value');
  } finally {
    db.deleteMany('customFields', { _id: id });
    db.cleanup({ boardIds: [source.boardId] });
  }
});
