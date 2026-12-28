import { describe, expect, it } from 'vitest';

import { groupQuestions } from './group-questions';

const FIRST = { key: 'a', text: 'Q1', isTicked: true };
const SECOND = { key: 'b', text: 'Q2', isTicked: false };
const THIRD = { key: 'c', text: 'Q3', isTicked: true };
const FOURTH = { key: 'd', text: 'Q4', isTicked: false };

describe('groupQuestions', () => {
  it('keeps neighbours with one heading together, each with its key and its tick', () => {
    expect(
      groupQuestions([
        { ...FIRST, heading: null },
        { ...SECOND, heading: 'Settings' },
        { ...THIRD, heading: 'Settings' },
        { ...FOURTH, heading: null },
      ]),
    ).toEqual([
      { id: '0', heading: null, questionList: [FIRST] },
      { id: '1', heading: 'Settings', questionList: [SECOND, THIRD] },
      { id: '2', heading: null, questionList: [FOURTH] },
    ]);
  });
});
