import { describe, expect, it } from 'vitest';

import { getIssueTitleProblem } from './issue-title';

const MAX_LENGTH = 256;
const EMOJI = '\u{1F44D}';
const HALF = MAX_LENGTH / EMOJI.length;

describe('getIssueTitleProblem', () => {
  it.each(['', '  ', ' \n\t', '\u200B', '\u00A0\u2028\u0000\uFEFF'])(
    'finds nothing to send in %j',
    (title) => {
      expect(getIssueTitleProblem(title)).toBe('EMPTY');
    },
  );

  it.each([`${'a'.repeat(MAX_LENGTH)}a`, `${EMOJI.repeat(HALF)}${EMOJI}`])(
    'finds a title too long',
    (title) => {
      expect(getIssueTitleProblem(title)).toBe('TOO_LONG');
    },
  );

  it.each([' Fix "it" ', 'я'.repeat(MAX_LENGTH), EMOJI.repeat(HALF), '<!-- afk: in a title'])(
    'lets %j pass',
    (title) => {
      expect(getIssueTitleProblem(title)).toBeUndefined();
    },
  );
});
