'use strict';
const { test, expect } = require('../fixtures');
const db = require('../helpers/db');
const { openBoard } = require('../helpers/auth');

const cases = [
  {
    name: 'String Template preserves the final capture of a wide fixed repeat',
    regex: '^(?<last>a{2}){1200}!$',
    flags: 'i',
    value: 'a'.repeat(2398) + 'AA!',
    capture: 'last',
    expected: 'Matched [AA]',
  },
  {
    name: 'String Template retains an inner capture in a wide nullable range',
    regex: '^(?:(?<inner>a{600})?){1,10000}!$',
    flags: '',
    value: 'a'.repeat(600) + '!',
    capture: 'inner',
    expected: 'Matched [' + 'a'.repeat(600) + ']',
  },
  {
    name: 'String Template retains the last capture across nullable alternatives of different widths',
    regex: '^(?:(?<inner>a{600}|b{700})?){1,10000}!$',
    flags: 'i',
    value: 'a'.repeat(600) + 'b'.repeat(699) + 'B!',
    capture: 'inner',
    expected: 'Matched [' + 'b'.repeat(699) + 'B]',
  },
  {
    name: 'String Template retains the last capture across unbounded nullable alternatives',
    regex: '^(?:(?<inner>a{600}|b{700})?){1,}!$',
    flags: 'i',
    value: 'a'.repeat(600) + 'b'.repeat(699) + 'B!',
    capture: 'inner',
    expected: 'Matched [' + 'b'.repeat(699) + 'B]',
  },
  {
    name: 'String Template clears a nested capture when the final nullable iteration omits it',
    regex: '^(?:(?<inner>(?:a{600}|b{700})(?<mark>x)?)?){1,10000}!$',
    flags: '',
    value: 'a'.repeat(600) + 'x' + 'b'.repeat(700) + '!',
    capture: 'mark',
    expected: 'Matched []',
  },
  {
    name: 'String Template clears a nested capture when the final open-ended nullable iteration omits it',
    regex: '^(?:(?<inner>(?:a{600}|b{700})(?<mark>x)?)?){1,}!$',
    flags: '',
    value: 'a'.repeat(600) + 'x' + 'b'.repeat(700) + '!',
    capture: 'mark',
    expected: 'Matched []',
  },
  {
    name: 'String Template matches variable-width branches inside nullable repeats',
    regex: '^(?:(?<inner>a{600,602}|b{700,702}?)?){1,10000}!$',
    flags: '',
    value: 'a'.repeat(601) + 'b'.repeat(701) + '!',
    capture: 'inner',
    expected: 'Matched [' + 'b'.repeat(701) + ']',
  },
  {
    name: 'String Template matches sequences in variable-width nullable alternatives',
    regex: '^(?:(?<inner>a{600,602}x|b{700,702}?y{1,2})?){1,10000}!$',
    flags: '',
    value: 'a'.repeat(601) + 'x' + 'b'.repeat(701) + 'yy!',
    capture: 'inner',
    expected: 'Matched [' + 'b'.repeat(701) + 'yy]',
  },
  {
    name: 'String Template matches nested variable-width nullable alternatives',
    regex: '^(?:(?<inner>a{600,602}x|(?:b{700,702}|c{700,702}?)y{1,2})?){1,10000}!$',
    flags: '',
    value: 'a'.repeat(601) + 'x' + 'c'.repeat(701) + 'yy!',
    capture: 'inner',
    expected: 'Matched [' + 'c'.repeat(701) + 'yy]',
  },
  {
    name: 'String Template matches quantified nested alternatives inside nullable repeats',
    regex: '^(?:(?<inner>a{600,602}x|(?:b{700,702}|c{700,702}?){2,3}y{1,2})?){1,10000}!$',
    flags: '',
    value: 'a'.repeat(601) + 'x' + 'b'.repeat(700) + 'c'.repeat(701) + 'yy!',
    capture: 'inner',
    expected: 'Matched [' + 'b'.repeat(700) + 'c'.repeat(701) + 'yy]',
  },
  {
    name: 'String Template matches open-ended nested alternatives inside nullable repeats',
    regex: '^(?:(?<inner>a{600,602}x|(?:b{700,702}|c{700,702}?)*y{600,602})?){1,10000}!$',
    flags: '',
    value: 'a'.repeat(601) + 'x' + 'c'.repeat(701) + 'y'.repeat(601) + '!',
    capture: 'inner',
    expected: 'Matched [' + 'c'.repeat(701) + 'y'.repeat(601) + ']',
  },
  {
    name: 'String Template matches open-ended nested alternatives before a short suffix',
    regex: '^(?:(?<inner>a{600,602}x|(?:b{700,702}|c{700,702}?)*y{1,2})?){1,10000}!$',
    flags: '',
    value: 'a'.repeat(601) + 'x' + 'c'.repeat(701) + 'yy!',
    capture: 'inner',
    expected: 'Matched [' + 'c'.repeat(701) + 'yy]',
  },
  {
    name: 'String Template matches fixed nested repeats with an empty branch',
    regex: '^(?:(?<inner>a{600,602}x|(?:b{700,702}|c{0,702}?){2}y{600,602})?){1,10000}!$',
    flags: '',
    value: 'a'.repeat(601) + 'x' + 'y'.repeat(601) + '!',
    capture: 'inner',
    expected: 'Matched [' + 'y'.repeat(601) + ']',
  },
  {
    name: 'String Template matches ranged nested repeats with an empty branch',
    regex: '^(?:(?<inner>ab|(?:c??|d){1,2}yy)?){1,10000}!$',
    flags: '',
    value: 'abddyy!',
    capture: 'inner',
    expected: 'Matched [ddyy]',
  },
  {
    name: 'String Template matches open-ended nested repeats with an empty branch',
    regex: '^(?:(?<inner>ab|(?:c??|d){1,}yy)?){1,10000}!$',
    flags: '',
    value: 'abdddyy!',
    capture: 'inner',
    expected: 'Matched [dddyy]',
  },
  {
    name: 'String Template clears captures in a required empty iteration',
    regex: '^(?:(?<inner>(?:a{600}|b{700})(?<mark>x)?)?){2,10000}!$',
    flags: '',
    value: 'a'.repeat(600) + 'x!',
    capture: 'mark',
    expected: 'Matched []',
  },
  {
    name: 'String Template handles long required counts in lazy nullable ranges',
    regex: '^(?:(?<inner>(?:a{600}|b{700})(?<mark>x)?)?){1200,10000}?!$',
    flags: '',
    value: 'a'.repeat(600) + 'x!',
    replacement: 'Matched [$<inner>/$<mark>]',
    expected: 'Matched [/]',
  },
  {
    name: 'String Template retains branch captures with a shared newline suffix',
    regex: '^(?:(?<left>a{2,4})|(?<right>b{3,5}))\\nend$',
    flags: 'gm',
    value: 'aaa\nend\nbbbbb\nend',
    replacement: 'Matched [$<left>/$<right>]',
    expected: /Matched \[aaa\/\]\s*Matched \[\/bbbbb\]/,
  },
  {
    name: 'String Template retains branch captures with a shared newline prefix',
    regex: '^start\\n(?:(?<left>a{2,4})|(?<right>b{3,5}))$',
    flags: 'gm',
    value: 'start\naaa\nstart\nbbbbb',
    replacement: 'Matched [$<left>/$<right>]',
    expected: /Matched \[aaa\/\]\s*Matched \[\/bbbbb\]/,
  },
  {
    name: 'String Template retains branch captures between shared CRLF delimiters',
    regex: '^start\\r\\n(?:(?<left>a{2,4})|(?<right>b{3,5}))\\r\\nend$',
    flags: 'gm',
    value: 'start\r\naaa\r\nend\nstart\r\nbbbbb\r\nend',
    replacement: 'Matched [$<left>/$<right>]',
    expected: /Matched \[aaa\/\]\s*Matched \[\/bbbbb\]/,
  },
  {
    name: 'String Template retains enclosing and branch captures between CRLF delimiters',
    regex: '^start\\r\\n(?<outer>(?<left>a{2,4})|(?<right>b{3,5}))\\r\\nend$',
    flags: 'gm',
    value: 'start\r\naaa\r\nend\nstart\r\nbbbbb\r\nend',
    replacement: 'Matched [$<outer>/$<left>/$<right>]',
    expected: /Matched \[aaa\/aaa\/\]\s*Matched \[bbbbb\/\/bbbbb\]/,
  },
  {
    name: 'String Template retains named captures with variable-width newline delimiters',
    regex: '^start\\R(?<outer>(?<left>a{2,4})|(?<right>b{3,5}))\\Rend$',
    flags: 'gm',
    value: 'start\r\naaa\nend\nstart\nbbbbb\r\nend',
    replacement: 'Matched [$<outer>/$<left>/$<right>]',
    expected: /Matched \[aaa\/aaa\/\]\s*Matched \[bbbbb\/\/bbbbb\]/,
  },
  {
    name: 'String Template retains a wide capture between variable-width newlines',
    regex: '^start\\R(a{1200})\\Rend$',
    flags: '',
    value: 'start\r\n' + 'a'.repeat(1200) + '\nend',
    replacement: 'Matched [$1]',
    expected: 'Matched [' + 'a'.repeat(1200) + ']',
  },
  {
    name: 'String Template matches variable-width newlines after character classes',
    regex: '^(?<alpha>[[:alpha:]x])\\R$|^(?<bracket>[]x])\\R$',
    flags: 'gm',
    value: 'A\n\n]\r\n',
    replacement: 'Matched [$<alpha>/$<bracket>]',
    expected: /Matched \[A\/\]\s*Matched \[\/\]\]/,
  },
  {
    name: 'String Template newline directives restrict matches to CR and LF',
    regex: '(*BSR_ANYCRLF)a\\Rb',
    flags: 'g',
    value: 'a\r\nb / a\u2028b',
    replacement: 'Matched',
    expected: /Matched\s*\/\s*a\s*b/,
  },
  {
    name: 'String Template newline directives allow a later Unicode override',
    regex: '(*BSR_ANYCRLF)(*BSR_UNICODE)a\\Rb',
    flags: 'g',
    value: 'a\r\nb / a\u2028b',
    replacement: 'Matched',
    expected: 'Matched / Matched',
  },
  {
    name: 'String Template explicit UTF mode captures Unicode across a newline',
    regex: '(*UTF)(*BSR_ANYCRLF)^(?<word>猫)\\R(?<emoji>.)$',
    flags: '',
    value: '猫\r\n😀',
    replacement: 'Matched [$<word>/$<emoji>]',
    expected: 'Matched [猫/😀]',
  },
  {
    name: 'String Template explicit LF mode uses LF multiline boundaries',
    regex: '(*LF)(*UTF)^.+$',
    flags: 'gm',
    value: 'a\r\nb',
    replacement: 'Matched',
    expected: /Matched\s*Matched/,
  },
  {
    name: 'String Template keeps captures with branch-specific newline delimiters',
    regex: '^(?:(?<left>a{2,4}\\Rleft)|(?<right>b{3,5}\\nright))$',
    flags: 'gm',
    value: 'aaa\r\nleft\nbbbbb\nright',
    replacement: 'Matched [$<left>/$<right>]',
    expected: /Matched \[aaa\s*left\/\]\s*Matched \[\/bbbbb\s*right\]/,
  },
  {
    name: 'String Template keeps captures inside nested newline alternatives',
    regex: '^(?<outer>(?<left>(?:a{2,4}\\Rleft|c{2,4}\\Rcenter))|(?<right>(?:b{3,5}\\Rright|d{3,5}\\Rdown)))$',
    flags: 'gm',
    value: 'aaa\r\nleft\nccc\ncenter\nbbbbb\nright\ndddd\r\ndown',
    replacement: 'Matched [$<outer>/$<left>/$<right>]',
    expected: /Matched \[aaa\s*left\/aaa\s*left\/\]\s*Matched \[ccc\s*center\/ccc\s*center\/\]\s*Matched \[bbbbb\s*right\/\/bbbbb\s*right\]\s*Matched \[dddd\s*down\/\/dddd\s*down\]/,
  },
  {
    name: 'String Template clears inactive captures in deeper newline alternatives',
    regex: '^(?<outer>(?<left>a{2,4}\\Rleft|(?<inner>c{2,4}\\Rcenter|d{2,4}\\Rdown))|(?<right>b{3,5}\\Rright))$',
    flags: 'gm',
    value: 'ccc\r\ncenter\naaa\nleft\nddd\r\ndown\nbbbbb\nright',
    replacement: 'Matched [$<left>/$<inner>/$<right>]',
    expected: /Matched \[ccc\s*center\/ccc\s*center\/\]\s*Matched \[aaa\s*left\/\/\]\s*Matched \[ddd\s*down\/ddd\s*down\/\]\s*Matched \[\/\/bbbbb\s*right\]/,
  },
  {
    name: 'String Template clears optional fixed-width captures after required lazy repeats',
    regex: '^(?:(?<last>a{600})?){1200,10000}?!$',
    flags: '',
    value: 'a'.repeat(600) + '!',
    replacement: 'Matched [$<last>]',
    expected: /Matched \[\]/,
  },
  {
    name: 'String Template replaces 1400 multiline alternatives',
    regex: '^(?:(?<left>a\\Rb)|(?<right>c\\Rd))$',
    flags: 'gm',
    value: 'a\r\nb\nc\r\nd\n'.repeat(700),
    replacement: '[$<left>/$<right>]',
    expected: /(?:\[a\s*b\/\]\s*\[\/c\s*d\]\s*){700}$/,
  },
];

for (const fixture of cases) {
  test(fixture.name, async ({ loggedInPage: page, board }) => {
    const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
    const id = db.uid('wideStringTemplate');
    const format = '$' + JSON.stringify({
      regex: fixture.regex,
      flags: fixture.flags,
      replace: fixture.replacement ?? ('Matched [$<' + fixture.capture + '>]'),
    });
    try {
      db.updateOne('boards', { _id: board.boardId }, { $set: { allowsCustomFieldsOnMinicard: true } });
      db.insertOne('customFields', {
        _id: id, boardIds: [board.boardId], name: 'Wide template', type: 'stringtemplate',
        settings: { stringtemplateFormat: format, stringtemplateSeparator: ' / ' },
        showOnCard: true, showLabelOnMiniCard: true,
        createdAt: new Date(), modifiedAt: new Date(),
      });
      db.updateOne('cards', { _id: card._id }, { $push: { customFields: { _id: id, value: [fixture.value] } } });
      await openBoard(page, board.boardId, board.slug);
      const mini = page.locator(`.js-minicard[data-card-id="${card._id}"]`);
      await expect(mini).toContainText(fixture.expected);
      await mini.locator('.minicard-title').click();
      const detail = page.locator('.js-card-details .card-details-item-customfield').filter({ hasText: 'Wide template' });
      await expect(detail).toContainText(fixture.expected);
    } finally {
      db.deleteMany('customFields', { _id: id });
    }
  });
}
