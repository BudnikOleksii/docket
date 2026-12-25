import { describe, expect, it } from 'vitest';

import { getQuestionList } from './question-list';

const joinLines = (...lineList: string[]): string => lineList.join('\n');

const getTextList = (body: string | null): string[] =>
  getQuestionList(body).map(({ text }) => text);

describe('getQuestionList', () => {
  it('returns the unticked boxes and not the ticked ones', () => {
    const body = joinLines(
      '## What a user sees',
      '',
      '- [ ] The first',
      '- [x] Done',
      '* [X] Done too',
      '- A plain item',
      '1. [ ] The second',
    );

    expect(getTextList(body)).toEqual(['The first', 'The second']);
  });

  it('leaves out the sections about tests and evidence with their parts', () => {
    const body = joinLines(
      '## Test plan',
      '- [ ] one',
      '### Notes',
      '- [ ] two',
      '## Release checklist ##',
      '- [ ] three',
      '## EVIDENCE',
      '### Screens',
      '- [ ] four',
      '# Visual QA',
      '- [ ] five',
    );

    expect(getTextList(body)).toEqual([]);
  });

  it('counts a box in a section after an excluded one', () => {
    const body = joinLines(
      '## Evidence',
      '### Visual QA',
      '- [ ] no',
      '## Found and left',
      '- [ ] yes',
    );

    expect(getTextList(body)).toEqual(['yes']);
  });

  it('leaves out boxes in code blocks', () => {
    const body = joinLines(
      '```md',
      '- [ ] fenced',
      '~~~',
      '## Evidence',
      '```',
      '',
      '    - [ ] indented',
      '',
      '- An item',
      '  ~~~~',
      '  - [ ] fenced in an item',
      '  ~~~',
      '  - [ ] still fenced',
      '  ~~~~',
      '- ```',
      '  - [ ] fenced in the first line of an item',
      '  ```',
      '- [ ] real',
    );

    expect(getTextList(body)).toEqual(['real']);
  });

  it('leaves out boxes in HTML comments', () => {
    const body = joinLines(
      '<!-- - [ ] one line -->',
      '<!--',
      '- [ ] hidden',
      '## Evidence',
      '-->',
      '- [ ] real',
    );

    expect(getTextList(body)).toEqual(['real']);
  });

  it('counts nested and quoted boxes', () => {
    const body = joinLines(
      '- Group',
      '  - [ ] nested',
      '    - [ ] deeper',
      '\t- [ ] with a tab',
      '',
      '> - [ ] quoted',
    );

    expect(getTextList(body)).toEqual(['nested', 'deeper', 'with a tab', 'quoted']);
  });

  it('joins the lines of one box with a space', () => {
    const body = joinLines(
      '- [ ] Is this',
      '  the right',
      'text?',
      '- [ ] Second',
      '',
      '  A paragraph of its own',
      '- [ ] Third',
      '---',
      'After the line',
    );

    expect(getTextList(body)).toEqual(['Is this the right text?', 'Second', 'Third']);
  });

  it('reads a body with the line ends of Windows', () => {
    expect(getTextList('## Evidence\r\n- [ ] no\r\n## Open\r\n- [ ] yes\r\n')).toEqual(['yes']);
  });

  it('returns the text as it is', () => {
    const text = '<img src=x onerror=alert(1)> **bold** &amp;';

    expect(getTextList(`- [ ] ${text}`)).toEqual([text]);
    expect(getTextList('- [ ] a  b\tc `<!-- d -->`')).toEqual(['a  b\tc `<!-- d -->`']);
  });

  it.each([null, ''])('finds nothing in the body %j', (body) => {
    expect(getTextList(body)).toEqual([]);
  });
});

describe('the heading of a question', () => {
  it('is the nearest one above it, raw and without its marks', () => {
    const body = joinLines(
      '- [ ] first',
      '## What a user sees',
      '- [ ] second',
      '- [x] done',
      '### In **Settings** ###',
      '- [ ] third',
      '  goes on',
      '# Top',
      '- [ ] fourth',
    );

    expect(getQuestionList(body)).toEqual([
      { text: 'first', heading: null },
      { text: 'second', heading: 'What a user sees' },
      { text: 'third goes on', heading: 'In **Settings**' },
      { text: 'fourth', heading: 'Top' },
    ]);
  });

  it.each([
    ['## Open', 'Open'],
    ['## Open ##  ', 'Open'],
    ['# Open #####', 'Open'],
    ['## C#', 'C#'],
    ['## Issue #28', 'Issue #28'],
    ['##', null],
    ['## ', null],
    ['## ##', null],
  ])('of "%s" is %j', (line, heading) => {
    expect(getQuestionList(joinLines('# Above', line, '- [ ] yes'))).toEqual([
      { text: 'yes', heading },
    ]);
  });

  it('is the one of the section after the test plan', () => {
    const body = joinLines('## Test plan', '- [ ] no', '## Found and left', '- [ ] yes');

    expect(getQuestionList(body)).toEqual([{ text: 'yes', heading: 'Found and left' }]);
  });

  it('is not a line in a code block, in a comment or in a quote', () => {
    const body = joinLines(
      '## Open',
      '```',
      '## Other',
      '```',
      '<!--',
      '## Other',
      '-->',
      '> ## Other',
      '',
      '- [ ] yes',
    );

    expect(getQuestionList(body)).toEqual([{ text: 'yes', heading: 'Open' }]);
  });

  it.each([
    ['dashes', ['## Open', 'Settings', '---'], 'Settings'],
    ['equals signs', ['## Open', '', 'Settings', '==='], 'Settings'],
    ['one mark', ['Settings', '-'], 'Settings'],
    ['an indent and spaces at the end', ['Settings', '   ---  '], 'Settings'],
    ['two lines', ['In **Settings**', 'and more', '---'], 'In **Settings** and more'],
    ['a lone tag inside', ['Settings', '<br>', '---'], 'Settings <br>'],
    ['a list before it', ['- An item', '', 'Settings', '---'], 'Settings'],
    ['a paragraph in an item', ['- An item', '', '  Settings', '  ---'], 'Settings'],
    ['a fence before it', ['- ```', '  ```', 'Settings', '---'], 'Settings'],
    ['an address before it', ['[docs]: https://example.com', 'Settings', '---'], 'Settings'],
  ])('is an underlined one with %s', (_name, lineList, heading) => {
    expect(getQuestionList(joinLines(...lineList, '- [ ] yes'))).toEqual([
      { text: 'yes', heading },
    ]);
  });

  it.each([
    ['after a blank line', ['Text', '', '---']],
    ['after another line', ['Text', '***', '---']],
    ['with spaces between the dashes', ['Text', '- - -']],
    ['too deep', ['Text', '    ---', '']],
    ['after a heading', ['---']],
    ['after a list item', ['- An item', '---']],
    ['after a list item that goes on', ['- An item', 'goes on', '---']],
    ['after an item in an item', ['- - An item', '  ---']],
    ['after a box', ['- [x] Done', '  ---']],
    ['after a quote', ['> A quote', '---']],
    ['after a quote that goes on', ['> A quote', 'goes on', '---']],
    ['in a quote', ['Text', '> ---']],
    ['after a table', ['| a | b |', '| --- | :-: |', '| 1 | 2 |', '---']],
    ['in an HTML block', ['<details>', 'Text', '---', '']],
    ['after a lone tag', ['<br>', '---', '']],
    ['after a comment', ['Text', '<!-- note -->', '---']],
    ['after an address', ['[docs]: https://example.com', '---']],
    ['in a code block', ['```', 'Text', '---', '```']],
    ['in a comment', ['<!--', 'Text', '---', '-->']],
  ])('is not made by a dividing line %s', (_name, lineList) => {
    expect(getQuestionList(joinLines('## Open', ...lineList, '- [ ] yes'))).toEqual([
      { text: 'yes', heading: 'Open' },
    ]);
  });

  it('has the level of its underline', () => {
    const body = joinLines(
      'Evidence',
      '---',
      '### Screens',
      '- [ ] no',
      'Found and left',
      '',
      'Open',
      '---',
      '- [ ] first',
      '',
      'Test plan',
      '===',
      '## Part',
      '- [ ] no',
      '',
      'Top',
      '===',
      '- [ ] second',
    );

    expect(getQuestionList(body)).toEqual([
      { text: 'first', heading: 'Open' },
      { text: 'second', heading: 'Top' },
    ]);
  });
});
