import { describe, expect, it } from 'vitest';

import { getQuestionList } from './question-list';

const joinLines = (...lineList: string[]): string => lineList.join('\n');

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

    expect(getQuestionList(body)).toEqual(['The first', 'The second']);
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

    expect(getQuestionList(body)).toEqual([]);
  });

  it('counts a box in a section after an excluded one', () => {
    const body = joinLines(
      '## Evidence',
      '### Visual QA',
      '- [ ] no',
      '## Found and left',
      '- [ ] yes',
    );

    expect(getQuestionList(body)).toEqual(['yes']);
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

    expect(getQuestionList(body)).toEqual(['real']);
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

    expect(getQuestionList(body)).toEqual(['real']);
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

    expect(getQuestionList(body)).toEqual(['nested', 'deeper', 'with a tab', 'quoted']);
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

    expect(getQuestionList(body)).toEqual(['Is this the right text?', 'Second', 'Third']);
  });

  it('reads a body with the line ends of Windows', () => {
    expect(getQuestionList('## Evidence\r\n- [ ] no\r\n## Open\r\n- [ ] yes\r\n')).toEqual(['yes']);
  });

  it('returns the text as it is', () => {
    const text = '<img src=x onerror=alert(1)> **bold** &amp;';

    expect(getQuestionList(`- [ ] ${text}`)).toEqual([text]);
    expect(getQuestionList('- [ ] a  b\tc `<!-- d -->`')).toEqual(['a  b\tc `<!-- d -->`']);
  });

  it.each([null, ''])('finds nothing in the body %j', (body) => {
    expect(getQuestionList(body)).toEqual([]);
  });
});
