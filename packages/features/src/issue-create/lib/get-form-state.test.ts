import { describe, expect, it } from 'vitest';

import { COMMENT_PROBLEM, MAX_COMMENT_LENGTH } from '@docket/config/src/decision/comment-text';
import {
  ISSUE_TITLE_PROBLEM,
  MAX_ISSUE_TITLE_LENGTH,
} from '@docket/config/src/decision/issue-title';

import { CREATE_BUTTON, getFormState } from './get-form-state';

const ONE_MORE = 1;
const FORM = { title: 'A title', body: 'A text', isRunning: false, hasFailure: false };
const LONG_TITLE = 'a'.repeat(MAX_ISSUE_TITLE_LENGTH + ONE_MORE);
const LONG_TEXT = 'a'.repeat(MAX_COMMENT_LENGTH + ONE_MORE);

describe('getFormState', () => {
  it('is ready with a title and a text', () => {
    expect(getFormState(FORM)).toEqual({
      button: CREATE_BUTTON.Ready,
      titleProblem: undefined,
      textProblem: undefined,
    });
  });

  it.each([
    { name: 'no title', form: { title: '' }, titleProblem: ISSUE_TITLE_PROBLEM.Empty },
    {
      name: 'U+200B as the title',
      form: { title: '\u200B' },
      titleProblem: ISSUE_TITLE_PROBLEM.Empty,
    },
    {
      name: 'a long title',
      form: { title: LONG_TITLE },
      titleProblem: ISSUE_TITLE_PROBLEM.TooLong,
    },
    { name: 'no text', form: { body: '' }, textProblem: COMMENT_PROBLEM.Empty },
    { name: 'a marker', form: { body: '<!-- afk:x -->' }, textProblem: COMMENT_PROBLEM.Marked },
    { name: 'a long text', form: { body: LONG_TEXT }, textProblem: COMMENT_PROBLEM.TooLong },
  ])('waits for another text with $name', ({ form, titleProblem, textProblem }) => {
    expect(getFormState({ ...FORM, ...form })).toEqual({
      button: CREATE_BUTTON.WaitsForText,
      titleProblem,
      textProblem,
    });
  });

  it('waits for GitHub, and says that it runs before everything else', () => {
    expect(getFormState({ ...FORM, title: '', hasFailure: true }).button).toBe(
      CREATE_BUTTON.WaitsForGitHub,
    );
    expect(getFormState({ ...FORM, hasFailure: true, isRunning: true }).button).toBe(
      CREATE_BUTTON.Running,
    );
  });
});
