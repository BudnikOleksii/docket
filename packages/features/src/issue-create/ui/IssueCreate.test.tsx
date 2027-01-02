import { cleanup, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MAX_COMMENT_LENGTH } from '@docket/config/src/decision/comment-text';
import { MAX_ISSUE_TITLE_LENGTH } from '@docket/config/src/decision/issue-title';
import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { IssueRefusalDto } from '@docket/core/src/api-contract/types.gen';

import { ERROR_500, NOT_READABLE } from '../../../test/api-problems';
import { NOT_ANSWERING } from '../../../test/prepare-pull-request';
import {
  getField,
  openDialog,
  openIssues,
  prepareQuestion,
  prepareRow,
  press,
  typeIn,
} from '../../../test/render-issues';

const SHA = '6ac359535809a1bb5ac02feb70741d8b1225a4da';
const PULL_REQUEST = { number: 196, url: 'https://github.com/owner/supertool/pull/196' };
const ISSUE_LIST_URL = 'https://github.com/owner/supertool/issues';
const ISSUE_URL = `${ISSUE_LIST_URL}/12`;
const ONE_MORE = 1;
const ONCE = 1;
const TITLE = 'Fix it';
const LONG_TITLE = 'a'.repeat(MAX_ISSUE_TITLE_LENGTH + ONE_MORE);
const LONG_TEXT = 'a'.repeat(MAX_COMMENT_LENGTH + ONE_MORE);

const WITH_QUESTIONS = prepareRow({
  ...PULL_REQUEST,
  mergeCommitSha: SHA,
  questionList: [prepareQuestion('Q1'), prepareQuestion('Q2')],
});
const WITH_ONE = { ...WITH_QUESTIONS, questionList: [prepareQuestion('Q1')] };
const WITHOUT_QUESTIONS = prepareRow({ ...PULL_REQUEST, number: 131, mergeCommitSha: SHA });

interface Words {
  locale: LocaleCode;
  title: string;
  text: string;
  create: string;
}

const EN: Words = { locale: 'en', title: 'Title', text: 'Text', create: 'Create issue' };
const UK: Words = { locale: 'uk', title: 'Заголовок', text: 'Текст', create: 'Створити issue' };

const prepareRefusal = (refusal: Partial<IssueRefusalDto> = {}): IssueRefusalDto => ({
  code: 'GITHUB_FAILED',
  issueState: 'NOT_CREATED',
  issueNumber: null,
  gitHubFailureCode: 'ACCESS_DENIED',
  ...refusal,
});

const prepareFailure = (error: Error) => async (): Promise<never> => {
  throw error;
};

const failWithoutAnswer = prepareFailure(new Error('no answer'));

const createFromFirst = async ({ title, create }: Words) => {
  const dialog = openDialog(/^Issue(?: Q1)?$/u);
  typeIn(title, TITLE);
  await press(create);

  return dialog;
};

/** Fills both fields and presses the button. */
const pressWith = async (
  words: Words,
  { title = TITLE, text = 'A text' }: { title?: string; text?: string },
): Promise<void> => {
  typeIn(words.title, title);
  typeIn(words.text, text);
  await press(words.create);
};

const expectNote = (fieldName: string, note: string): void => {
  const field = getField(fieldName);

  expect(screen.getByText(note)).toHaveAttribute('id', field.getAttribute('aria-describedby'));
  expect(field).toBeInvalid();
};

const getAlertText = (): string => screen.getByRole('alert').textContent;

describe('what offers an issue', () => {
  it('is a button for each question, ticked or not, with the question in its name', () => {
    openIssues({
      answer: {
        ...WITH_QUESTIONS,
        questionList: [prepareQuestion('Q1', { isTicked: true }), prepareQuestion('Q2')],
      },
    });

    expect(screen.getByRole('button', { name: 'Issue Q1' })).toHaveTextContent('Issue');
    expect(screen.getByRole('button', { name: 'Issue Q2' })).toBeVisible();
    expect(screen.getAllByRole('button')).toHaveLength(WITH_QUESTIONS.questionList.length);
  });

  it.each([{ isSeen: false }, { isSeen: true }])(
    'is one button for a row without questions, seen: $isSeen',
    ({ isSeen }) => {
      openIssues({ answer: { ...WITHOUT_QUESTIONS, isSeen } });

      expect(screen.getByRole('button', { name: 'Issue' })).toBeVisible();
    },
  );

  it('is nothing for a quiet pull request', () => {
    openIssues({ answer: { ...WITHOUT_QUESTIONS, reasonList: [] } });

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it.each<{ name: string; reasonList: typeof WITH_ONE.reasonList; buttonCount: number }>([
    { name: 'has got questions', reasonList: WITH_ONE.reasonList, buttonCount: 1 },
    { name: 'has lost its reasons', reasonList: [], buttonCount: 0 },
  ])('is still the link of the whole row that $name', ({ reasonList, buttonCount }) => {
    openIssues({
      answer: {
        ...WITH_ONE,
        questionList: buttonCount === ONCE ? WITH_ONE.questionList : [],
        reasonList,
        issueNumber: 12,
      },
    });

    expect(screen.getByRole('link', { name: 'Issue #12' })).toHaveAttribute('href', ISSUE_URL);
    expect(screen.queryAllByRole('button')).toHaveLength(buttonCount);
  });
});

describe('the dialog', () => {
  it.each([
    {
      ...EN,
      name: 'New issue',
      explanation: 'Creates an issue on GitHub, without a label. The question is then ticked.',
    },
    {
      ...UK,
      name: 'Новий issue',
      explanation: 'Створює issue на GitHub, без міток. Питання після цього буде позначено.',
    },
  ])('has the question in its text in $locale', ({ locale, name, title, text, explanation }) => {
    openIssues({ answer: WITH_ONE, locale });
    openDialog();

    expect(screen.getByRole('dialog', { name })).toBeVisible();
    expect(getField(title)).toHaveValue('');
    expect(getField(title)).toHaveFocus();
    expect(getField(text)).toHaveValue(`Pull request #196, merge commit ${SHA}\n\n> Q1`);
    expect(screen.getByText(explanation)).toBeVisible();
  });

  it.each([
    {
      ...EN,
      explanation: 'Creates an issue on GitHub, without a label. The pull request is then seen.',
    },
    {
      ...UK,
      explanation:
        'Створює issue на GitHub, без міток. Pull request після цього вважатиметься переглянутим.',
    },
  ])('names only the pull request of a row in $locale', ({ locale, text, explanation }) => {
    openIssues({ answer: WITHOUT_QUESTIONS, locale });
    openDialog();

    expect(getField(text)).toHaveValue(`Pull request #131, merge commit ${SHA}`);
    expect(screen.getByText(explanation)).toBeVisible();
  });

  it('is disabled without a title and with U+200B, and says nothing about it', async () => {
    const { create } = openIssues({ answer: WITH_ONE });
    const dialog = openDialog();
    const button = dialog.getByRole('button', { name: EN.create });
    expect(button).toHaveAttribute('aria-disabled', 'true');

    typeIn(EN.title, '\u200B');
    await press(EN.create);
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(getField(EN.title)).toBeValid();
    expect(create).not.toHaveBeenCalled();
  });

  it.each([
    {
      ...EN,
      titleNote: 'The title has more than 256 characters.',
      markerNote: 'A text that begins with “<!-- afk:” would count as one of an agent.',
      textNote: 'The text has more than 65,536 characters.',
    },
    {
      ...UK,
      titleNote: 'Заголовок має понад 256 символів.',
      markerNote: 'Текст, що починається з «<!-- afk:», вважався б текстом агента.',
      textNote: 'Текст має понад 65 536 символів.',
    },
  ])('says what cannot be sent in $locale, and sends nothing', async (testCase) => {
    const { title, text, titleNote, markerNote, textNote } = testCase;
    const { create } = openIssues({ answer: WITH_ONE, locale: testCase.locale });
    openDialog();
    await pressWith(testCase, { title: LONG_TITLE });
    expectNote(title, titleNote);
    await pressWith(testCase, { text: '<!-- afk:x -->' });
    expectNote(text, markerNote);
    await pressWith(testCase, { text: LONG_TEXT });
    expectNote(text, textNote);
    expect(create).not.toHaveBeenCalled();
  });

  it.each([
    { ...EN, waits: 'Creating waits for GitHub' },
    { ...UK, waits: 'Створення чекає на GitHub' },
  ])('waits for GitHub in $locale and keeps the title', async (testCase) => {
    const { create, show } = openIssues({
      answer: { ...WITH_ONE, repository: NOT_ANSWERING },
      locale: testCase.locale,
    });
    openDialog();
    typeIn(testCase.title, TITLE);
    await press(testCase.waits);
    expect(create).not.toHaveBeenCalled();

    show(WITH_ONE);
    expect(getField(testCase.title)).toHaveValue(TITLE);
    await press(testCase.create);
    expect(create).toHaveBeenCalledTimes(ONCE);
  });
});

describe('an issue that is not confirmed', () => {
  it.each<{ code: IssueRefusalDto['gitHubFailureCode']; en: string; uk: string }>([
    { code: 'GITHUB_NOT_ANSWERING', en: 'GitHub does not answer.', uk: 'GitHub не відповідає.' },
    { code: 'TOKEN_REFUSED', en: 'GitHub refuses the token.', uk: 'GitHub відхиляє токен.' },
    {
      code: 'LIMIT_REACHED',
      en: 'The limit of requests to GitHub is reached.',
      uk: 'Ліміт запитів до GitHub вичерпано.',
    },
    { code: 'ACCESS_DENIED', en: 'The token may not do this.', uk: 'Токен не має на це права.' },
    {
      code: 'CONFIG_NOT_READABLE',
      en: 'The afk.config.json of the repository is missing or not valid.',
      uk: 'Файл afk.config.json у репозиторії відсутній або неправильний.',
    },
    {
      code: 'ANSWER_NOT_READABLE',
      en: 'An answer of GitHub cannot be read.',
      uk: 'Відповідь GitHub не вдалося прочитати.',
    },
    {
      code: null,
      en: 'An answer of GitHub cannot be read.',
      uk: 'Відповідь GitHub не вдалося прочитати.',
    },
  ])('has the reason $code, and can be sent again', async ({ code, en, uk }) => {
    const createIssue = async () => prepareRefusal({ gitHubFailureCode: code });
    openIssues({ answer: WITH_ONE, createIssue, locale: 'uk' });
    await createFromFirst(UK);
    expect(getAlertText()).toBe(`${uk}Issue не створено.`);

    cleanup();
    const { create } = openIssues({ answer: WITH_ONE, createIssue });
    await createFromFirst(EN);
    expect(getAlertText()).toBe(`${en}The issue is not created.`);
    await press(EN.create);
    expect(create.mock.calls.map(([{ title }]) => title)).toEqual([TITLE, TITLE]);
  });

  it.each([
    {
      ...EN,
      reason: 'The API does not answer.',
      message:
        'It is not known whether the issue exists. Check before you create it again.Issues on GitHub',
      link: 'Issues on GitHub',
    },
    {
      ...UK,
      reason: 'API не відповідає.',
      message: 'Невідомо, чи існує issue. Перевір, перш ніж створювати знову.Issues на GitHub',
      link: 'Issues на GitHub',
    },
  ])('may exist when no answer can be read, in $locale', async (words) => {
    openIssues({ answer: WITH_ONE, createIssue: failWithoutAnswer, locale: words.locale });
    const dialog = await createFromFirst(words);

    expect(getAlertText()).toBe(`${words.reason}${words.message}`);
    expect(dialog.getByRole('link', { name: words.link })).toHaveAttribute('href', ISSUE_LIST_URL);
    expect(dialog.getByRole('button', { name: words.create })).toHaveAttribute(
      'aria-disabled',
      'false',
    );
  });

  it.each([
    { ...EN, error: ERROR_500, reason: 'The API answered with the error 500.' },
    { ...UK, error: ERROR_500, reason: 'API відповів помилкою 500.' },
    { ...EN, error: NOT_READABLE, reason: 'The answer of the API cannot be read.' },
    { ...UK, error: NOT_READABLE, reason: 'Відповідь API не вдалося прочитати.' },
  ])('may exist, and the reason is "$reason"', async ({ error, reason, ...words }) => {
    const createFailing = prepareFailure(error);
    openIssues({ answer: WITH_ONE, createIssue: createFailing, locale: words.locale });
    await createFromFirst(words);
    const message =
      words.locale === 'en'
        ? 'It is not known whether the issue exists. Check before you create it again.'
        : 'Невідомо, чи існує issue. Перевір, перш ніж створювати знову.';

    expect(getAlertText()).toContain(`${reason}${message}`);
  });

  it('may exist when GitHub gave no answer, and says why', async () => {
    const refusal = prepareRefusal({
      issueState: 'NOT_KNOWN',
      gitHubFailureCode: 'GITHUB_NOT_ANSWERING',
    });
    openIssues({ answer: WITH_ONE, createIssue: async () => refusal });
    await createFromFirst(EN);

    expect(getAlertText()).toContain(
      'GitHub does not answer.It is not known whether the issue exists.',
    );
  });

  it.each([
    { ...EN, message: 'The pull request has changed.The issue is not created.' },
    { ...UK, message: 'Pull request змінився.Issue не створено.' },
  ])('is not created when the pull request has changed, in $locale', async (words) => {
    openIssues({
      answer: WITH_ONE,
      createIssue: async () => prepareRefusal({ code: 'KEY_NOT_KNOWN', gitHubFailureCode: null }),
      locale: words.locale,
    });
    await createFromFirst(words);

    expect(getAlertText()).toBe(words.message);
  });

  it.each([
    {
      ...EN,
      code: 'NOT_STORED' as const,
      message: 'The issue is created, but Docket could not keep its number.Issue #12',
    },
    {
      ...UK,
      code: 'NOT_STORED' as const,
      message: 'Issue створено, але Docket не зміг зберегти його номер.Issue #12',
    },
    { ...EN, code: 'ISSUE_EXISTS' as const, message: 'There is an issue already.Issue #12' },
    { ...UK, code: 'ISSUE_EXISTS' as const, message: 'Issue вже існує.Issue #12' },
  ])('$code: links to the issue and offers no other one, in $locale', async (testCase) => {
    openIssues({
      answer: WITH_ONE,
      createIssue: async () =>
        prepareRefusal({ code: testCase.code, issueNumber: 12, gitHubFailureCode: null }),
      locale: testCase.locale,
    });
    const dialog = await createFromFirst(testCase);

    expect(getAlertText()).toBe(testCase.message);
    expect(dialog.getByRole('link', { name: 'Issue #12' })).toHaveAttribute('href', ISSUE_URL);
    expect(dialog.queryByRole('button', { name: testCase.create })).not.toBeInTheDocument();
    // The button that had the focus is gone.
    expect(screen.getByRole('alert')).toHaveFocus();
  });

  it('is told at the button that opens it for as long as the dialog is closed', async () => {
    openIssues({ answer: WITH_QUESTIONS, createIssue: failWithoutAnswer });
    await createFromFirst(EN);
    await press('Close');
    const [first, second] = screen.getAllByRole('button').map(({ parentElement }) => parentElement);

    expect(first).toContainElement(screen.getByRole('alert'));
    expect(second).not.toContainElement(screen.getByRole('alert'));
    openDialog('Issue Q1');
    expect(screen.getAllByRole('alert')).toHaveLength(ONCE);
    expect(screen.getByRole('dialog')).toContainElement(screen.getByRole('alert'));
  });
});
