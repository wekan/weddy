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

for (const [mode, regex, value, captured, replacement = '$<last>', matches = true, flags = 'i'] of [
  ['subject limit', '^(?<last>a{1}){10000}$', 'a'.repeat(9999) + 'A', 'A'],
  ['wide nullable range', '^(?:(?<last>a{600})?){1,10000}!$', 'a'.repeat(599) + 'A!', 'a'.repeat(599) + 'A'],
  ['wide greedy range with a suffix', '^(?<last>a{2}){1199,1200}A!$', 'a'.repeat(2397) + 'AA!', 'aA'],
  ['lazy nullable sequence range with a suffix', '^(?:(?<last>a{600})?b?){2,20}?!$',
    'a'.repeat(599) + 'Ab' + 'a'.repeat(599) + 'Ab!', 'a'.repeat(599) + 'A'],
  ['1,000-iteration lazy nullable sequence range', '^(?:(?<last>a{28})?b?){2,1000}?!$',
    'a'.repeat(27) + 'Ab' + 'a'.repeat(27) + 'Ab!', 'a'.repeat(27) + 'A'],
  ['open-ended lazy nullable sequence range', '^(?:(?<last>a{28})?b?){2,}?!$',
    'a'.repeat(27) + 'Ab' + 'a'.repeat(27) + 'Ab!', 'a'.repeat(27) + 'A'],
  ['open-ended lazy sequence with an empty required iteration', '^(?:(?<last>a{28})?b?){2,}?!$',
    'a'.repeat(27) + 'Ab!', ''],
  ['open-ended lazy sequence requiring an optional iteration', '^(?:(?<last>a{18})?b?){2,}?!$',
    ('a'.repeat(18) + 'b').repeat(2) + 'a'.repeat(17) + 'Ab!', 'a'.repeat(17) + 'A'],
  ['open-ended lazy sequence with nested named captures', '^(?:(?<last>(?<stem>a{3})b)?c?){2,}?!$',
    'aaaBaaab!', 'aaab/aaa', '$<last>/$<stem>'],
  ['open-ended lazy sequence without the required suffix', '^(?:(?<last>(?<stem>a{3})b)?c?){2,}?!$',
    'aaaBaaab?', '', '$<last>/$<stem>', false],
  ['wide lazy nullable sequence with long optional terms', '^(?:(?<last>a{600})?(?:b{600})?){2,1000}?!$',
    'a'.repeat(1199) + 'A!', 'a'.repeat(599) + 'A'],
  ['open-ended lazy nullable sequence with long optional terms', '^(?:(?<last>a{600})?(?:b{600})?){2,}?!$',
    'a'.repeat(1199) + 'A!', 'a'.repeat(599) + 'A'],
  ['open-ended lazy sequence with unequal optional term widths', '^(?:(?<last>a{600})?(?:b{601})?){2,}?!$',
    'b'.repeat(601) + 'a'.repeat(599) + 'A!', 'a'.repeat(599) + 'A'],
  ['open-ended lazy sequence with three unequal optional terms', '^(?:(?<last>a{600})?(?:b{601})?(?:c{602})?){2,}?!$',
    'c'.repeat(602) + 'b'.repeat(601) + 'a'.repeat(599) + 'A!', 'a'.repeat(599) + 'A'],
  ['open-ended lazy repeat with two nested optional capture branches',
    '^(?:(?<left>a{30}(?<inner>b{31})?)?(?<right>c{32})?){2,}?!$',
    'c'.repeat(32) + 'a'.repeat(30) + 'b'.repeat(31) + '!', 'a'.repeat(30) + 'b'.repeat(31) + '/' + 'b'.repeat(31) + '/',
    '$<left>/$<inner>/$<right>'],
  ['open-ended lazy repeat with an empty required iteration and nested optional captures',
    '^(?:(?<left>a{30}(?<inner>b{31})?)?(?<right>c{32})?){2,}?!$',
    'a'.repeat(30) + 'b'.repeat(31) + '!', '//',
    '$<left>/$<inner>/$<right>'],
  ['open-ended lazy repeat that skips a previously matched inner capture',
    '^(?:(?<left>a{30}(?<inner>b{31})?)?(?<right>c{32})?){2,}?!$',
    'a'.repeat(30) + 'b'.repeat(31) + 'a'.repeat(30) + '!', 'a'.repeat(30) + '//',
    '$<left>/$<inner>/$<right>'],
  ['global matches with different nested captures',
    '(?:(?<left>a{3}(?<inner>b)?)?(?<right>c{3})?){2,}?!', 'aaaB!ccc!', 'Final capture [//]Final capture [//]',
    '$<left>/$<inner>/$<right>', true, 'gi'],
  ['wide lazy nullable range with two consuming required iterations',
    '^(?:(?<last>a{600})?){2,1200}?!$', 'a'.repeat(1199) + 'A!', 'a'.repeat(599) + 'A'],
  ['wide lazy nullable range that needs a third iteration',
    '^(?:(?<last>a{600})?){2,1200}?!$', 'a'.repeat(1799) + 'A!', 'a'.repeat(599) + 'A'],
  ['wide lazy nullable range without its trailing delimiter',
    '^(?:(?<last>a{600})?){2,1200}?!$', 'a'.repeat(1799) + 'A?', '', '$<last>', false],
  ['nested optional groups with unequal widths',
    '^(?:(?:(?<last>a{600})?(?:b{601})?)?){2,}?!$', 'b'.repeat(601) + 'a'.repeat(599) + 'A!', 'a'.repeat(599) + 'A'],
  ['nested optional groups without their suffix',
    '^(?:(?:(?<last>a{600})?(?:b{601})?)?){2,}?!$', 'b'.repeat(601) + 'a'.repeat(600) + '?', '', '$<last>', false],
  ['optional captures across mixed line endings',
    '^(?:(?:(?<left>a{600})\\r?\\n)?(?:(?<right>b{601})\\r?\\n)?){2,}?!$',
    'a'.repeat(600) + '\r\n' + 'b'.repeat(601) + '\n!', '/',
    '$<left>/$<right>', true, ''],
  ['nested single-letter alternatives inside a lazy repeat',
    '^(?:(?<last>a{600}(?:d|e))?){2,}?!$', 'a'.repeat(600) + 'd' + 'a'.repeat(600) + 'e!', 'a'.repeat(600) + 'e'],
  ['nested variable-width repeat branches in a nullable group',
    '^(?:(?<inner>a{600,602}x|(?:b{700,702}|c{700,702}?){2,3}y{1,2})?){1,10000}!$',
    'a'.repeat(601) + 'x' + 'b'.repeat(700) + 'c'.repeat(701) + 'yy!',
    'b'.repeat(700) + 'c'.repeat(701) + 'yy', '$<inner>', true, ''],
  ['wide mixed optional sequence with lazy first term',
    '^(?:(?<left>a{3})??(?<right>b{4})?){1200,10000}?!$', 'aaabbbb!', 'aaa/bbbb', '$<left>/$<right>', true, ''],
  ['wide mixed optional sequence with lazy second term',
    '^(?:(?<left>a{3})?(?<right>b{4})??){1200,}?!$', 'aaabbbb!', '/bbbb', '$<left>/$<right>', true, ''],
  ['wide mixed optional sequence with two lazy terms',
    '^(?:(?<left>a{3})??(?<right>b{4})??){1200,10000}?!$', 'bbbbaaa!', 'aaa/', '$<left>/$<right>', true, ''],
  ['wide mixed optional sequence with two lazy terms with a missing suffix',
    '^(?:(?<left>a{3})??(?<right>b{4})??){1200,}?!$', 'bbbbaaa?', '', '$<left>/$<right>', false, ''],
  ['wide mixed optional sequence with lazy term with a greedy match',
    '^(?:(?<left>a{3})??(?<right>b{4})?){1200,}?!$', 'bbbb!', '/', '$<left>/$<right>', true, ''],
  ['wide assertion sequence with start assertion',
    '^(?:^(?<left>a{3})?(?<right>b{4})?){1200,10000}?!$', 'aaabbbb!', 'aaa/bbbb', '$<left>/$<right>', true, ''],
  ['wide assertion sequence with start assertion after consumption',
    '^(?:^(?<left>a{3})?(?<right>b{4})?){1200,}?!$', 'bbbbaaa!', '', '$<left>/$<right>', false, ''],
  ['wide assertion sequence with leading word boundary',
    '^(?:\\b(?<left>a{3})??(?<right>b{4})?){1200,10000}?!$', 'aaabbbb!', 'aaa/bbbb', '$<left>/$<right>', true, ''],
  ['wide assertion sequence with internal word boundary',
    '^(?:(?<left>a{3})?\\b(?<right>b{4})?){1200,}?!$', 'aaa!', '/', '$<left>/$<right>', true, ''],
  ['wide assertion sequence with nonboundary in optional term',
    '^(?:(?<left>a{3})?(?<right>\\Bb{4})??){1200,10000}?!$', 'aaabbbb!', '/bbbb', '$<left>/$<right>', true, ''],
  ['wide assertion sequence with assertion with missing delimiter',
    '^(?:(?<left>^a{3})?(?<right>b{4})?){1200,}?!$', 'aaabbbb?', '', '$<left>/$<right>', false, ''],
  ['wide nested optional sequence with ranges after unrelated text',
    '(?:(?:(?<left>[a-c]{3})?(?<right>[0-9]{4})?)??){1200,10000}?!$', 'z'.repeat(750) + 'abc1234!',
    'z'.repeat(750) + 'Final capture [abc/1234]', '$<left>/$<right>', true, 'g'],
  ['wide nested optional sequence with negated classes after unrelated text',
    '(?:(?:(?<left>[^z0-9!]{3})?(?<right>[0-9]{4})?)??){1200,10000}?!$', 'z'.repeat(750) + 'abc1234!',
    'z'.repeat(750) + 'Final capture [abc/1234]', '$<left>/$<right>', true, 'g'],
  ['wide nested optional sequence with case folding after unrelated text',
    '(?:(?:(?<left>a{3})?(?<right>[b-d]{4})?)??){1200,10000}?!$', 'z'.repeat(750) + 'AaABcDd!',
    'z'.repeat(750) + 'Final capture [AaA/BcDd]', '$<left>/$<right>', true, 'gi'],
  ['wide nested optional sequence with digits and spaces after unrelated text',
    '(?:(?:(?<left>\\d{3})?(?<right>\\s{4})?)??){1200,10000}?!$', 'z'.repeat(750) + '123    !',
    'z'.repeat(750) + 'Final capture [123/    ]', '$<left>/$<right>', true, 'g'],
  ['wide nested optional sequence across dense delimited runs',
    '(?:(?:(?<left>a{3})?(?<right>b{4})?)??){1200,10000}?!', 'aaabbbb!bbbb!aaa!'.repeat(60),
    'Final capture [aaa/bbbb]Final capture [/bbbb]Final capture [aaa/]'.repeat(60), '$<left>/$<right>', true, 'g'],
  ['wide nested optional sequence with longest run last',
    '(?:(?:(?<left>a{3})?(?<right>b{4})?)??){1200,}?!$', 'aaa!'.repeat(190) + 'aaabbbb!',
    'aaa!'.repeat(190) + 'Final capture [aaa/bbbb]', '$<left>/$<right>', true, 'g'],
  ['wide nested optional sequence with 1200 uninterrupted pairs',
    '^(?:(?<pair>(?<first>[a-z])[0-9])??){1200,10000}?!$', 'a1'.repeat(1199) + 'Z9!', 'Z9/Z', '$<pair>/$<first>'],
  ['wide nested optional sequence with uninterrupted triples',
    '^(?:(?<last>a{3})??){1200,}?!$', 'a'.repeat(2400) + 'Aaa!', 'Aaa'],
  ['wide nested optional sequence with uninterrupted pairs and wrong delimiter',
    '^(?:(?<pair>(?<first>[a-z])[0-9])??){1200,10000}?!$', 'a1'.repeat(800) + '?', '', '$<pair>/$<first>', false],
  ['wide nested optional sequence after a long unrelated prefix',
    '(?:(?:(?<left>a{3})?(?<right>b{4})?)??){1200,10000}?!$', 'z'.repeat(750) + 'aaabbbb!',
    'z'.repeat(750) + 'Final capture [aaa/bbbb]', '$<left>/$<right>', true, 'g'],
  ['wide nested optional sequence before a long unrelated suffix',
    '^(?:(?:(?<left>a{3})?(?<right>b{4})?)??){1200,}?!', 'aaabbbb!' + 'z'.repeat(750),
    'Final capture [aaa/bbbb]' + 'z'.repeat(750), '$<left>/$<right>', true, 'g'],
  ['wide nested optional sequence with nested pair',
    '^(?:(?:(?<left>a{3})?(?<right>b{4})?)?){1200,10000}?!$', 'aaabbbb!', '/', '$<left>/$<right>', true, ''],
  ['wide nested optional sequence with nested pair in reverse order',
    '^(?:(?:(?<left>a{3})?(?<right>b{4})?)?){1200,}?!$', 'bbbbaaa!', '/', '$<left>/$<right>', true, ''],
  ['wide nested optional sequence with lazy wrapper',
    '^(?:(?:(?<left>a{3})?(?<right>b{4})?)??){1200,10000}?!$', 'aaabbbb!', 'aaa/bbbb', '$<left>/$<right>', true, ''],
  ['wide nested optional sequence with nested left term',
    '^(?:(?:(?<left>a{3})?)?(?<right>b{4})??){1200,}?!$', 'aaabbbb!', '/bbbb', '$<left>/$<right>', true, ''],
  ['wide nested optional sequence with nested right term',
    '^(?:(?<left>a{3})??(?:(?<right>b{4})?)?){1200,10000}?!$', 'aaabbbb!', 'aaa/bbbb', '$<left>/$<right>', true, ''],
  ['wide nested optional sequence with nested capture',
    '^(?:(?<left>(?<right>a{3})?)??){1200,}?!$', 'aaa!', 'aaa/aaa', '$<left>/$<right>', true, ''],
  ['wide nested optional sequence with unmatched suffix',
    '^(?:(?:(?<left>a{3})?(?<right>b{4})?)?){1200,10000}?!$', 'aaa?', '', '$<left>/$<right>', false, ''],
  ['wide lazy alternative with 1200 uninterrupted branches',
    '^(?:(?<left>[a-c]{3}|(?:[0-9]{2}|[D-F]{2})x)??){1200,10000}?!$', 'abc12xDFx'.repeat(400) + '!', 'DFx', '$<left>', true, ''],
  ['wide lazy alternative with an extra consuming iteration',
    '^(?:(?<left>[a-c]{3}|(?:[0-9]{2}|[D-F]{2})x)??){1200,}?!$', 'abc12xDFx'.repeat(400) + 'abc!', 'abc', '$<left>', true, ''],
  ['wide lazy alternative with a missing delimiter after 1200 branches',
    '^(?:(?<left>[a-c]{3}|(?:[0-9]{2}|[D-F]{2})x)??){1200,10000}?!$', 'abc12xDFx'.repeat(400) + '?', '', '$<left>', false, ''],
  ['wide lazy alternative with multiple uninterrupted runs',
    '(?:(?<left>[a-c]{3}|(?:[0-9]{2}|[D-F]{2})x)??){1200,}?!', 'abc'.repeat(500) + '!12xDFx!!',
    'Final capture [abc]Final capture [DFx]Final capture []', '$<left>', true, 'g'],
  ['wide lazy alternative with a binding maximum',
    '^(?:(?<left>[a-c]{3}|(?:[0-9]{2}|[D-F]{2})x)??){2,3}?!$', 'abc12xDFxabc!', '', '$<left>', false, ''],
  ['wide lazy alternative with 1201 blocks against a 1200 maximum',
    '^(?:(?<left>[a-c]{3}|(?:[0-9]{2}|[D-F]{2})x)??){1100,1200}?!$', 'abc12xDFx'.repeat(400) + 'abc!', '', '$<left>', false, ''],
  ['wide lazy alternative with an unanchored 1200 maximum',
    '(?:(?<left>[a-c]{3}|(?:[0-9]{2}|[D-F]{2})x)??){1100,1200}?!$', 'abc12xDFx'.repeat(400) + 'abc!', 'abcFinal capture [abc]', '$<left>', true, 'g'],
  ['wide lazy alternative ending with a shorter block',
    '^(?:(?<left>a{2}|b{3}|c{4})??){1100,1200}?!$', 'aabbbcccc'.repeat(399) + 'ccccaa!', 'aa', '$<left>', true, ''],
  ['wide lazy alternative ending with a longer block',
    '^(?:(?<left>a{2}|b{3}|c{4})??){1100,1200}?!$', 'aabbbcccc'.repeat(400) + '!', 'cccc', '$<left>', true, ''],
  ['wide lazy alternative exceeding a variable-width limit',
    '^(?:(?<left>a{2}|b{3}|c{4})??){1100,1200}?!$', 'aabbbcccc'.repeat(400) + 'aa!', '', '$<left>', false, ''],
  ['wide lazy alternative with global variable-width runs',
    '(?:(?<left>a{2}|b{3}|c{4})??){1100,}?!', 'aabbbcccc'.repeat(400) + '!bbb!!',
    'Final capture [cccc]Final capture [bbb]Final capture []', '$<left>', true, 'g'],
  ['wide lazy alternative with shared prefix ending with a shorter block',
    '^(?:(?<left>[a-z]b|[a-m]c{2}|[a-f]d{3})??){1100,1200}?!$', 'abaccaddd'.repeat(399) + 'adddab!', 'ab', '$<left>', true, ''],
  ['wide lazy alternative with shared prefix ending with a longer block',
    '^(?:(?<left>[a-z]b|[a-m]c{2}|[a-f]d{3})??){1100,1200}?!$', 'abaccaddd'.repeat(400) + '!', 'addd', '$<left>', true, ''],
  ['wide lazy alternative with shared prefix exceeding a variable-width limit',
    '^(?:(?<left>[a-z]b|[a-m]c{2}|[a-f]d{3})??){1100,1200}?!$', 'abaccaddd'.repeat(400) + 'ab!', '', '$<left>', false, ''],
  ['wide lazy alternative with shared prefix and global variable-width runs',
    '(?:(?<left>[a-z]b|[a-m]c{2}|[a-f]d{3})??){1100,}?!', 'abaccaddd'.repeat(400) + '!acc!!',
    'Final capture [addd]Final capture [acc]Final capture []', '$<left>', true, 'g'],
  ['wide lazy alternative with independent branch captures',
    '^(?:(?:(?<left>a{2})|(?<right>b{3}))??){1100,1200}?!$', 'aabbb'.repeat(600) + '!', '/bbb', '$<left>/$<right>', true, ''],
  ['wide lazy alternative with numbered branch captures beyond the limit',
    '(?:(?:(?<left>a{2})|(?<right>b{3}))??){1100,1200}?!', 'aabbb'.repeat(600) + 'aa!', 'aaFinal capture [aa/]', '$1/$2', true, 'g'],
  ['wide lazy alternative with branch captures reset between matches',
    '(?:(?:(?<left>a{2})|(?<right>b{3}))??){1100,1200}?!', 'aabbb'.repeat(600) + '!aa!!', 'Final capture [/bbb]Final capture [aa/]Final capture [/]', '$<left>/$<right>', true, 'g'],
  ['wide lazy alternative with overlapping branch captures in an open repeat',
    '^(?:(?:(?<left>a{2})|(?<right>[a-b]{2}))??){1100,}?!$', 'bbaa'.repeat(600) + '!', 'aa/', '$<left>/$<right>', true, ''],
  ['wide lazy alternative with independent partial branch captures',
    '^(?:(?:x(?<left>a{2})y|z(?<right>b{3})q)??){1100,1200}?!$', 'xaayzbbbq'.repeat(600) + '!', '/bbb', '$<left>/$<right>', true, ''],
  ['wide lazy alternative with numbered partial branch captures beyond the limit',
    '(?:(?:x(?<left>a{2})y|z(?<right>b{3})q)??){1100,1200}?!', 'xaayzbbbq'.repeat(600) + 'xaay!', 'xaayFinal capture [aa/]', '$1/$2', true, 'g'],
  ['wide lazy alternative with partial branch captures reset between matches',
    '(?:(?:x(?<left>a{2})y|z(?<right>b{3})q)??){1100,1200}?!', 'xaayzbbbq'.repeat(600) + '!xaay!!', 'Final capture [/bbb]Final capture [aa/]Final capture [/]', '$<left>/$<right>', true, 'g'],
  ['wide lazy alternative with nested partial branch captures',
    '^(?:(?:ab|x(?<outer>y(?<inner>z{2}))q)??){1100,}?!$', 'ab'.repeat(1199) + 'xyzzq!', 'yzz/zz', '$<outer>/$<inner>', true, ''],
  ['wide lazy alternative with ranges',
    '^(?:(?<left>[a-c]{3}|(?:[0-9]{2}|[D-F]{2})x)??){1200,10000}?!$', 'abc12xDFx!', 'DFx', '$<left>', true, ''],
  ['wide lazy alternative with digits and spaces',
    '^(?:(?<left>\\d{3}|(?:\\s{2}|[D-F]{2})x)??){1200,10000}?!$', '123DFx  x!', '  x', '$<left>', true, ''],
  ['wide lazy alternative with negated classes',
    '^(?:(?<left>[^a-z!]{3}|(?:[a-c]{2}|[d-f]{2})x)??){1200,10000}?!$', '123abx!', 'abx', '$<left>', true, ''],
  ['wide lazy alternative with a rejected suffix',
    '^(?:(?<left>[a-c]{3}|(?:[0-9]{2}|[D-F]{2})x)??){1200,10000}?!$', 'abc12xDFx?', '', '$<left>', false, ''],
  ['wide lazy alternative with a long prefix',
    '(?:(?<left>[a-c]{3}|(?:[0-9]{2}|[D-F]{2})x)??){1200,10000}?!$', 'z'.repeat(750) + 'abc12xDFx!', 'z'.repeat(750) + 'Final capture [DFx]', '$<left>', true, 'g'],
  ['wide lazy alternative with first branch',
    '^(?:(?<left>a{3}|(?:b{2}|c{2})x)??){1200,10000}?!$', 'aaa!', 'aaa', '$<left>', true, ''],
  ['wide lazy alternative with nested branch',
    '^(?:(?<left>a{3}|(?:b{2}|c{2})x)??){1200,}?!$', 'bbx!', 'bbx', '$<left>', true, ''],
  ['wide lazy alternative with repeated nested branches',
    '^(?:(?<left>a{3}|(?:b{2}|c{2})x)??){1200,10000}?!$', 'aaaccxbbx!', 'bbx', '$<left>', true, ''],
  ['wide lazy alternative with empty input before delimiter',
    '^(?:(?<left>a{3}|(?:b{2}|c{2})x)??){1200,}?!$', '!', '', '$<left>', true, ''],
  ['wide lazy alternative with unmatched suffix',
    '^(?:(?<left>a{3}|(?:b{2}|c{2})x)??){1200,10000}?!$', 'ccc?', '', '$<left>', false, ''],
  ['1200 required iterations of a nullable sequence',
    '^(?:(?<left>a{3})?(?<right>b{4})?){1200,10000}?!$', 'bbbbaaa!', '/', '$<left>/$<right>', true, ''],
  ['1200 required iterations of an open nullable sequence',
    '^(?:(?<left>a{3})?(?<right>b{4})?){1200,}?!$', 'aaabbbb!', '/', '$<left>/$<right>', true, ''],
  ['1200 required nullable iterations clearing the nested capture',
    '^(?:(?<inner>(?:a{600}|b{700})(?<mark>x)?)?){1200,10000}?!$',
    'a'.repeat(600) + 'x!', '', '$<mark>', true, ''],
  ['wide lazy range with a suffix', '^(?<last>a{2}){1199,1200}?A!$', 'a'.repeat(2397) + 'AA!', 'aA'],
]) {
  test(`String Template ${matches ? "renders the final named capture for" : "preserves the input for"} ${mode}`, async ({ boardPage: page, board }) => {
    const { boardId } = board;
    const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
    const id = db.uid('wide-template');
    const stringtemplateFormat = '$' + JSON.stringify({
      regex,
      flags,
      replace: 'Final capture [' + replacement + ']',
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
      const rendered = !matches ? value : flags.includes('g') ? captured : 'Final capture [' + captured + ']';
      await expect(mini).toContainText(rendered);
      await mini.locator('.minicard-title').click();
      await expect(page.locator('.js-card-details .card-details-item-customfield')
        .filter({ hasText: 'Wide template' })).toContainText(rendered);
    } finally {
      db.deleteMany('customFields', { _id: id });
    }
  });
}
