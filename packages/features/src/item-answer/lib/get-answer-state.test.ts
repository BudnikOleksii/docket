import { describe, expect, it } from 'vitest';

import type { OpenItem } from './get-answer-state';

import { getAnswerState } from './get-answer-state';

const TEXT = 'Yes.';

const prepareItem = (item: Partial<OpenItem> = {}): OpenItem => ({
  isPullRequest: false,
  reasonCode: 'AGENT_STOPPED',
  hasFailure: false,
  ...item,
});

describe('what sending does', () => {
  it.each([
    { reasonCode: 'AGENT_STOPPED', mode: 'RESUME' },
    { reasonCode: 'QUESTION_TO_ANSWER', mode: 'ANSWER' },
    { reasonCode: null, mode: undefined },
  ] as const)('is $mode on an issue with $reasonCode', ({ reasonCode, mode }) => {
    const item = prepareItem({ reasonCode });

    expect(getAnswerState({ item, text: '', isRunning: false })?.mode).toBe(mode);
  });

  it.each([
    'APPROVAL_NEEDED',
    'DEVIATION_TO_ACCEPT',
    'AGENT_STOPPED',
    'QUESTION_TO_ANSWER',
    null,
  ] as const)('is a comment on a pull request with %s', (reasonCode) => {
    const item = prepareItem({ isPullRequest: true, reasonCode });

    expect(getAnswerState({ item, text: '', isRunning: false })?.mode).toBe('COMMENT');
  });

  it.each([
    { text: TEXT, isRunning: false },
    { text: '', isRunning: true },
  ])('is an answer on an issue whose reason went away, with $text', ({ text, isRunning }) => {
    const item = prepareItem({ reasonCode: null });

    expect(getAnswerState({ item, text, isRunning })?.mode).toBe('ANSWER');
  });

  it('is nothing on an item that is not open', () => {
    expect(getAnswerState({ item: undefined, text: TEXT, isRunning: true })).toBeUndefined();
  });
});

describe('the button', () => {
  it.each([
    { name: 'ready', button: 'READY' },
    { name: 'without a text', text: ' \n\u200B', button: 'WAITS_FOR_TEXT', textProblem: 'EMPTY' },
    {
      name: 'with a text of an agent',
      text: '\n<!-- afk:',
      button: 'WAITS_FOR_TEXT',
      textProblem: 'MARKED',
    },
    { name: 'while it runs', hasFailure: true, isRunning: true, button: 'RUNNING' },
    { name: 'without GitHub', hasFailure: true, button: 'WAITS_FOR_GITHUB' },
  ])('is $button: $name', (testCase) => {
    const { text = TEXT, isRunning = false, hasFailure = false, textProblem } = testCase;

    expect(getAnswerState({ item: prepareItem({ hasFailure }), text, isRunning })).toEqual({
      mode: 'RESUME',
      button: testCase.button,
      textProblem,
    });
  });
});
