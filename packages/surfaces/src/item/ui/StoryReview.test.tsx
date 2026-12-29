import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { ItemResponseDto, ReviewItemDto } from '@docket/core/src/api-contract/types.gen';
import { prepareAnswerDrafts } from '@docket/features/src/item-answer/lib/answer-drafts';

import { ItemLink } from '../../../test/ItemLink';
import { NEVER_MARK, neverApprove, neverComment, neverCreateIssue } from '../../../test/open-item';
import {
  MARKED_PLACE_COUNT,
  PLACE_URL,
  prepareItem,
  prepareMarkedReviewItem,
  prepareProof,
  prepareReviewItem,
  prepareStoryReview,
  REVIEW_URL,
} from '../../../test/prepare-item';
import { renderScreen } from '../../../test/render-screen';
import { QueueLink, SettingsLink } from '../../../test/screen-links';
import { ItemScreen } from './ItemScreen';

const HTML_TEXT = '<img src=x onerror=alert(1)> **bold** &amp;';
const CUT_TEXT = 'The name has its own row, and nothing is cut off or scrolls…';
const RISKY_GROUP = 'Code 1 file, 1 line';
const RISKY_GROUP_UK = 'Код 1 файл, 1 рядок';
const WHOLE_REVIEW = 'Whole review on GitHub';
const NOT_READABLE = 'What the review says about the requirements cannot be read.';
const ID_PATTERN = /^[ABC]\d+$/u;
const LINK_IN_BOTH_PARTS = 2;
const REPORT = prepareProof('REPORT');
const CLAIM: Partial<ReviewItemDto> = { group: 'CLAIM', isClaim: true, proofList: [REPORT] };
const DEVIATION_REASON: ItemResponseDto['reason'] = {
  code: 'DEVIATION_TO_ACCEPT',
  itemIdList: ['B2'],
};
const BROKEN_REVIEW: ItemResponseDto['storyReview'] = {
  state: 'NOT_READABLE',
  url: REVIEW_URL,
  itemList: [],
};

interface OpenOptions extends Partial<ItemResponseDto> {
  locale?: LocaleCode;
}

const openItem = async ({ locale = 'en', ...item }: OpenOptions) => {
  cleanup();
  await renderScreen({
    locale,
    screenElement: (
      <ItemScreen
        ItemLink={ItemLink}
        QueueLink={QueueLink}
        SettingsLink={SettingsLink}
        backendApi={{
          fetchItem: async () => prepareItem(item),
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
};

const openList = async (itemList: ReviewItemDto[], options: OpenOptions = {}) =>
  openItem({ storyReview: prepareStoryReview(itemList), ...options });

const checkIsShown = (element: HTMLElement): boolean => element.closest('[hidden]') === null;

const getVisibleIdList = () =>
  screen
    .queryAllByText(ID_PATTERN)
    .filter(checkIsShown)
    .map(({ textContent }) => textContent);

const getHeadingList = () =>
  screen.queryAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent);

const getListItem = (id: string): HTMLElement => {
  const listItem = screen.getByText(id).closest('li');

  if (listItem === null) {
    throw new Error(`${id} is not in a list`);
  }

  return listItem;
};

/** The ids and the headings of the page from top to bottom. */
const getOutline = () =>
  [...screen.getByRole('main').querySelectorAll('h2, li > span, button')]
    .map(({ textContent }) => textContent)
    .filter((text, index, textList) => textList.indexOf(text) === index);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-24T13:02:00Z') });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('an item of the review', () => {
  it.each<{ status: ReviewItemDto['status']; en: string; uk: string }>([
    { status: 'done', en: 'Done', uk: 'Виконано' },
    { status: 'partial', en: 'Partly done', uk: 'Виконано частково' },
    { status: 'missing', en: 'Missing', uk: 'Не виконано' },
    { status: 'unclear', en: 'Unclear', uk: 'Незрозуміло' },
    { status: 'deviated', en: 'Deviation', uk: 'Відхилення' },
    { status: 'not-a-requirement', en: 'Not a requirement', uk: 'Не вимога' },
  ])('has the status "$en" and "$uk"', async ({ status, en, uk }) => {
    const item = prepareReviewItem({ status, group: 'OPEN' });
    await openList([item]);

    expect(within(getListItem('B1')).getByText(en)).toBeVisible();

    await openList([item], { locale: 'uk' });

    expect(within(getListItem('B1')).getByText(uk)).toBeVisible();
  });

  it.each<{ locale: LocaleCode; claim: string; done: string }>([
    { locale: 'en', claim: 'Claim', done: 'Done' },
    { locale: 'uk', claim: 'Твердження', done: 'Виконано' },
  ])('says "$claim" in the place of a proof', async ({ locale, claim, done }) => {
    await openList(
      [prepareReviewItem({ id: 'A3', ...CLAIM }), prepareReviewItem({ group: 'OPEN' })],
      { locale },
    );
    const claimed = within(getListItem('A3'));
    const proven = within(getListItem('B1'));

    expect(claimed.getByText(claim)).toBeVisible();
    expect(claimed.queryByRole('link')).not.toBeInTheDocument();
    expect(proven.getByRole('link', { name: 'src/a.ts:4-9' })).toHaveAttribute('href', PLACE_URL);
    expect(proven.queryByText(claim)).not.toBeInTheDocument();
    expect(claimed.getByText(done).className).not.toBe(proven.getByText(done).className);
  });

  it.each<{ locale: LocaleCode; claim: string; proofTextList: string[] }>([
    {
      locale: 'en',
      claim: 'Claim',
      proofTextList: ['Shown by CI', 'In the diff', 'Reported by the author', 'see the PR body'],
    },
    {
      locale: 'uk',
      claim: 'Твердження',
      proofTextList: ['Показує CI', 'Видно в diff', 'Зі слів автора', 'see the PR body'],
    },
  ])('names its proofs in the language $locale', async ({ locale, claim, proofTextList }) => {
    const proofList = [
      prepareProof('CI'),
      prepareProof('DIFF'),
      REPORT,
      prepareProof('OTHER', 'see the PR body'),
    ];
    await openList([prepareReviewItem({ group: 'OPEN', proofList })], { locale });
    const item = within(getListItem('B1'));

    expect(item.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(
      proofTextList,
    );
    expect(item.queryByText(claim)).not.toBeInTheDocument();
    expect(item.queryByRole('link')).not.toBeInTheDocument();
  });

  it('can be unclear and a claim', async () => {
    await openList([prepareReviewItem({ ...CLAIM, status: 'unclear', group: 'OPEN' })]);
    const item = within(getListItem('B1'));

    expect(item.getByText('Unclear')).toBeVisible();
    expect(item.getByText('Claim')).toBeVisible();
  });

  it('has only its status and its note without a proof', async () => {
    await openList([
      prepareReviewItem({
        id: 'A2',
        text: 'Text',
        status: 'deviated',
        group: 'DEVIATED',
        note: 'Note',
        proofList: [],
      }),
    ]);

    expect(getListItem('A2').textContent).toBe('A2TextNoteDeviation');
  });

  it('shows the same proof twice when the review names it twice', async () => {
    const reportError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { proofList } = prepareReviewItem();
    await openList([prepareReviewItem({ group: 'OPEN', proofList: [...proofList, ...proofList] })]);

    expect(within(getListItem('B1')).getAllByRole('link')).toHaveLength(
      [...proofList, ...proofList].length,
    );
    expect(reportError).not.toHaveBeenCalled();
  });

  it('shows a cut text as the review has it', async () => {
    await openList([prepareReviewItem({ group: 'OPEN', text: CUT_TEXT })]);

    expect(screen.getByText(CUT_TEXT)).toBeVisible();
    expect(screen.getByRole('link', { name: WHOLE_REVIEW })).toHaveAttribute('href', REVIEW_URL);
  });

  it('shows HTML exactly as it is and marks it as English', async () => {
    await openList(
      [
        prepareReviewItem({
          group: 'OPEN',
          text: HTML_TEXT,
          note: HTML_TEXT,
          proofList: [prepareProof('OTHER', HTML_TEXT)],
        }),
      ],
      { locale: 'uk' },
    );
    const textList = within(getListItem('B1')).getAllByText(HTML_TEXT);

    expect(textList.map(({ lang }) => lang)).toEqual(['en', 'en', 'en']);
    expect(document.querySelector('img')).toBeNull();
  });
});

describe('the list of the requirements', () => {
  it('shows what is open and folds the rest, in the order of the answer', async () => {
    await openList([
      prepareReviewItem({ id: 'A2', status: 'deviated', group: 'DEVIATED' }),
      prepareReviewItem({ id: 'B2', status: 'missing', group: 'OPEN' }),
      prepareReviewItem({ id: 'B1', status: 'partial', group: 'OPEN' }),
      prepareReviewItem({ id: 'A3', ...CLAIM }),
      prepareReviewItem({ id: 'B4' }),
      prepareReviewItem({ id: 'A1', status: 'not-a-requirement' }),
    ]);

    expect(getHeadingList()).toEqual([RISKY_GROUP, 'Requirements of the story']);
    expect(screen.getByRole('link', { name: WHOLE_REVIEW })).toHaveAttribute('href', REVIEW_URL);
    expect(getVisibleIdList()).toEqual(['A2', 'B2', 'B1', 'A3']);

    fireEvent.click(screen.getByRole('button', { name: '2 items without open points' }));

    expect(getVisibleIdList()).toEqual(['A2', 'B2', 'B1', 'A3', 'B4', 'A1']);
  });

  it.each<{ idList: string[]; en: string; uk: string }>([
    {
      idList: ['B1'],
      en: '1 item without open points',
      uk: '1 пункт без відкритих питань',
    },
    {
      idList: ['B1', 'B2', 'B3'],
      en: '3 items without open points',
      uk: '3 пункти без відкритих питань',
    },
    {
      idList: ['B1', 'B2', 'B3', 'B4', 'B5'],
      en: '5 items without open points',
      uk: '5 пунктів без відкритих питань',
    },
  ])('is only the line "$en" and "$uk"', async ({ idList, en, uk }) => {
    const itemList = idList.map((id) => prepareReviewItem({ id }));
    await openList(itemList);

    expect(getVisibleIdList()).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: en }));

    expect(getVisibleIdList()).toEqual(idList);

    await openList(itemList, { locale: 'uk' });

    expect(screen.getByRole('button', { name: uk })).toBeVisible();
  });

  it('has no line about a rest when there is none', async () => {
    await openList([prepareReviewItem({ status: 'unclear', group: 'OPEN' })]);

    expect(getVisibleIdList()).toEqual(['B1']);
    expect(screen.queryByText(/without open points/u)).not.toBeInTheDocument();
  });
});

describe('the place of the list', () => {
  const DEVIATED = { status: 'deviated', group: 'DEVIATED' } as const;

  it.each<{ locale: LocaleCode; outlineList: string[]; link: string }>([
    {
      locale: 'en',
      outlineList: [
        'Differs from the story',
        'B2',
        'A1',
        RISKY_GROUP,
        'Requirements of the story',
        'B1',
        '1 item without open points',
        'B3',
      ],
      link: WHOLE_REVIEW,
    },
    {
      locale: 'uk',
      outlineList: [
        'Відрізняється від story',
        'B2',
        'A1',
        RISKY_GROUP_UK,
        'Вимоги story',
        'B1',
        '1 пункт без відкритих питань',
        'B3',
      ],
      link: 'Усе рев’ю на GitHub',
    },
  ])(
    'puts every deviated item above the risky lines when one waits: $locale',
    async ({ locale, outlineList, link }) => {
      await openList(
        [
          prepareReviewItem({ id: 'B2', ...DEVIATED }),
          prepareReviewItem({ id: 'A1', ...DEVIATED }),
          prepareReviewItem({ id: 'B1', status: 'unclear', group: 'OPEN' }),
          prepareReviewItem({ id: 'B3' }),
        ],
        { locale, reason: DEVIATION_REASON },
      );

      expect(getOutline().filter((text) => outlineList.includes(text))).toEqual(outlineList);
      expect(screen.getAllByRole('link', { name: link })).toHaveLength(LINK_IN_BOTH_PARTS);
      expect(getVisibleIdList()).toEqual(['B2', 'A1', 'B1']);
    },
  );

  it('is below the risky lines with another reason, the deviated item first', async () => {
    await openList([
      prepareReviewItem({ id: 'A1', ...DEVIATED }),
      prepareReviewItem({ id: 'B1', status: 'unclear', group: 'OPEN' }),
    ]);

    expect(getHeadingList()).toEqual([RISKY_GROUP, 'Requirements of the story']);
    expect(getVisibleIdList()).toEqual(['A1', 'B1']);
  });

  it('is only above the risky lines when every item is deviated', async () => {
    await openList([prepareReviewItem({ id: 'B2', ...DEVIATED })], { reason: DEVIATION_REASON });

    expect(getHeadingList()).toEqual(['Differs from the story', RISKY_GROUP]);
  });
});

describe('a page without a list', () => {
  it.each<{ name: string; item: Partial<ItemResponseDto> }>([
    { name: 'the review has no story', item: {} },
    { name: 'the review has no item', item: { storyReview: prepareStoryReview([]) } },
    {
      name: 'the head has no review',
      item: { headReview: null, storyReview: { state: 'NO_REVIEW', url: null, itemList: [] } },
    },
  ])('has no heading and no link when $name', async ({ item }) => {
    await openItem(item);

    expect(getHeadingList()).toEqual([RISKY_GROUP]);
    expect(getVisibleIdList()).toEqual([]);
    expect(screen.queryByRole('link', { name: WHOLE_REVIEW })).not.toBeInTheDocument();
    expect(screen.queryByText(NOT_READABLE)).not.toBeInTheDocument();
    expect(screen.queryAllByText('This commit is not reviewed yet')).toHaveLength(
      Number(item.headReview === null),
    );
  });

  it.each<{ locale: LocaleCode; sentence: string; link: string; group: string }>([
    { locale: 'en', sentence: NOT_READABLE, link: WHOLE_REVIEW, group: RISKY_GROUP },
    {
      locale: 'uk',
      sentence: 'Не вдалося прочитати, що рев’ю каже про вимоги.',
      link: 'Усе рев’ю на GitHub',
      group: RISKY_GROUP_UK,
    },
  ])('says "$sentence" below the risky lines', async ({ locale, sentence, link, group }) => {
    await openItem({ locale, storyReview: BROKEN_REVIEW });
    const lines = screen.getByRole('heading', { name: group });

    expect(lines.compareDocumentPosition(screen.getByText(sentence))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', REVIEW_URL);
    expect(getHeadingList()).toEqual([group]);
    expect(getVisibleIdList()).toEqual([]);
  });

  it('says it above the risky lines when a deviation waits', async () => {
    await openItem({
      reason: { code: 'DEVIATION_TO_ACCEPT', itemIdList: [] },
      storyReview: BROKEN_REVIEW,
    });
    const lines = screen.getByRole('heading', { name: RISKY_GROUP });

    expect(lines.compareDocumentPosition(screen.getByText(NOT_READABLE))).toBe(
      Node.DOCUMENT_POSITION_PRECEDING,
    );
    expect(screen.getByRole('link', { name: WHOLE_REVIEW })).toHaveAttribute('href', REVIEW_URL);
  });
});

describe('a hidden character in an item', () => {
  it('is a mark in each of its texts, and the place keeps its address', async () => {
    await openList([prepareMarkedReviewItem({ group: 'OPEN' })]);

    expect(screen.getAllByText('U+200B')).toHaveLength(MARKED_PLACE_COUNT);
    expect(screen.getByRole('link', { name: 'src/aU+200B.ts:4-9' })).toHaveAttribute(
      'href',
      PLACE_URL,
    );
    expect(screen.getByRole('main').innerHTML).not.toContain('\u200B');
  });
});
