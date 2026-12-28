import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';

import type { ItemMarkPanelProps } from './ItemMarkPanel';

import { renderMarks } from '../../../test/render-marks';
import { checkHasMarkPanel, ItemMarkPanel } from './ItemMarkPanel';

type Marks = ItemMarkPanelProps['marks'];
type Question = NonNullable<Marks['row']>['questionList'][number];

const QUESTION_LIST = ['Q1', 'Q2', 'Q3'].map((key): Question => ({
  key,
  text: key,
  heading: null,
  isTicked: key === 'Q2',
  issueNumber: null,
}));
const WITH_QUESTIONS = { isSeen: false, questionList: QUESTION_LIST };
const WITHOUT_QUESTIONS = { isSeen: false, questionList: [] };
const QUESTIONS_NOTE =
  'Kept in Docket only. GitHub does not change. The row leaves the queue when every question is ticked.';
const ROW_NOTE =
  'Kept in Docket only. GitHub does not change. The row moves to the quiet merges of its day.';

const renderPanel = (marks: Partial<Marks>, locale: LocaleCode = 'en') =>
  renderMarks(
    <ItemMarkPanel
      marks={{
        row: undefined,
        isRunning: false,
        failure: undefined,
        alertRef: null,
        markRow: vi.fn(),
        ...marks,
      }}
    />,
    locale,
  ).container;

describe('ItemMarkPanel', () => {
  it.each([
    { name: 'the progress', row: WITH_QUESTIONS, text: `1 of 3 looked at${QUESTIONS_NOTE}` },
    { name: '"Seen"', row: WITHOUT_QUESTIONS, text: `Seen${ROW_NOTE}` },
    { name: 'a seen row', row: { ...WITHOUT_QUESTIONS, isSeen: true }, text: 'SeenBring back' },
  ])('has $name', ({ row, text }) => {
    expect(renderPanel({ row })).toHaveTextContent(text);
    expect(checkHasMarkPanel({ row, failure: undefined })).toBe(true);
  });

  it('has a message next to the progress', () => {
    renderPanel({ row: WITH_QUESTIONS, failure: 'refused' });

    expect(screen.getByRole('alert')).toBeVisible();
    expect(screen.getByText('1 of 3 looked at')).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it.each([
    {
      locale: 'en',
      failure: 'noAnswer',
      text: 'The change was not saved. The API does not answer.',
    },
    {
      locale: 'en',
      failure: 'refused',
      text: 'The change was not saved. The pull request has changed.',
    },
    { locale: 'uk', failure: 'noAnswer', text: 'Зміну не збережено. API не відповідає.' },
    { locale: 'uk', failure: 'refused', text: 'Зміну не збережено. Pull request змінився.' },
  ] as const)('has the message $failure alone in $locale', ({ locale, failure, text }) => {
    expect(renderPanel({ failure }, locale).textContent).toBe(text);
    expect(checkHasMarkPanel({ row: undefined, failure })).toBe(true);
  });

  it('is nothing without a reason and without a message', () => {
    expect(checkHasMarkPanel({ row: undefined, failure: undefined })).toBe(false);
  });
});
