import { describe, expect, it } from 'vitest';

import { getRequirementHash, getRequirementList } from './requirement-list';

const list = (...lineList: string[]) =>
  getRequirementList(lineList.join('\n')).map(({ id, text }) => `${id} ${text}`);

describe('getRequirementList', () => {
  it('numbers the behaviours and the acceptance criteria, the behaviours first', () => {
    expect(
      list(
        '# Story',
        '- not one',
        '## Acceptance criteria',
        '- [ ] first',
        '- [x] second',
        '## Behaviour',
        '1. one',
        '2) two',
        '## Notes',
        '- a note',
      ),
    ).toEqual(['B1 one', 'B2 two', 'A1 first', 'A2 second']);
  });

  it('joins the nested lines and the lines right below an item', () => {
    expect(
      list(
        '## Behaviours',
        '1. one',
        'goes on  ',
        '   - nested',
        '',
        '   after a blank line',
        '',
        'A paragraph.',
        'Its second line.',
        '2. two',
      ),
    ).toEqual(['B1 one goes on - nested after a blank line', 'B2 two']);
  });

  it('leaves out a code block', () => {
    expect(list('## Behaviour', '1. one', '```', '- an example', '```', '2. two')).toEqual([
      'B1 one',
      'B2 two',
    ]);
  });

  it('keeps the section below a smaller heading and ends it at the next one', () => {
    expect(
      list('## Behaviour', '1. one', '### Part', 'text', '- two', '# End', '- not one'),
    ).toEqual(['B1 one', 'B2 two']);
  });

  it('reads line breaks of Windows', () => {
    expect(getRequirementList('## Behaviour\r\n\r\n1. one\r\n   more\r\n')).toEqual([
      { id: 'B1', text: 'one more' },
    ]);
  });

  it.each([null, '', '## Behaviour', 'No list.'])('is empty for %j', (body) => {
    expect(getRequirementList(body)).toEqual([]);
  });
});

describe('getRequirementHash', () => {
  it('is the start of the SHA-256 of the text', () => {
    expect(getRequirementHash('abc')).toBe('ba7816bf8f01');
  });
});
