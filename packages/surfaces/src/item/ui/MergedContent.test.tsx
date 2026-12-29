import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type {
  MergedItemResponseDto,
  StoryReviewDto,
} from '@docket/core/src/api-contract/types.gen';
import { prepareAnswerDrafts } from '@docket/features/src/item-answer/lib/answer-drafts';

import { ItemLink } from '../../../test/ItemLink';
import { NEVER_MARK, neverApprove, neverComment, neverCreateIssue } from '../../../test/open-item';
import {
  MARKED_PLACE_COUNT,
  PLACE_URL,
  prepareMarkedReviewItem,
  prepareMergedItem,
  prepareReviewItem,
  prepareStoryReview,
  REVIEW_URL,
} from '../../../test/prepare-item';
import { renderScreen } from '../../../test/render-screen';
import { QueueLink, SettingsLink } from '../../../test/screen-links';
import { ItemScreen } from './ItemScreen';

type Reason = MergedItemResponseDto['reasonList'][number];

const TITLE = 'Move the categories into slices (ARCH-08)';
const URL = 'https://github.com/owner/supertool/pull/196';
const SPEC_URL = `${URL}/files#diff-665b`;
const ONCE = 1;
const REASON_PLACE_COUNT = 3;
const QUESTION_PLACE_COUNT = 2;
const NOTICE: Reason = { code: 'USER_CAN_NOTICE', capabilityList: ['categories', 'settings'] };
const PAST_REVIEW: Reason = { code: 'MERGED_PAST_REVIEW' };
const NOT_READABLE: Reason = { code: 'REVIEW_NOT_READABLE' };
const CHANGES_REQUESTED = {
  state: 'CHANGES_REQUESTED',
  createdAt: '2026-12-23T07:00:00Z',
} as const;
const BROKEN_REVIEW: StoryReviewDto = { state: 'NOT_READABLE', url: REVIEW_URL, itemList: [] };
const NO_REVIEW: StoryReviewDto = { state: 'NO_REVIEW', url: null, itemList: [] };
const CHANGED_SPEC_LIST = [
  { capability: 'categories', url: SPEC_URL },
  { capability: 'settings', url: `${URL}/files#diff-a81f` },
];

type QuestionText = Pick<MergedItemResponseDto['questionList'][number], 'heading' | 'text'>;

/** The reason and the list that belongs to it. */
const prepareQuestions = (
  textList: readonly QuestionText[],
): Pick<MergedItemResponseDto, 'questionList' | 'reasonList'> => ({
  questionList: textList.map((text, index) => ({
    ...text,
    key: `${index}`,
    isTicked: false,
    issueNumber: null,
  })),
  reasonList: [
    {
      code: 'QUESTION_NOT_ANSWERED',
      questionCount: textList.length,
      tickedCount: 0,
      firstQuestion: 'The first one',
    },
  ],
});

interface OpenOptions extends Partial<MergedItemResponseDto> {
  locale?: LocaleCode;
}

const openMerged = async ({ locale = 'en', ...item }: OpenOptions = {}) => {
  cleanup();
  const answer = prepareMergedItem({
    number: 196,
    title: TITLE,
    url: URL,
    mergedAt: '2026-12-23T07:08:04Z',
    ...item,
  });
  await renderScreen({
    locale,
    screenElement: (
      <ItemScreen
        ItemLink={ItemLink}
        QueueLink={QueueLink}
        SettingsLink={SettingsLink}
        backendApi={{
          fetchItem: async () => answer,
          approveItem: neverApprove,
          commentOnItem: neverComment,
          createIssue: neverCreateIssue,
          ...NEVER_MARK,
        }}
        number="196"
        owner="owner"
        repo="supertool"
        drafts={prepareAnswerDrafts()}
        onAnswered={() => undefined}
        onApproved={() => undefined}
      />
    ),
  });
};

const getMain = () => screen.getByRole('main');

/** Without the narrow space that some versions of ICU put before AM. */
const getMainText = () => getMain().textContent.replaceAll(/\s/gu, ' ');

const getMainHeading = () => screen.getByRole('heading', { level: 1 }).textContent;

const getHeadingList = () =>
  screen.queryAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent);

const getReviewLinkList = () =>
  screen
    .queryAllByRole('link', { name: /^(?:Whole review on|Усе рев’ю на) GitHub$/u })
    .map((link) => link.getAttribute('href'));

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-24T13:02:00Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the head of a merged pull request', () => {
  const QUESTION_NAME_LIST = ['Issue Q1', 'Issue Q2'];
  const { questionList, reasonList: questionReasonList } = prepareQuestions([
    { text: 'Q1', heading: null },
    { text: 'Q2', heading: null },
  ]);
  const reasonList = [...questionReasonList, PAST_REVIEW, NOTICE];

  it.each<{
    locale: LocaleCode;
    heading: string;
    otherReasons: string;
    facts: string;
    link: string;
  }>([
    {
      locale: 'en',
      heading: '2 questions to you, not answered',
      otherReasons: 'Merged past the reviewA user can notice it: categories, settings',
      facts:
        'supertool #196Merged December 23 at 9:08 AMReview passed97 files, 4,486 linesOpen on GitHub',
      link: 'Open on GitHub',
    },
    {
      locale: 'uk',
      heading: '2 питання до тебе без відповіді',
      otherReasons: 'Змерджено в обхід рев’юКористувач це помітить: categories, settings',
      facts:
        'supertool #196Змерджено 23 грудня о 9:08Рев’ю пройдено97 файлів, 4 486 рядківВідкрити на GitHub',
      link: 'Відкрити на GitHub',
    },
  ])('has the reasons and the facts in $locale', async ({ locale, heading, link, ...expected }) => {
    await openMerged({ locale, questionList, reasonList, fileCount: 97, lineCount: 4486 });

    expect(getMainHeading()).toBe(heading);
    expect(getMainText()).toContain(`${heading}${TITLE}${expected.otherReasons}${expected.facts}`);
    expect(screen.getByText(TITLE)).toHaveAttribute('lang', 'en');
    expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', URL);
    expect(screen.getAllByRole('button')).toEqual(
      QUESTION_NAME_LIST.map((name) => screen.getByRole('button', { name })),
    );
  });

  it.each<{ headReview: MergedItemResponseDto['headReview']; en: string; uk: string }>([
    { headReview: CHANGES_REQUESTED, en: 'Review asked for changes', uk: 'Рев’ю попросило змін' },
    {
      headReview: { ...CHANGES_REQUESTED, state: 'NOT_READABLE' },
      en: 'The review cannot be read',
      uk: 'Рев’ю не вдалося прочитати',
    },
    { headReview: null, en: 'Not reviewed', uk: 'Без рев’ю' },
  ])('says "$en" and "$uk" about the review', async ({ headReview, en, uk }) => {
    await openMerged({ headReview });
    expect(screen.getByText(en)).toBeVisible();

    await openMerged({ headReview, locale: 'uk' });
    expect(screen.getByText(uk)).toBeVisible();
  });

  it.each<{ locale: LocaleCode; files: string; lines: string }>([
    { locale: 'en', files: '2 files', lines: 'line' },
    { locale: 'uk', files: '2 файли', lines: 'ряд' },
  ])('says only "$files" when the lines are not known', async ({ locale, files, lines }) => {
    await openMerged({ locale, reasonList: [PAST_REVIEW], fileCount: 2, lineCount: null });

    expect(screen.getByText(files)).toBeVisible();
    expect(getMainText()).not.toContain(lines);
  });
});

describe('a quiet pull request', () => {
  it.each<{ locale: LocaleCode; sentence: string }>([
    { locale: 'en', sentence: 'There was no reason for a row in the queue.' },
    { locale: 'uk', sentence: 'Для рядка в черзі не було причини.' },
  ])('has its title once and says "$sentence"', async ({ locale, sentence }) => {
    await openMerged({ locale });

    expect(getMainHeading()).toBe(TITLE);
    expect(screen.getAllByText(TITLE)).toHaveLength(ONCE);
    expect(screen.getByText(sentence)).toBeVisible();
    expect(getHeadingList()).toEqual([]);
    expect(getReviewLinkList()).toEqual([]);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('keeps the link to an issue from the time when it was a row', async () => {
    await openMerged({ issueNumber: 12 });

    expect(screen.getByRole('link', { name: 'Issue #12' })).toHaveAttribute(
      'href',
      'https://github.com/owner/supertool/issues/12',
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('is the only one with this sentence', async () => {
    await openMerged({ reasonList: [NOTICE], changedSpecList: CHANGED_SPEC_LIST });

    expect(getMainText()).not.toContain('There was no reason');
  });
});

describe('the questions', () => {
  const HEADING = 'In **Settings**';
  const QUESTION_LIST = [
    { text: 'Q1', heading: null },
    { text: 'Q2', heading: HEADING },
    { text: 'Q3', heading: HEADING },
    { text: 'Q4', heading: null },
    { text: 'Q5', heading: HEADING },
  ];

  it.each<{ locale: LocaleCode; none: string }>([
    { locale: 'en', none: 'Questions without a heading' },
    { locale: 'uk', none: 'Питання без заголовка' },
  ])('stand in the order of the answer under their headings in $locale', async (expected) => {
    const { locale, none } = expected;
    await openMerged({ locale, ...prepareQuestions(QUESTION_LIST) });
    const headingList = screen.getAllByRole('heading', { level: 2 });
    const outline = [...getMain().querySelectorAll('h2, li')].map(({ textContent }) => textContent);

    expect(outline).toEqual([
      none,
      'Q1Issue',
      'In Settings',
      'Q2Issue',
      'Q3Issue',
      none,
      'Q4Issue',
      'In Settings',
      'Q5Issue',
    ]);
    expect(headingList.map((heading) => heading.getAttribute('lang'))).toEqual([
      null,
      'en',
      null,
      'en',
    ]);
    expect(
      within(screen.getByRole('main'))
        .getAllByText('Settings')
        .map(({ tagName }) => tagName),
    ).toEqual(['STRONG', 'STRONG']);
  });

  it('have a checkbox each, which has their text as its name', async () => {
    const [first, ...otherList] = prepareQuestions([
      { text: 'Is **it** [fine](https://example.com)?', heading: null },
      { text: 'a\u200Bb', heading: HEADING },
    ]).questionList;
    await openMerged({
      ...prepareQuestions([]),
      questionList: first === undefined ? [] : [{ ...first, isTicked: true }, ...otherList],
    });

    expect(screen.getByRole('checkbox', { name: 'Is it fine?' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'aU+200Bb' })).not.toBeChecked();
    expect(screen.getByRole('link', { name: 'fine' })).toBeVisible();
  });

  it('have the link to their issue in the place of the button', async () => {
    const [first, ...otherList] = prepareQuestions([
      { text: 'Q1', heading: null },
      { text: 'Q2', heading: null },
    ]).questionList;
    await openMerged({
      ...prepareQuestions([]),
      questionList: first === undefined ? [] : [{ ...first, issueNumber: 232 }, ...otherList],
    });
    const [withIssue, without] = screen.getAllByRole('listitem').map((item) => within(item));

    expect(withIssue?.getByRole('link', { name: 'Issue #232' })).toHaveAttribute(
      'href',
      'https://github.com/owner/supertool/issues/232',
    );
    expect(withIssue?.queryByRole('button')).not.toBeInTheDocument();
    expect(without?.getByRole('button', { name: 'Issue Q2' })).toBeVisible();
    expect(without?.queryByRole('link')).not.toBeInTheDocument();
  });

  it('show nothing dangerous and mark their language', async () => {
    const text = '<script>alert(1)</script> **bold** [click](javascript:alert(1))';
    await openMerged({ locale: 'uk', ...prepareQuestions([{ text, heading: null }]) });
    const question = screen.getByRole('listitem');

    expect(question).toHaveTextContent(
      '<script>alert(1)</script> bold [click](javascript:alert(1))',
    );
    expect(screen.getByText('bold').tagName).toBe('STRONG');
    expect(screen.getByText('bold').closest('[lang]')).toHaveAttribute('lang', 'en');
    expect(within(question).queryByRole('link')).not.toBeInTheDocument();
    expect(getMain().querySelector('script')).toBeNull();
  });
});

describe('the changed specs', () => {
  it.each<{ locale: LocaleCode; heading: string }>([
    { locale: 'en', heading: 'Specs that changed' },
    { locale: 'uk', heading: 'Змінені специфікації' },
  ])('stand below the questions under "$heading"', async ({ locale, heading }) => {
    const { questionList, reasonList } = prepareQuestions([{ text: 'Q1', heading: 'Open' }]);
    await openMerged({
      locale,
      questionList,
      reasonList: [...reasonList, NOTICE],
      changedSpecList: CHANGED_SPEC_LIST,
    });
    const link = screen.getByRole('link', { name: 'categories' });

    expect(getHeadingList()).toEqual(['Open', heading]);
    expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
      'Q1Issue',
      'categories',
      'settings',
    ]);
    expect(link).toHaveAttribute('href', SPEC_URL);
    expect(link.closest('[lang]')).toHaveAttribute('lang', 'en');
  });
});

describe('the deviated items', () => {
  const REASON: Reason = { code: 'DIFFERS_FROM_STORY', itemIdList: ['A2'] };
  const DEVIATED = prepareReviewItem({
    id: 'A2',
    text: 'The screen was looked at.',
    note: 'The captures are not committed.',
    status: 'deviated',
    group: 'DEVIATED',
  });

  it.each<{ locale: LocaleCode; heading: string }>([
    { locale: 'en', heading: 'Differs from the story' },
    { locale: 'uk', heading: 'Відрізняється від story' },
  ])('stand under "$heading" without the other items', async ({ locale, heading }) => {
    await openMerged({
      locale,
      reasonList: [REASON],
      storyReview: prepareStoryReview([DEVIATED, prepareReviewItem({ id: 'B1' })]),
    });

    expect(getHeadingList()).toEqual([heading]);
    expect(screen.getByText('A2')).toBeVisible();
    expect(screen.getByText('The screen was looked at.')).toBeVisible();
    expect(screen.getByText('The captures are not committed.')).toBeVisible();
    expect(getReviewLinkList()).toEqual([REVIEW_URL]);
    expect(screen.queryByText('B1')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });
});

describe('what is wrong with the review', () => {
  const NOT_REVIEWED = 'The merged commit was not reviewed.';
  const ASKED = 'The review of the merged commit asked for changes.';
  const DATA_BROKEN = 'What the review says about the requirements cannot be read.';

  it.each<{ name: string; en: string; uk: string; item: Partial<MergedItemResponseDto> }>([
    {
      name: 'a merge without a review',
      en: NOT_REVIEWED,
      uk: 'Змерджений коміт не проходив рев’ю.',
      item: { reasonList: [PAST_REVIEW], headReview: null, storyReview: NO_REVIEW },
    },
    {
      name: 'a merge against the review',
      en: ASKED,
      uk: 'Рев’ю змердженого коміту попросило змін.',
      item: { reasonList: [PAST_REVIEW], headReview: CHANGES_REQUESTED },
    },
    {
      name: 'an unknown verdict',
      en: 'The verdict of the review cannot be read.',
      uk: 'Висновок рев’ю не вдалося прочитати.',
      item: {
        reasonList: [NOT_READABLE],
        headReview: { ...CHANGES_REQUESTED, state: 'NOT_READABLE' },
        storyReview: BROKEN_REVIEW,
      },
    },
    {
      name: 'broken data of a passed review',
      en: DATA_BROKEN,
      uk: 'Не вдалося прочитати, що рев’ю каже про вимоги.',
      item: { reasonList: [NOT_READABLE], storyReview: BROKEN_REVIEW },
    },
  ])('is a sentence for $name', async ({ en, uk, item }) => {
    const linkList = item.headReview === null ? [] : [REVIEW_URL];
    await openMerged(item);

    expect(screen.getByText(en)).toBeVisible();
    expect(getReviewLinkList()).toEqual(linkList);
    expect(getHeadingList()).toEqual([]);

    await openMerged({ ...item, locale: 'uk' });

    expect(screen.getByText(uk)).toBeVisible();
    expect(getReviewLinkList()).toEqual(linkList);
  });

  it('is two sentences and one link for both reasons', async () => {
    await openMerged({
      reasonList: [NOT_READABLE, PAST_REVIEW],
      headReview: CHANGES_REQUESTED,
      storyReview: BROKEN_REVIEW,
    });

    expect(getMainText()).toContain(`${DATA_BROKEN}${ASKED}Whole review on GitHub`);
    expect(getReviewLinkList()).toEqual([REVIEW_URL]);
  });
});

describe('a hidden character on the page of a merged pull request', () => {
  it.each<{ name: string; reasonList: Reason[] }>([
    { name: 'with a reason', reasonList: [PAST_REVIEW] },
    { name: 'without a reason', reasonList: [] },
  ])('is a mark in the title $name', async ({ reasonList }) => {
    await openMerged({ title: 'a\u202Eb', reasonList, locale: 'uk' });
    const mark = screen.getByText('U+202E');

    expect(mark.closest('[lang]')).toHaveAttribute('lang', 'en');
    expect(mark.closest('[lang]')?.textContent).toBe('aU+202Eb');
    expect(document.body.innerHTML).not.toContain('\u202E');
  });

  it.each<{ locale: LocaleCode; heading: string; notice: string }>([
    {
      locale: 'en',
      heading: 'Differs from the story: AU+200B2',
      notice: 'A user can notice it: cU+200Bd',
    },
    {
      locale: 'uk',
      heading: 'Відрізняється від story: AU+200B2',
      notice: 'Користувач це помітить: cU+200Bd',
    },
  ])('is a mark in the reasons and the changed specs in $locale', async (expected) => {
    await openMerged({
      locale: expected.locale,
      reasonList: [
        { code: 'DIFFERS_FROM_STORY', itemIdList: ['A\u200B2'] },
        { code: 'USER_CAN_NOTICE', capabilityList: ['c\u200Bd'] },
      ],
      changedSpecList: [{ capability: 'c\u200Bd', url: SPEC_URL }],
    });

    expect(getMainHeading()).toBe(expected.heading);
    expect(getMainText()).toContain(expected.notice);
    expect(screen.getByRole('link', { name: 'cU+200Bd' })).toHaveAttribute('href', SPEC_URL);
    expect(screen.getAllByText('U+200B')).toHaveLength(REASON_PLACE_COUNT);
  });

  it('is a mark in a question and in its heading', async () => {
    await openMerged(prepareQuestions([{ text: 'Q\u200B1', heading: 'In **a\u200Bb**' }]));

    expect(getHeadingList()).toEqual(['In **aU+200Bb**']);
    expect(screen.getByRole('listitem').textContent).toBe('QU+200B1Issue');
    expect(screen.getAllByText('U+200B')).toHaveLength(QUESTION_PLACE_COUNT);
    expect(screen.getByRole('button', { name: 'Issue QU+200B1' })).toBeVisible();
  });

  it('is a mark in each text of a deviated item', async () => {
    await openMerged({
      reasonList: [{ code: 'DIFFERS_FROM_STORY', itemIdList: [] }],
      storyReview: prepareStoryReview([
        prepareMarkedReviewItem({ status: 'deviated', group: 'DEVIATED' }),
      ]),
    });

    expect(screen.getAllByText('U+200B')).toHaveLength(MARKED_PLACE_COUNT);
    expect(screen.getByRole('link', { name: 'src/aU+200B.ts:4-9' })).toHaveAttribute(
      'href',
      PLACE_URL,
    );
    expect(getMain().innerHTML).not.toContain('\u200B');
  });
});
