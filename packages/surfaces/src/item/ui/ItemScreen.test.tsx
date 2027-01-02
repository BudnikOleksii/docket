import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { ItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi, ItemAnswer } from '@docket/core/src/ports/backend-api';
import { prepareAnswerDrafts } from '@docket/features/src/item-answer/lib/answer-drafts';

import { ERROR_500 } from '../../../test/api-problems';
import { ItemLink } from '../../../test/ItemLink';
import { NEVER_MARK, neverApprove, neverComment, neverCreateIssue } from '../../../test/open-item';
import {
  prepareFile,
  prepareItem,
  prepareMergedItem,
  prepareNotKnown,
} from '../../../test/prepare-item';
import { prepareRepository } from '../../../test/prepare-queue';
import { advanceTime, renderScreen, setVisibility } from '../../../test/render-screen';
import { getBarLinkList, QueueLink, SettingsLink } from '../../../test/screen-links';
import { ItemScreen } from './ItemScreen';

const NOW = new Date('2026-12-24T13:02:00Z');
const DIFF_URL = 'https://github.com/owner/supertool/pull/229/files';
const HTML_LINE = '<img src=x onerror=alert(1)> **bold** &amp;';
const NO_ANSWER = 'The API does not answer.';
const TRY_AGAIN = 'Try again';
const FIRST_LINE = 'first line';
const TWO_REQUESTS = 2;
const ONCE = 1;
const FAILURE = {
  code: 'GITHUB_NOT_ANSWERING',
  since: '2026-12-24T12:57:00Z',
  limitEndsAt: null,
} as const;

interface OpenOptions {
  answer?: ItemAnswer;
  locale?: LocaleCode;
  number?: string;
  repo?: string;
  approveItem?: BackendApi['approveItem'];
  /** The API fails with it instead of the answer. */
  error?: Error;
}

const openItem = async ({
  answer = prepareItem(),
  locale = 'en',
  number = '229',
  repo = 'supertool',
  approveItem = neverApprove,
  error,
}: OpenOptions = {}) => {
  const fetchItem = vi.fn<BackendApi['fetchItem']>(async () => {
    if (error !== undefined) {
      throw error;
    }

    return answer;
  });
  await renderScreen({
    locale,
    screenElement: (
      <ItemScreen
        ItemLink={ItemLink}
        QueueLink={QueueLink}
        SettingsLink={SettingsLink}
        backendApi={{
          fetchItem,
          approveItem,
          commentOnItem: neverComment,
          createIssue: neverCreateIssue,
          ...NEVER_MARK,
        }}
        number={number}
        owner="owner"
        repo={repo}
        drafts={prepareAnswerDrafts()}
        onAnswered={() => undefined}
        onApproved={() => undefined}
      />
    ),
  });

  return fetchItem;
};

const BAR_LINK_LIST = [
  { name: 'Queue', href: '/', current: 'true' },
  { name: 'Settings', href: '/settings', current: null },
];

const getMainHeading = () => screen.getByRole('heading', { level: 1 }).textContent;

const getMainText = () => screen.getByRole('main').textContent;

const getGroupList = () =>
  screen.queryAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent);

const getFileHeadList = () =>
  screen.queryAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent);

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('the head of the page', () => {
  it.each<{ locale: LocaleCode; heading: string; factList: string[] }>([
    {
      locale: 'en',
      heading: 'Approval needed: 1 line of agent rules and scripts',
      factList: ['Commit 0bf46d3', 'Review passed 44 min ago', '3 files, 24 lines'],
    },
    {
      locale: 'uk',
      heading: 'Потрібне схвалення: 1 рядок правил і скриптів агентів',
      factList: ['Коміт 0bf46d3', 'Рев’ю пройдено 44 хв тому', '3 файли, 24 рядки'],
    },
  ])('says what it is in the language $locale', async ({ locale, heading, factList }) => {
    const fetchItem = await openItem({ locale });
    const title = screen.getByText('fix(afk): carry out the comments');

    expect(getMainHeading()).toBe(heading);
    expect(title).toHaveAttribute('lang', 'en');
    expect(getMainText()).toContain(['supertool #229', ...factList].join(''));
    expect(fetchItem).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ owner: 'owner', repo: 'supertool', number: '229' }),
    );
  });

  it.each<{ headReview: ItemResponseDto['headReview']; en: string; uk: string }>([
    {
      headReview: { state: 'CHANGES_REQUESTED', createdAt: '2026-12-24T11:02:00Z' },
      en: 'Review asked for changes 2 h ago',
      uk: 'Рев’ю попросило змін 2 год тому',
    },
    {
      headReview: { state: 'NOT_READABLE', createdAt: '2026-12-24T13:01:30Z' },
      en: 'The review cannot be read, just now',
      uk: 'Рев’ю не вдалося прочитати, щойно',
    },
    {
      headReview: null,
      en: 'This commit is not reviewed yet',
      uk: 'Цей коміт ще не пройшов рев’ю',
    },
  ])('says "$en" and "$uk"', async ({ headReview, en, uk }) => {
    await openItem({ answer: prepareItem({ headReview }) });

    expect(screen.getByText(en)).toBeVisible();

    cleanup();
    await openItem({ answer: prepareItem({ headReview }), locale: 'uk' });

    expect(screen.getByText(uk)).toBeVisible();
  });

  it('has the title as its heading, once, without a reason', async () => {
    await openItem({ answer: prepareItem({ reason: null }) });

    expect(getMainHeading()).toBe('fix(afk): carry out the comments');
    expect(screen.getAllByText('fix(afk): carry out the comments')).toHaveLength(ONCE);
  });
});

describe('the lines on risky paths', () => {
  const TEST_FILE = prepareFile({
    group: 'TESTS',
    path: 'scripts/afk/a.test.mjs',
    patch: '@@ -0,0 +1 @@\n+test line',
  });
  const RULE_FILE = prepareFile({
    group: 'RULES',
    path: '.claude/a.md',
    addedCount: 2,
    deletedCount: 3,
    patch: '@@ -4,3 +4,2 @@ # Title\n-a\n-b\n-c\n+rule line\n+d',
  });

  it('stand in groups, rules first, and only the tests are folded', async () => {
    await openItem({
      answer: prepareItem({
        fileCount: 6,
        lineCount: 30,
        riskyFileList: [
          TEST_FILE,
          prepareFile(),
          { ...TEST_FILE, path: 'scripts/afk/b.test.mjs', patch: null },
          RULE_FILE,
        ],
      }),
    });

    expect(getGroupList()).toEqual([
      'Rules 1 file, 5 lines',
      'Code 1 file, 1 line',
      'Tests 2 files, 2 lines',
    ]);
    expect(screen.getByText('rule line')).toBeVisible();
    expect(screen.getByText('Line 4:', { exact: false })).toHaveTextContent('Line 4: # Title');
    expect(screen.getByText(FIRST_LINE)).toBeVisible();
    expect(screen.getByText('test line')).not.toBeVisible();
    expect(getMainText()).toMatch(/2 other files, 22 linesDiff on GitHubApprove commit/u);
    expect(screen.getByRole('link', { name: 'Diff on GitHub' })).toHaveAttribute('href', DIFF_URL);

    fireEvent.click(screen.getByRole('button', { name: 'Tests 2 files, 2 lines' }));

    expect(screen.getByText('test line')).toBeVisible();
  });

  it('have no line about other files when there are none', async () => {
    await openItem({ answer: prepareItem({ fileCount: 1, lineCount: 1 }) });

    expect(getMainText()).not.toContain('other file');
  });

  it.each<{ locale: LocaleCode; text: string; link: string }>([
    { locale: 'en', text: 'No line is on a risky path.', link: 'Diff on GitHub' },
    { locale: 'uk', text: 'Жоден рядок не на ризиковому шляху.', link: 'Diff на GitHub' },
  ])('are missing without a risky file: "$text"', async ({ locale, text, link }) => {
    await openItem({
      answer: prepareItem({ reason: null, fileCount: 12, lineCount: 202, riskyFileList: [] }),
      locale,
    });

    expect(screen.getByText(text)).toBeVisible();
    expect(getGroupList()).toEqual([]);
    expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', DIFF_URL);
  });

  it.each<{ locale: LocaleCode; text: string; link: string }>([
    { locale: 'en', text: 'There is no diff of this file here.', link: 'Open on GitHub' },
    { locale: 'uk', text: 'Тут немає diff цього файлу.', link: 'Відкрити на GitHub' },
  ])('are a sentence and a link without a diff: "$text"', async ({ locale, text, link }) => {
    const url = 'https://github.com/owner/supertool/blob/abc/scripts/afk/big%20file.json';
    const file = prepareFile({
      path: 'scripts/afk/big file.json',
      addedCount: 9000,
      patch: null,
      url,
    });
    await openItem({ answer: prepareItem({ riskyFileList: [file] }), locale });

    expect(
      screen.getByRole('heading', { name: 'scripts/afk/big file.json +9000 −0' }),
    ).toBeVisible();
    expect(screen.getByText(text)).toBeVisible();
    expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', url);
  });

  it('name both paths of a renamed file', async () => {
    const file = prepareFile({ path: 'docs/b.mjs', previousPath: 'scripts/afk/b.mjs' });
    await openItem({ answer: prepareItem({ riskyFileList: [file] }) });

    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(
      'scripts/afk/b.mjs → docs/b.mjs',
    );
  });

  it('show HTML and Markdown exactly as they are and mark them as English', async () => {
    const file = prepareFile({ patch: `@@ -0,0 +1 @@ ${HTML_LINE}\n+${HTML_LINE}` });
    await openItem({ answer: prepareItem({ riskyFileList: [file] }), locale: 'uk' });
    const [context, line] = screen.getAllByText(HTML_LINE);

    expect(context).toHaveAttribute('lang', 'en');
    expect(line).toHaveAttribute('lang', 'en');
    expect(document.querySelector('img')).toBeNull();
  });
});

describe('hidden characters', () => {
  const FILE_WITH_ONE = prepareFile({
    path: 'scripts/one.mjs',
    patch: '@@ -0,0 +1 @@\n+a\u202Eb',
  });
  const RISKY_FILE_LIST = [
    FILE_WITH_ONE,
    prepareFile({ path: 'scripts/two.mjs', patch: '@@ -0,0 +1 @@\n+a\u2066b\u2069' }),
    prepareFile({
      path: 'scripts/five.mjs',
      patch: '@@ -0,0 +1 @@ \u200B\n+\u200B\u200Ba\u200B\u200B',
    }),
  ];

  it.each<{ locale: LocaleCode; noteList: string[] }>([
    {
      locale: 'en',
      noteList: ['1 hidden character', '2 hidden characters', '5 hidden characters'],
    },
    {
      locale: 'uk',
      noteList: ['1 прихований символ', '2 приховані символи', '5 прихованих символів'],
    },
  ])('are counted in the head of each file: $noteList', async ({ locale, noteList }) => {
    await openItem({ answer: prepareItem({ riskyFileList: RISKY_FILE_LIST }), locale });
    const [one, two, five] = noteList;

    expect(getFileHeadList()).toEqual([
      `scripts/one.mjs +1 −0 ${one}`,
      `scripts/two.mjs +1 −0 ${two}`,
      `scripts/five.mjs +1 −0 ${five}`,
    ]);
  });

  it.each<{ locale: LocaleCode; note: string }>([
    { locale: 'en', note: 'At least 1 hidden character' },
    { locale: 'uk', note: 'Щонайменше 1 прихований символ' },
  ])('are a lower bound without the lines: "$note"', async ({ locale, note }) => {
    const riskyFileList = [
      prepareFile({ path: 'scripts/a\u200B.mjs', patch: null }),
      prepareFile({ path: 'scripts/b.mjs', addedCount: 2, patch: '@@ -0,0 +1,2 @@\n+a\u202Eb' }),
    ];
    await openItem({ answer: prepareItem({ riskyFileList }), locale });

    expect(getFileHeadList()).toEqual([
      `scripts/aU+200B.mjs +1 −0 ${note}`,
      `scripts/b.mjs +2 −0 ${note}`,
    ]);
  });

  it.each<{ locale: LocaleCode; code: string; tests: string }>([
    {
      locale: 'en',
      code: 'Code 1 file, 1 line',
      tests: 'Tests 2 files, 2 lines 1 file with hidden characters',
    },
    {
      locale: 'uk',
      code: 'Код 1 файл, 1 рядок',
      tests: 'Тести 2 файли, 2 рядки 1 файл із прихованими символами',
    },
  ])('are named by the folded group that has them: "$tests"', async ({ locale, code, tests }) => {
    const riskyFileList = [
      prepareFile(),
      { ...FILE_WITH_ONE, group: 'TESTS' as const },
      prepareFile({ path: 'scripts/afk/a.test.mjs', group: 'TESTS' }),
    ];
    await openItem({ answer: prepareItem({ riskyFileList }), locale });

    expect(getGroupList()).toEqual([code, tests]);
    expect(screen.getByRole('button', { name: tests, expanded: false })).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: tests }));

    expect(screen.getByRole('button', { name: tests, expanded: true })).toBeVisible();
  });

  it('are marks in the title of a hunk, in the language of GitHub', async () => {
    const file = prepareFile({ patch: '@@ -0,0 +1 @@ a\u202Eb\n+c' });
    await openItem({ answer: prepareItem({ riskyFileList: [file] }), locale: 'uk' });
    const mark = screen.getByText('U+202E');

    expect(mark.closest('[lang]')).toHaveAttribute('lang', 'en');
    expect(mark.closest('td')).toHaveTextContent('Рядок 1: aU+202Eb');
  });
});

describe('a diff that is not complete', () => {
  it.each<{ locale: LocaleCode; text: string; link: string }>([
    {
      locale: 'en',
      text: 'The diff of this file is not complete here.',
      link: 'Open on GitHub',
    },
    { locale: 'uk', text: 'Diff цього файлу тут неповний.', link: 'Відкрити на GitHub' },
  ])('is a sentence and a link: "$text"', async ({ locale, text, link }) => {
    const riskyFileList = [
      prepareFile({ path: 'a.mjs', addedCount: 2, patch: '@@ -0,0 +1,2 @@\n+a', url: '/a' }),
      prepareFile({ path: 'b.mjs', addedCount: 2, patch: '@@ -0,0 +1 @@\n+a', url: '/b' }),
    ];
    await openItem({ answer: prepareItem({ riskyFileList }), locale });

    expect(getFileHeadList()).toEqual(['a.mjs +2 −0', 'b.mjs +2 −0']);
    expect(screen.getAllByText(text)).toHaveLength(riskyFileList.length);
    expect(
      screen.getAllByRole('link', { name: link }).map((element) => element.getAttribute('href')),
    ).toEqual(['/a', '/b']);
    expect(screen.queryByRole('row')).not.toBeInTheDocument();
  });
});

describe('the states', () => {
  it('are a skeleton with the link back until the first answer', async () => {
    await renderScreen({
      screenElement: (
        <ItemScreen
          ItemLink={ItemLink}
          QueueLink={QueueLink}
          SettingsLink={SettingsLink}
          backendApi={{
            fetchItem: async () => new Promise(() => undefined),
            approveItem: neverApprove,
            commentOnItem: neverComment,
            createIssue: neverCreateIssue,
            ...NEVER_MARK,
          }}
          number="229"
          owner="owner"
          repo="supertool"
          drafts={prepareAnswerDrafts()}
          onAnswered={() => undefined}
          onApproved={() => undefined}
        />
      ),
    });

    expect(screen.getByRole('status', { name: 'Loading #229' })).toBeVisible();
    expect(getMainHeading()).toBe('supertool #229');
    expect(screen.getByRole('link', { name: 'Back to the queue' })).toBeVisible();
    expect(getBarLinkList()).toEqual(BAR_LINK_LIST);
  });

  it('offer another try when the API does not answer', async () => {
    const fetchItem = await openItem();
    cleanup();
    fetchItem.mockRejectedValueOnce(new Error('no answer'));
    await renderScreen({
      screenElement: (
        <ItemScreen
          ItemLink={ItemLink}
          QueueLink={QueueLink}
          SettingsLink={SettingsLink}
          backendApi={{
            fetchItem,
            approveItem: neverApprove,
            commentOnItem: neverComment,
            createIssue: neverCreateIssue,
            ...NEVER_MARK,
          }}
          number="229"
          owner="owner"
          repo="supertool"
          drafts={prepareAnswerDrafts()}
          onAnswered={() => undefined}
          onApproved={() => undefined}
        />
      ),
    });

    expect(screen.getByRole('alert')).toHaveTextContent(NO_ANSWER);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: TRY_AGAIN }));
    await advanceTime();

    expect(screen.getByText(FIRST_LINE)).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each<{ locale: LocaleCode; sentence: string; time: string; button: string }>([
    {
      locale: 'en',
      sentence: 'The API answered with the error 500.',
      time: 'This is the data of December 24 at 3:00 PM.',
      button: TRY_AGAIN,
    },
    {
      locale: 'uk',
      sentence: 'API відповів помилкою 500.',
      time: 'Дані станом на 24 грудня о 15:00.',
      button: 'Спробувати ще раз',
    },
  ])('say that the API answered with an error in $locale', async (testCase) => {
    const { locale, sentence, time, button } = testCase;
    await openItem({ locale, error: ERROR_500 });

    expect(screen.getByRole('alert').textContent).toBe(`${sentence}${button}`);

    cleanup();
    const fetchItem = await openItem({ locale });
    fetchItem.mockRejectedValue(ERROR_500);
    await advanceTime({ minutes: 1 });

    expect(screen.getByRole('status').textContent.replaceAll(/\s/gu, ' ')).toBe(
      `${sentence} ${time}${button}`,
    );
    expect(screen.getByText(FIRST_LINE)).toBeVisible();
  });

  it('keep the lines below the message when a refresh fails', async () => {
    const fetchItem = await openItem();
    fetchItem.mockRejectedValue(new Error('no answer'));
    await advanceTime({ minutes: 1 });
    const message = screen.getByRole('status');
    const line = screen.getByText(FIRST_LINE);

    expect(message).toHaveTextContent(
      'The API does not answer. This is the data of December 24 at 3:00 PM.',
    );
    expect(screen.getByRole('button', { name: TRY_AGAIN })).toBeVisible();
    expect(message.compareDocumentPosition(line)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('say above the last known lines what is wrong with the repository', async () => {
    const repository = prepareRepository({ readAt: '2026-12-24T12:50:00Z', failure: FAILURE });
    await openItem({ answer: prepareItem({ repository }) });
    const message = screen.getByRole('status');

    expect(message).toHaveTextContent(
      'GitHub does not answer. This is the data of December 24 at 2:50 PM.',
    );
    expect(message.compareDocumentPosition(screen.getByText(FIRST_LINE))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(screen.getByRole('banner')).toHaveTextContent('Updated 12 minutes ago');
  });
});

describe('the links of the top bar', () => {
  it.each<{ locale: LocaleCode; expected: string[]; back: string }>([
    { locale: 'en', expected: ['Queue', 'Settings'], back: 'Back to the queue' },
    { locale: 'uk', expected: ['Черга', 'Налаштування'], back: 'Назад до черги' },
  ])('mark the queue in the language $locale', async ({ locale, expected, back }) => {
    await openItem({ locale });

    expect(getBarLinkList()).toEqual(
      BAR_LINK_LIST.map((link, index) => ({ ...link, name: expected[index] })),
    );
    expect(screen.getByRole('link', { name: back })).not.toHaveAttribute('aria-current');
  });

  it('are there when the API does not answer', async () => {
    await renderScreen({
      screenElement: (
        <ItemScreen
          ItemLink={ItemLink}
          QueueLink={QueueLink}
          SettingsLink={SettingsLink}
          backendApi={{
            fetchItem: async () => {
              throw new Error('no answer');
            },
            approveItem: neverApprove,
            commentOnItem: neverComment,
            createIssue: neverCreateIssue,
            ...NEVER_MARK,
          }}
          number="229"
          owner="owner"
          repo="supertool"
          drafts={prepareAnswerDrafts()}
          onAnswered={() => undefined}
          onApproved={() => undefined}
        />
      ),
    });

    expect(screen.getByRole('alert')).toHaveTextContent(NO_ANSWER);
    expect(getBarLinkList()).toEqual(BAR_LINK_LIST);
  });

  it('are there for an item that Docket does not know', async () => {
    await openItem({ answer: prepareNotKnown(prepareRepository()), number: '999' });

    expect(getBarLinkList()).toEqual(BAR_LINK_LIST);
  });
});

describe('an item that Docket does not know', () => {
  it.each<{ locale: LocaleCode; heading: string; link: string }>([
    {
      locale: 'en',
      heading: 'Docket does not know supertool #999',
      link: 'Back to the queue',
    },
    { locale: 'uk', heading: 'Docket не знає supertool #999', link: 'Назад до черги' },
  ])('has a page that says "$heading"', async ({ locale, heading, link }) => {
    await openItem({ answer: prepareNotKnown(prepareRepository()), locale, number: '999' });

    expect(getMainHeading()).toBe(heading);
    expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('says what is wrong with a repository that was never read', async () => {
    const repository = prepareRepository({
      name: 'docket',
      readAt: null,
      failure: { ...FAILURE, code: 'TOKEN_REFUSED' },
    });
    await openItem({ answer: prepareNotKnown(repository), repo: 'docket' });

    expect(screen.getByText('GitHub refuses the token.')).toBeVisible();
    expect(getMainText()).not.toContain('Not read yet');
  });

  it('says that the repository was not read yet', async () => {
    const repository = prepareRepository({ name: 'other', readAt: null });
    await openItem({ answer: prepareNotKnown(repository), repo: 'other' });

    expect(screen.getByText('Not read yet: other.')).toBeVisible();
  });
});

describe('the refresh', () => {
  it('shows the page of a merge when the pull request was merged', async () => {
    const fetchItem = await openItem();
    fetchItem.mockResolvedValue(
      prepareMergedItem({ reasonList: [{ code: 'MERGED_PAST_REVIEW' }], headReview: null }),
    );
    await advanceTime({ minutes: 1 });

    expect(getMainHeading()).toBe('Merged past the review');
    expect(getMainText()).toContain('Merged December 24 at 3:01');
    expect(screen.queryByText(FIRST_LINE)).not.toBeInTheDocument();
  });

  it('asks once a minute and shows the new answer', async () => {
    const fetchItem = await openItem();
    fetchItem.mockResolvedValue(
      prepareItem({
        headSha: '98b3f4cbbbeb24f8336597e57186ec8e37f265f7',
        riskyFileList: [prepareFile({ patch: '@@ -0,0 +1 @@\n+second line' })],
      }),
    );
    await advanceTime({ minutes: 1 });

    expect(fetchItem).toHaveBeenCalledTimes(TWO_REQUESTS);
    expect(screen.getByText('second line')).toBeVisible();
    expect(getMainText()).toContain('Commit 98b3f4c');
    expect(screen.queryByText(FIRST_LINE)).not.toBeInTheDocument();
  });

  it('asks nothing while the tab is hidden, and at once when it is back', async () => {
    const fetchItem = await openItem();
    await setVisibility('hidden');
    await advanceTime({ minutes: 10 });

    expect(fetchItem).toHaveBeenCalledOnce();

    await setVisibility('visible');

    expect(fetchItem).toHaveBeenCalledTimes(TWO_REQUESTS);
  });
});

describe('a hidden character outside the diff', () => {
  it.each<{ name: string; reason: ItemResponseDto['reason'] }>([
    { name: 'with a reason', reason: { code: 'QUESTION_TO_ANSWER' } },
    { name: 'without a reason', reason: null },
  ])('is a mark in the title $name', async ({ reason }) => {
    await openItem({ answer: prepareItem({ title: 'a\u202Eb', reason }), locale: 'uk' });
    const mark = screen.getByText('U+202E');

    expect(mark.closest('[lang]')).toHaveAttribute('lang', 'en');
    expect(mark.closest('[lang]')?.textContent).toBe('aU+202Eb');
    expect(document.body.innerHTML).not.toContain('\u202E');
  });

  it.each<{ locale: LocaleCode; heading: string }>([
    { locale: 'en', heading: 'Approval needed: 3 lines of aU+200Bb' },
    { locale: 'uk', heading: 'Потрібне схвалення: 3 рядки aU+200Bb' },
  ])('is a mark in the reason "$heading"', async ({ locale, heading }) => {
    const reason = {
      code: 'APPROVAL_NEEDED',
      riskyLineCount: 3,
      riskyKindList: [],
      riskyDirectoryList: ['a\u200Bb'],
    } satisfies ItemResponseDto['reason'];
    await openItem({ answer: prepareItem({ reason }), locale });

    expect(getMainHeading()).toBe(heading);
    expect(screen.getByText('U+200B')).toBeVisible();
  });

  it('is a mark in the name of the address, and the API gets the address as it is', async () => {
    const fetchItem = await openItem({
      answer: prepareNotKnown(null),
      repo: 'super\u202Etool',
      number: '22\u200B9',
    });

    expect(getMainHeading()).toBe('Docket does not know superU+202Etool #22U+200B9');
    expect(screen.getByText('U+202E')).toBeVisible();
    expect(screen.getByText('U+200B')).toBeVisible();
    expect(fetchItem).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ repo: 'super\u202Etool', number: '22\u200B9' }),
    );
  });

  it('is a code in the label of the skeleton, and a mark in the heading above it', async () => {
    await renderScreen({
      screenElement: (
        <ItemScreen
          ItemLink={ItemLink}
          QueueLink={QueueLink}
          SettingsLink={SettingsLink}
          backendApi={{
            fetchItem: async () => new Promise(() => undefined),
            approveItem: neverApprove,
            commentOnItem: neverComment,
            createIssue: neverCreateIssue,
            ...NEVER_MARK,
          }}
          number={'22\u200B9'}
          owner="owner"
          repo="supertool"
          drafts={prepareAnswerDrafts()}
          onAnswered={() => undefined}
          onApproved={() => undefined}
        />
      ),
    });

    expect(screen.getByRole('status', { name: 'Loading #22U+200B9' })).toBeVisible();
    expect(getMainHeading()).toBe('supertool #22U+200B9');
    expect(screen.getByText('U+200B')).toBeVisible();
  });
});
