import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { ItemResponseDto } from '@docket/core/src/api-contract/types.gen';

import {
  getMainHeading,
  getMainText,
  getSectionHeadingList,
  openItem,
} from '../../../test/open-item';
import {
  COMMENT_URL,
  prepareAgentComment,
  prepareItem,
  prepareOpenIssue,
  prepareReviewItem,
  prepareStoryReview,
} from '../../../test/prepare-item';

const FIRST = 0;
const HEADING = 'What the agent says';
const REPORT =
  'It waits for `A2`.\n\nOptions:\n\n- **One:** a\n- **Two:** b\n- **Three:** c\n\nThe end.';
const RISKY_GROUP = 'Code 1 file, 1 line';
const REQUIREMENTS = 'Requirements of the story';
const WAITING_SINCE = '2026-12-24T12:41:38Z';
const STOPPED: ItemResponseDto['reason'] = {
  code: 'AGENT_STOPPED',
  itemIdList: ['A2'],
  reportSentence: 'It waits.',
};
const QUESTION: ItemResponseDto['reason'] = { code: 'QUESTION_TO_ANSWER' };

const getSection = () => {
  const section = screen.getByRole('heading', { name: HEADING }).closest('section');

  return within(section ?? document.body);
};

const prepareStoppedPull = (item: Partial<ItemResponseDto>) =>
  prepareItem({
    storyReview: prepareStoryReview([
      prepareReviewItem({ id: 'A2', status: 'unclear', group: 'OPEN' }),
    ]),
    agentComment: prepareAgentComment(REPORT),
    ...item,
  });

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-24T13:02:00Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the comment of the agent on the page of an issue', () => {
  it.each<{ locale: LocaleCode; asked: string; heading: string; time: string; link: string }>([
    {
      locale: 'en',
      asked: 'What the story asked for',
      heading: HEADING,
      time: 'December 24 at 2:41 PM',
      link: 'Comment on GitHub',
    },
    {
      locale: 'uk',
      asked: 'Що просила story',
      heading: 'Що каже агент',
      time: '24 грудня о 14:41',
      link: 'Коментар на GitHub',
    },
  ])('is the whole report below the deviations in $locale', async ({ locale, ...expected }) => {
    await openItem(
      prepareOpenIssue({
        reason: STOPPED,
        waitingSince: WAITING_SINCE,
        deviationList: [{ id: 'A2', text: 'A text.', reason: 'Why.' }],
        agentComment: prepareAgentComment(REPORT),
      }),
      locale,
    );

    expect(getSectionHeadingList()).toEqual([expected.asked, expected.heading]);
    expect(getMainText()).toContain(
      `${expected.heading}${expected.time}${expected.link}It waits for A2.`,
    );
    expect(getMainText()).toMatch(/One: aTwo: bThree: cThe end\.(?:Your answer|Твоя відповідь)/u);
    expect(screen.getByText('The end.').closest('[lang]')).toHaveAttribute('lang', 'en');
    expect(screen.getByRole('link', { name: expected.link })).toHaveAttribute('href', COMMENT_URL);
  });

  it('is the question of an issue that needs input', async () => {
    await openItem(
      prepareOpenIssue({
        reason: QUESTION,
        waitingSince: WAITING_SINCE,
        agentComment: prepareAgentComment('Which one?\n\nA or B?'),
      }),
    );

    expect(getMainHeading()).toBe('Question to answer');
    expect(getSectionHeadingList()).toEqual([HEADING]);
    expect(getMainText()).toMatch(
      /December 24 at 2:41 PMComment on GitHubWhich one\?A or B\?Your answer/u,
    );
    expect(screen.getByRole('link', { name: 'Comment on GitHub' })).toHaveAttribute(
      'href',
      COMMENT_URL,
    );
  });

  it('has its headings below the one of the section', async () => {
    await openItem(
      prepareOpenIssue({ agentComment: prepareAgentComment('# State\n\na\n\n## CI\n\nb') }),
    );

    expect(screen.getByRole('heading', { level: 2, name: HEADING })).toBeVisible();
    expect(screen.getByRole('heading', { level: 3, name: 'State' })).toBeVisible();
    expect(screen.getByRole('heading', { level: 4, name: 'CI' })).toBeVisible();
  });

  it('shows nothing dangerous', async () => {
    await openItem(
      prepareOpenIssue({
        agentComment: prepareAgentComment(
          '<img src=x onerror=alert(1)> **bold** [click](javascript:alert(1))',
        ),
      }),
      'uk',
    );
    const bold = screen.getByText('bold');

    expect(bold.tagName).toBe('STRONG');
    expect(bold.closest('[lang]')).toHaveTextContent(
      '<img src=x onerror=alert(1)> bold [click](javascript:alert(1))',
    );
    expect(bold.closest('[lang]')).toHaveAttribute('lang', 'en');
    expect(bold.closest('[lang]')?.querySelector('a, img')).toBeNull();
    expect(document.querySelector('img')).toBeNull();
  });
});

describe('the comment of the agent on the page of an open pull request', () => {
  it.each([
    { name: 'a report', reason: STOPPED },
    { name: 'a question', reason: QUESTION },
  ])('stands above every other section as $name', async ({ reason }) => {
    await openItem(prepareStoppedPull({ reason }));
    const section = getSection();

    expect(getSectionHeadingList()).toEqual([HEADING, RISKY_GROUP, REQUIREMENTS]);
    expect(section.getByText('The end.')).toBeVisible();
    expect(section.getByText(/^December 24 at 2:41\sPM$/u)).toBeVisible();
    expect(section.getByRole('link', { name: 'Comment on GitHub' })).toHaveAttribute(
      'href',
      COMMENT_URL,
    );
  });

  it('is missing without a comment', async () => {
    await openItem(prepareStoppedPull({ agentComment: null }));

    expect(getSectionHeadingList()).toEqual([RISKY_GROUP, REQUIREMENTS]);
  });
});

describe('a hidden character in the comment of the agent', () => {
  const LINE_LIST = [
    '**State** \u26A0\uFE0F \u{1F469}\u200D\u{1F4BB}',
    '',
    '- one\u200B',
    '- a\u200Db',
  ];
  const comment = prepareAgentComment(LINE_LIST.join('\r\n'));

  it.each([
    { page: 'an open issue', answer: prepareOpenIssue({ agentComment: comment }) },
    { page: 'an open pull request', answer: prepareItem({ agentComment: comment }) },
  ])('shows it as it is written on the page of $page', async ({ answer }) => {
    await openItem(answer);
    const markList = getSection().getAllByText(/^U\+[\dA-F]{4}$/u);
    const text = markList[FIRST]?.closest('[lang]');

    expect(markList.map(({ textContent }) => textContent)).toEqual(['U+200B', 'U+200D']);
    expect(text?.textContent).toBe(
      LINE_LIST.join('\n').replace('e\u200B', 'eU+200B').replace('a\u200Db', 'aU+200Db'),
    );
    expect(text?.querySelector('strong, ul')).toBeNull();
  });
});
