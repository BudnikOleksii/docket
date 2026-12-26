import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { OpenIssueResponseDto } from '@docket/core/src/api-contract/types.gen';

import {
  getMainHeading,
  getMainText,
  getSectionHeadingList,
  openItem,
} from '../../../test/open-item';
import { prepareAgentComment, prepareOpenIssue } from '../../../test/prepare-item';
import { prepareRepository } from '../../../test/prepare-queue';

const TITLE = 'The import screen reads well on a phone';
const PULL_REQUEST_TITLE = 'fix(features): make the import screen read well on a phone';
const ISSUE_URL = 'https://github.com/owner/supertool/issues/230';
const ONCE = 1;
const MARKED_PLACE_COUNT = 4;
const WAITING_SINCE = '2026-12-24T12:41:38Z';
const STOPPED: Partial<OpenIssueResponseDto> = {
  reason: { code: 'AGENT_STOPPED', itemIdList: ['A2'], reportSentence: 'It waits.' },
  waitingSince: WAITING_SINCE,
};
const DEVIATION = {
  id: 'A2',
  text: 'Look at `a.md` in **both** themes.',
  reason: 'A2 is met with two differences.\n\n1. The first.\n2. The second.',
};
const NOTHING_FOUND_LIST: { locale: LocaleCode; sentence: string; link: string }[] = [
  {
    locale: 'en',
    sentence: 'Docket found no open deviation and no report or question of an agent.',
    link: 'Issue on GitHub',
  },
  {
    locale: 'uk',
    sentence: 'Docket не знайшов ні відкритого відхилення, ні звіту чи питання агента.',
    link: 'Issue на GitHub',
  },
];

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-24T13:02:00Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the head of an open issue', () => {
  it.each<{ locale: LocaleCode; heading: string; since: string; link: string }>([
    {
      locale: 'en',
      heading: 'The agent stopped: A2 differs from the story',
      since: 'Waits since December 24 at 2:41 PM',
      link: 'Open on GitHub',
    },
    {
      locale: 'uk',
      heading: 'Агент зупинився: A2 відрізняється від story',
      since: 'Чекає з 24 грудня о 14:41',
      link: 'Відкрити на GitHub',
    },
  ])('has the reason, the time and the links in $locale', async ({ locale, ...expected }) => {
    await openItem(
      prepareOpenIssue({ ...STOPPED, pullRequest: { number: 231, title: PULL_REQUEST_TITLE } }),
      locale,
    );

    expect(getMainHeading()).toBe(expected.heading);
    expect(screen.getByText(TITLE)).toHaveAttribute('lang', 'en');
    expect(getMainText()).toContain(
      `supertool #230${expected.since}Pull request #231 ${PULL_REQUEST_TITLE}${expected.link}`,
    );
    expect(screen.getByRole('link', { name: 'Pull request #231' })).toHaveAttribute(
      'href',
      '/owner/supertool/231',
    );
    expect(screen.getByText(PULL_REQUEST_TITLE)).toHaveAttribute('lang', 'en');
    expect(screen.getByRole('link', { name: expected.link })).toHaveAttribute('href', ISSUE_URL);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(document.querySelector('form')).toBeNull();
  });

  it('has only the title without a reason and without a pull request', async () => {
    await openItem(prepareOpenIssue());

    expect(getMainHeading()).toBe(TITLE);
    expect(screen.getAllByText(TITLE)).toHaveLength(ONCE);
    expect(getMainText()).not.toContain('Waits since');
    expect(getMainText()).not.toContain('Pull request');
  });

  it('stands below what is wrong with the repository', async () => {
    const repository = prepareRepository({
      readAt: '2026-12-24T12:50:00Z',
      failure: {
        code: 'GITHUB_NOT_ANSWERING',
        since: '2026-12-24T12:57:00Z',
        limitEndsAt: null,
      },
    });
    await openItem(prepareOpenIssue({ ...STOPPED, repository }));
    const message = screen.getByRole('status');

    expect(message).toHaveTextContent(
      'GitHub does not answer. This is the data of December 24 at 2:50 PM.',
    );
    expect(message.compareDocumentPosition(screen.getByText(TITLE))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });
});

describe('the open deviations', () => {
  it.each<{ locale: LocaleCode; heading: string; label: string; says: string }>([
    {
      locale: 'en',
      heading: 'What the story asked for',
      label: 'Reason of the agent',
      says: 'What the agent says',
    },
    {
      locale: 'uk',
      heading: 'Що просила story',
      label: 'Пояснення агента',
      says: 'Що каже агент',
    },
  ])(
    'have a line and a reason of Markdown in $locale',
    async ({ locale, heading, label, says }) => {
      await openItem(
        prepareOpenIssue({
          ...STOPPED,
          deviationList: [DEVIATION],
          agentComment: prepareAgentComment(),
        }),
        locale,
      );

      expect(getSectionHeadingList()).toEqual([heading, says]);
      expect(getMainText()).toContain(
        `${heading}A2Look at a.md in both themes.${label}A2 is met with two differences.The first.The second.${says}`,
      );
      expect(screen.getByText('a.md').tagName).toBe('CODE');
      expect(screen.getByText('The second.').closest('ol')).toBeVisible();
    },
  );

  it('mark only the texts of GitHub as English', async () => {
    await openItem(prepareOpenIssue({ ...STOPPED, deviationList: [DEVIATION] }), 'uk');

    expect(screen.getByText('a.md').closest('[lang]')).toHaveAttribute('lang', 'en');
    expect(screen.getByText('The first.').closest('[lang]')).toHaveAttribute('lang', 'en');
    expect(screen.getByText('Пояснення агента').closest('[lang]')).toBeNull();
    expect(screen.getByText('Що просила story').closest('[lang]')).toBeNull();
  });

  it.each<{ locale: LocaleCode; sentence: string; link: string }>([
    {
      locale: 'en',
      sentence: 'Docket does not know the text of this requirement.',
      link: 'Issue on GitHub',
    },
    {
      locale: 'uk',
      sentence: 'Docket не знає тексту цієї вимоги.',
      link: 'Issue на GitHub',
    },
  ])('say "$sentence" when a text is not known', async ({ locale, sentence, link }) => {
    await openItem(
      prepareOpenIssue({
        ...STOPPED,
        deviationList: [
          { id: 'A1', text: null, reason: 'Why A1.' },
          { id: 'B1', text: 'The text of B1.', reason: 'Why B1.' },
        ],
      }),
      locale,
    );

    expect(getMainText()).toContain(`A1${sentence}${link}`);
    expect(getMainText()).toContain('B1The text of B1.');
    expect(screen.getAllByText(sentence)).toHaveLength(ONCE);
    expect(screen.getByText(sentence).closest('[lang]')).toBeNull();
    expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', ISSUE_URL);
    expect(screen.getByText('Why A1.')).toBeVisible();
    expect(screen.getByText('Why B1.')).toBeVisible();
  });

  it('are shown without a reason to wait and without a comment', async () => {
    await openItem(prepareOpenIssue({ deviationList: [DEVIATION] }));

    expect(getSectionHeadingList()).toEqual(['What the story asked for']);
    expect(getMainText()).not.toContain('Docket found no');
  });

  it('have no heading when there is none', async () => {
    await openItem(prepareOpenIssue({ ...STOPPED, agentComment: prepareAgentComment() }));

    expect(getSectionHeadingList()).toEqual(['What the agent says']);
    expect(getMainText()).not.toContain('Docket found no');
  });
});

describe('an open issue for which nothing was found', () => {
  it.each(NOTHING_FOUND_LIST)(
    'says so with a link to GitHub in $locale',
    async ({ locale, sentence, link }) => {
      await openItem(
        prepareOpenIssue({
          reason: { code: 'AGENT_STOPPED', itemIdList: [], reportSentence: null },
          waitingSince: WAITING_SINCE,
        }),
        locale,
      );

      expect(screen.getByText(sentence)).toBeVisible();
      expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', ISSUE_URL);
      expect(getSectionHeadingList()).toEqual([]);
    },
  );

  it.each(NOTHING_FOUND_LIST)(
    'says the same without a reason in $locale',
    async ({ locale, sentence, link }) => {
      await openItem(prepareOpenIssue(), locale);

      expect(screen.getByText(sentence)).toBeVisible();
      expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', ISSUE_URL);
    },
  );
});

describe('a hidden character on the page of an open issue', () => {
  it.each<{ name: string; reason: OpenIssueResponseDto['reason'] }>([
    { name: 'with a reason', reason: { code: 'QUESTION_TO_ANSWER' } },
    { name: 'without a reason', reason: null },
  ])('is a mark in both titles $name', async ({ reason }) => {
    await openItem(
      prepareOpenIssue({
        title: 'a\u202Eb',
        reason,
        pullRequest: { number: 231, title: 'c\u202Ed' },
      }),
      'uk',
    );
    const titleList = screen.getAllByText('U+202E').map((mark) => mark.closest('[lang]'));

    expect(titleList.map((title) => title?.textContent)).toEqual(['aU+202Eb', 'cU+202Ed']);
    expect(titleList.map((title) => title?.getAttribute('lang'))).toEqual(['en', 'en']);
    expect(document.body.innerHTML).not.toContain('\u202E');
  });

  it.each<{ locale: LocaleCode; heading: string }>([
    { locale: 'en', heading: 'The agent stopped: AU+200B2 differs from the story' },
    { locale: 'uk', heading: 'Агент зупинився: AU+200B2 відрізняється від story' },
  ])('is a mark in the reason "$heading"', async ({ locale, heading }) => {
    await openItem(
      prepareOpenIssue({
        reason: { code: 'AGENT_STOPPED', itemIdList: ['A\u200B2'], reportSentence: null },
        waitingSince: WAITING_SINCE,
      }),
      locale,
    );

    expect(getMainHeading()).toBe(heading);
    expect(screen.getByText('U+200B')).toBeVisible();
  });

  it('is a mark in a deviation and in the title of the pull request', async () => {
    await openItem(
      prepareOpenIssue({
        pullRequest: { number: 231, title: 'title\u200B' },
        deviationList: [{ id: 'A\u200B2', text: '**text\u200B**', reason: '- why\u200B' }],
      }),
    );

    expect(getMainText()).toContain('titleU+200B');
    expect(getMainText()).toContain('AU+200B2**textU+200B**Reason of the agent- whyU+200B');
    expect(screen.getAllByText('U+200B')).toHaveLength(MARKED_PLACE_COUNT);
    expect(document.body.innerHTML).not.toContain('\u200B');
  });
});
