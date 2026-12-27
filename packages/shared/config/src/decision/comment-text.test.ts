import { describe, expect, it } from 'vitest';

import { getCommentProblem } from './comment-text';

const MAX_LENGTH = 65_536;
const EMOJI = '\u{1F44D}';
const HALF = MAX_LENGTH / EMOJI.length;

describe('getCommentProblem', () => {
  it.each(['', '  ', ' \n\r\n\t', '\u200B', '\u00A0\u2028\u0000\uFEFF'])(
    'finds nothing to send in %j',
    (text) => {
      expect(getCommentProblem(text)).toBe('EMPTY');
    },
  );

  it.each(['<!-- afk:role=x -->', '\n  <!-- afk:', '<!-- afk:'])(
    'takes %j for a text of an agent',
    (text) => {
      expect(getCommentProblem(text)).toBe('MARKED');
    },
  );

  it.each([`${'a'.repeat(MAX_LENGTH)}a`, `${EMOJI.repeat(HALF)}${EMOJI}`])(
    'finds a text too long',
    (text) => {
      expect(getCommentProblem(text)).toBe('TOO_LONG');
    },
  );

  it.each([
    'Fine. <!-- afk: is a marker',
    '<!-- note --> Fine.',
    '\u200Ba',
    EMOJI,
    'я'.repeat(MAX_LENGTH),
    EMOJI.repeat(HALF),
  ])('lets a text of the owner pass', (text) => {
    expect(getCommentProblem(text)).toBeUndefined();
  });
});
