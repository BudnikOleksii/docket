import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { QueueResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

import type { OpenDays } from '../lib/open-days';

import { ERROR_500, NOT_READABLE } from '../../../test/api-problems';
import { ItemLink } from '../../../test/ItemLink';
import { NEVER_MARK } from '../../../test/open-item';
import {
  prepareAnswer,
  prepareDay,
  preparePullRequest,
  prepareRepository,
  prepareRow,
  prepareWaitingItem,
} from '../../../test/prepare-queue';
import { advanceTime, renderScreen, setVisibility } from '../../../test/render-screen';
import { getBarLinkList, QueueLink, SettingsLink } from '../../../test/screen-links';
import { prepareOpenDays } from '../lib/open-days';
import { QueueScreen } from './QueueScreen';

const NOW = new Date('2026-12-24T13:02:00Z');
const NO_ANSWER = 'The API does not answer.';
const LAST = -1;
const ONE_LINK = 1;
const TWO_REQUESTS = 2;
const TRY_AGAIN = 'Try again';
const ADD_REPOSITORY = 'Add a repository';
const NO_REPOSITORY = prepareAnswer({ repositoryList: [], dayList: [] });

const openQueue = async (
  answer: QueueResponseDto = prepareAnswer(),
  locale: LocaleCode = 'en',
  openDays: OpenDays = prepareOpenDays(),
) => {
  const fetchQueue = vi.fn<BackendApi['fetchQueue']>(async () => answer);
  await renderScreen({
    locale,
    screenElement: (
      <QueueScreen
        ItemLink={ItemLink}
        QueueLink={QueueLink}
        SettingsLink={SettingsLink}
        backendApi={{ fetchQueue, ...NEVER_MARK }}
        openDays={openDays}
      />
    ),
  });

  return fetchQueue;
};

const openFailingQueue = async (error = new Error('no answer'), locale: LocaleCode = 'en') => {
  const fetchQueue = vi.fn<BackendApi['fetchQueue']>(async () => {
    throw error;
  });
  await renderScreen({
    locale,
    screenElement: (
      <QueueScreen
        ItemLink={ItemLink}
        QueueLink={QueueLink}
        SettingsLink={SettingsLink}
        backendApi={{ fetchQueue, ...NEVER_MARK }}
        openDays={prepareOpenDays()}
      />
    ),
  });

  return fetchQueue;
};

/** Without the narrow space that some versions of ICU put before PM. */
const getText = (element: HTMLElement): string => element.textContent.replaceAll(/\s/gu, ' ');

/** What the page says after the API answered the second request with the status 500. */
const openWithFailedRefresh = async (
  answer: QueueResponseDto,
  locale: LocaleCode,
): Promise<string> => {
  const fetchQueue = await openQueue(answer, locale);
  fetchQueue.mockRejectedValue(ERROR_500);
  await advanceTime({ minutes: 1 });

  return getText(screen.getByRole('status'));
};

const getDayNameList = () =>
  screen.getAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent);

const getHeadingList = () =>
  screen
    .getAllByRole('heading')
    .map(({ tagName, textContent }) => `${tagName.toLowerCase()} ${textContent}`);

const getMainHeading = () => screen.getByRole('heading', { level: 1 }).textContent;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('the days', () => {
  const dayList = ['2026-12-24', '2026-12-23', '2026-12-22'].map((date) =>
    prepareDay({ date, rowList: [prepareRow({ number: 1 })] }),
  );

  it.each<{ locale: LocaleCode; expected: string[] }>([
    { locale: 'en', expected: ['Today, December 24', 'Yesterday, December 23', 'December 22'] },
    { locale: 'uk', expected: ['Сьогодні, 24 грудня', 'Учора, 23 грудня', '22 грудня'] },
  ])('have names in the language $locale', async ({ locale, expected }) => {
    await openQueue(prepareAnswer({ dayList }), locale);

    expect(getDayNameList()).toEqual(expected);
  });

  it('are dates when the data is old', async () => {
    vi.setSystemTime('2026-12-30T12:00:00Z');
    await openQueue(prepareAnswer({ dayList }));

    expect(getDayNameList()).toEqual(['December 24', 'December 23', 'December 22']);
  });

  it('say how many pull requests were merged', async () => {
    const day = prepareDay({
      rowList: [prepareRow({ number: 1 }), prepareRow({ number: 2 })],
      quietList: [preparePullRequest({ number: 3 }), preparePullRequest({ number: 4 })],
    });
    await openQueue(prepareAnswer({ dayList: [day] }));

    expect(screen.getByText('4 merged')).toBeVisible();
  });

  it('are asked for in the time zone of the browser', async () => {
    const fetchQueue = await openQueue();

    expect(fetchQueue).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ timeZone: 'Europe/Kyiv' }),
    );
  });

  it('offer only what is built', async () => {
    const reason = {
      code: 'QUESTION_NOT_ANSWERED',
      questionCount: 10,
      tickedCount: 2,
      firstQuestion: 'Ok?',
    } as const;
    const day = prepareDay({
      rowList: [{ ...prepareRow({ number: 1 }), reasonList: [reason] }, prepareRow({ number: 3 })],
      quietList: [preparePullRequest({ number: 2 })],
    });
    await openQueue(prepareAnswer({ dayList: [day] }));

    expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual([
      'Seen',
      '1 quiet merge',
    ]);
    expect(screen.getByRole('button', { name: 'Seen: #3' })).toBeVisible();
    expect(screen.getByText('2 / 10')).toBeVisible();
    expect(document.body.textContent).not.toMatch(/Issue/u);
  });

  it('name the repository of each pull request when there are two', async () => {
    const day = prepareDay({
      rowList: [prepareRow({ number: 12, name: 'docket' })],
      quietList: [preparePullRequest({ number: 7 })],
    });
    const { repositoryList } = prepareAnswer();
    await openQueue(
      prepareAnswer({
        repositoryList: [...repositoryList, prepareRepository({ name: 'docket' })],
        dayList: [day],
      }),
    );

    expect(screen.getByText('docket #12')).toBeVisible();
    expect(screen.getByText('supertool #7')).toBeInTheDocument();
  });
});

describe('the quiet line', () => {
  it.each([
    { count: 1, expected: '1 тихий мердж' },
    { count: 2, expected: '2 тихі мерджі' },
    { count: 5, expected: '5 тихих мерджів' },
    { count: 21, expected: '21 тихий мердж' },
    { count: 26, expected: '26 тихих мерджів' },
  ])('counts $count merges in Ukrainian', async ({ count, expected }) => {
    const quietList = Array.from({ length: count }, (_value, index) =>
      preparePullRequest({ number: index }),
    );
    await openQueue(prepareAnswer({ dayList: [prepareDay({ quietList })] }), 'uk');

    expect(screen.getByRole('button').textContent).toBe(expected);
  });

  it('is closed at first and opens into links with English titles', async () => {
    const quietList = [preparePullRequest({ number: 222 }), preparePullRequest({ number: 224 })];
    await openQueue(prepareAnswer({ dayList: [prepareDay({ quietList })] }), 'uk');

    expect(within(screen.getByRole('main')).queryByRole('link')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button'));
    const linkList = within(screen.getByRole('list')).getAllByRole('link');
    const [firstLink] = linkList;

    expect(linkList.map(({ textContent }) => textContent)).toEqual([
      'feat: change 222',
      'feat: change 224',
    ]);
    expect(firstLink).toHaveAttribute('href', '/owner/supertool/222');
    expect(screen.getByText('feat: change 222')).toHaveAttribute('lang', 'en');
  });

  it('is as the user left it when the queue is shown again', async () => {
    const answer = prepareAnswer({
      dayList: ['2026-12-24', '2026-12-23'].map((date) =>
        prepareDay({ date, quietList: [preparePullRequest()] }),
      ),
    });
    const openDays = prepareOpenDays();
    const reopenQueue = async () => {
      cleanup();
      await openQueue(answer, 'en', openDays);

      return screen.getAllByRole('button').map((button) => button.getAttribute('aria-expanded'));
    };

    expect(await reopenQueue()).toEqual(['false', 'false']);

    fireEvent.click(screen.getAllByRole('button').at(LAST) as HTMLElement);
    expect(await reopenQueue()).toEqual(['false', 'true']);

    fireEvent.click(screen.getAllByRole('button').at(LAST) as HTMLElement);
    expect(await reopenQueue()).toEqual(['false', 'false']);
  });

  it('is missing on a day without quiet merges', async () => {
    await openQueue();

    expect(screen.queryByRole('button', { name: /quiet/u })).not.toBeInTheDocument();
  });
});

describe('the states', () => {
  it('are a skeleton without an age until the first answer', async () => {
    const backendApi = {
      ...NEVER_MARK,
      fetchQueue: async () => new Promise<never>(() => undefined),
    };
    await renderScreen({
      screenElement: (
        <QueueScreen
          ItemLink={ItemLink}
          QueueLink={QueueLink}
          SettingsLink={SettingsLink}
          backendApi={backendApi}
          openDays={prepareOpenDays()}
        />
      ),
    });

    expect(screen.getByRole('status', { name: 'Loading the queue' })).toBeVisible();
    expect(screen.queryByText(/Updated/u)).not.toBeInTheDocument();
  });

  it('name the checked repositories when nothing was merged', async () => {
    await openQueue(
      prepareAnswer({
        repositoryList: ['supertool', 'docket'].map((name) => prepareRepository({ name })),
        dayList: [],
      }),
    );

    expect(
      screen.getByRole('heading', { name: 'Nothing was merged in the last seven days' }),
    ).toBeVisible();
    expect(screen.getByText('Checked 2 minutes ago in supertool and docket.')).toBeVisible();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it.each<{ locale: LocaleCode; heading: string; text: string; link: string }>([
    {
      locale: 'en',
      heading: 'No repository yet',
      text: 'Docket reads repositories that have an afk.config.json.',
      link: 'Add a repository',
    },
    {
      locale: 'uk',
      heading: 'Ще немає репозиторію',
      text: 'Docket читає репозиторії, у яких є afk.config.json.',
      link: 'Додати репозиторій',
    },
  ])(
    'claim nothing without a repository and lead to the settings in $locale',
    async ({ locale, heading, text, link }) => {
      await openQueue(NO_REPOSITORY, locale);
      const main = within(screen.getByRole('main'));

      expect(main.getAllByRole('heading').map(({ textContent }) => textContent)).toEqual([heading]);
      expect(main.getByRole('heading', { level: 1 })).toBeVisible();
      expect(main.getByRole('link', { name: link })).toHaveAttribute('href', '/settings');
      expect(screen.getByRole('main').textContent).toBe(`${heading}${text}${link}`);
      expect(screen.queryByText(/Updated|Оновлено/u)).not.toBeInTheDocument();
    },
  );

  it('keep the way to the settings below the message when a refresh fails', async () => {
    const fetchQueue = await openQueue(NO_REPOSITORY);
    fetchQueue.mockRejectedValue(new Error('no answer'));
    await advanceTime({ minutes: 1 });
    const link = screen.getByRole('link', { name: ADD_REPOSITORY });

    expect(screen.getByRole('status')).toHaveTextContent(`${NO_ANSWER}${TRY_AGAIN}`);
    expect(screen.getByRole('status').compareDocumentPosition(link)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(
      screen.getByText('Docket reads repositories that have an afk.config.json.'),
    ).toBeVisible();
  });

  it('have the queue as soon as there is a repository', async () => {
    const fetchQueue = await openQueue(NO_REPOSITORY);
    fetchQueue.mockResolvedValue(
      prepareAnswer({ repositoryList: [prepareRepository({ name: 'demo' })], dayList: [] }),
    );
    await advanceTime({ minutes: 1 });

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Nothing waits for you');
    expect(screen.queryByRole('link', { name: ADD_REPOSITORY })).not.toBeInTheDocument();
  });

  it('offer another try when the first answer fails', async () => {
    const fetchQueue = await openFailingQueue();

    expect(screen.getByRole('alert')).toHaveTextContent(NO_ANSWER);
    expect(screen.queryByText(/Updated|Nothing was merged/u)).not.toBeInTheDocument();

    fetchQueue.mockResolvedValue(prepareAnswer());
    fireEvent.click(screen.getByRole('button', { name: TRY_AGAIN }));
    await advanceTime();

    expect(screen.getByRole('link', { name: 'Merged past the review' })).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keep the old rows below the message when a refresh fails', async () => {
    const fetchQueue = await openQueue();
    fetchQueue.mockRejectedValue(new Error('no answer'));
    await advanceTime({ minutes: 1 });

    const message = screen.getByRole('status');
    const row = screen.getByRole('link', { name: 'Merged past the review' });

    expect(message).toHaveTextContent(
      'The API does not answer. This is the data of December 24 at 3:00 PM.',
    );
    expect(within(message).getByRole('button')).toHaveTextContent(TRY_AGAIN);
    expect(message.compareDocumentPosition(row)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('drop the message about a failed refresh with the next answer', async () => {
    const fetchQueue = await openQueue();
    fetchQueue.mockRejectedValueOnce(new Error('no answer'));
    await advanceTime({ minutes: 1 });

    expect(screen.getByRole('status')).toBeVisible();

    await advanceTime({ minutes: 1 });

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Merged past the review' })).toBeVisible();
  });
});

describe('an error of the API', () => {
  it.each<{ locale: LocaleCode; text: string }>([
    { locale: 'en', text: 'The API answered with the error 500.Try again' },
    { locale: 'uk', text: 'API відповів помилкою 500.Спробувати ще раз' },
  ])('of the first answer is told in $locale', async ({ locale, text }) => {
    await openFailingQueue(ERROR_500, locale);

    expect(screen.getByRole('alert').textContent).toBe(text);
  });

  it.each<{ name: string; answer: QueueResponseDto; en: string; uk: string }>([
    {
      name: 'with rows',
      answer: prepareAnswer(),
      en: 'The API answered with the error 500. This is the data of December 24 at 3:00 PM.Try again',
      uk: 'API відповів помилкою 500. Дані станом на 24 грудня о 15:00.Спробувати ще раз',
    },
    {
      name: 'without a repository',
      answer: NO_REPOSITORY,
      en: 'The API answered with the error 500.Try again',
      uk: 'API відповів помилкою 500.Спробувати ще раз',
    },
    {
      name: 'without any time',
      answer: prepareAnswer({
        repositoryList: [prepareRepository({ name: 'docket', readAt: null })],
        dayList: [],
      }),
      en: 'The API answered with the error 500.Try again',
      uk: 'API відповів помилкою 500.Спробувати ще раз',
    },
  ])('of a refresh is told $name', async ({ answer, en, uk }) => {
    expect(await openWithFailedRefresh(answer, 'en')).toBe(en);
    cleanup();
    expect(await openWithFailedRefresh(answer, 'uk')).toBe(uk);
  });

  it('keeps the old rows, also when an answer cannot be read', async () => {
    const fetchQueue = await openQueue();
    fetchQueue.mockRejectedValue(NOT_READABLE);
    await advanceTime({ minutes: 1 });

    expect(getText(screen.getByRole('status'))).toBe(
      `The answer of the API cannot be read. This is the data of December 24 at 3:00 PM.${TRY_AGAIN}`,
    );
    expect(screen.getByRole('link', { name: 'Merged past the review' })).toBeVisible();
  });
});

describe('the links of the top bar', () => {
  const LINK_LIST = [
    { name: 'Queue', href: '/', current: 'page' },
    { name: 'Settings', href: '/settings', current: null },
  ];

  it('mark the queue in both languages', async () => {
    await openQueue();

    expect(getBarLinkList()).toEqual(LINK_LIST);
    cleanup();

    await openQueue(prepareAnswer(), 'uk');

    expect(getBarLinkList()).toEqual([
      { name: 'Черга', href: '/', current: 'page' },
      { name: 'Налаштування', href: '/settings', current: null },
    ]);
  });

  it('are there while the queue loads and when it fails', async () => {
    const fetchQueue = vi.fn<BackendApi['fetchQueue']>(
      async () => new Promise<never>(() => undefined),
    );
    await renderScreen({
      screenElement: (
        <QueueScreen
          ItemLink={ItemLink}
          QueueLink={QueueLink}
          SettingsLink={SettingsLink}
          backendApi={{ ...NEVER_MARK, fetchQueue }}
          openDays={prepareOpenDays()}
        />
      ),
    });

    expect(getBarLinkList()).toEqual(LINK_LIST);
    cleanup();

    await openFailingQueue();

    expect(screen.getByRole('alert')).toBeVisible();
    expect(getBarLinkList()).toEqual(LINK_LIST);
  });
});

describe('a repository that was never read', () => {
  const NEVER_READ = prepareRepository({ name: 'docket', readAt: null });
  const NOTHING_MERGED = 'Nothing was merged in the last seven days';

  it.each<{ locale: LocaleCode; notRead: string; checked: string }>([
    {
      locale: 'en',
      notRead: 'Not read yet: docket.',
      checked: 'Checked 2 minutes ago in supertool.',
    },
    {
      locale: 'uk',
      notRead: 'Ще не прочитано: docket.',
      checked: 'Перевірено 2 хвилини тому в supertool.',
    },
  ])('is not named as checked in the language $locale', async ({ locale, notRead, checked }) => {
    await openQueue(
      prepareAnswer({ repositoryList: [prepareRepository(), NEVER_READ], dayList: [] }),
      locale,
    );

    expect(screen.getByText(notRead)).toBeVisible();
    expect(screen.getByText(checked)).toBeVisible();
  });

  it('claims nothing about merges when it is the only one', async () => {
    await openQueue(prepareAnswer({ repositoryList: [NEVER_READ], dayList: [] }));

    expect(screen.getByText('Not read yet: docket.')).toBeVisible();
    expect(screen.queryByText(NOTHING_MERGED)).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Checked|Updated/u);
  });

  it('stands above the rows and does not count for the age', async () => {
    const repositoryList = [prepareRepository({ readAt: '2026-12-24T12:57:00Z' }), NEVER_READ];
    await openQueue(prepareAnswer({ repositoryList }));
    const line = screen.getByText('Not read yet: docket.');
    const day = screen.getByRole('heading', { name: 'Today, December 24' });

    expect(line.compareDocumentPosition(day)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getByText('Updated 5 minutes ago')).toBeVisible();
  });

  it('is absent when every repository was read', async () => {
    await openQueue();

    expect(screen.queryByText(/Not read yet/u)).not.toBeInTheDocument();
  });

  it('leaves a failed refresh without a time', async () => {
    const fetchQueue = await openQueue(
      prepareAnswer({ repositoryList: [NEVER_READ], dayList: [] }),
    );
    fetchQueue.mockRejectedValue(new Error('no answer'));
    await advanceTime({ minutes: 1 });

    expect(screen.getByText('Not read yet: docket.')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent(`${NO_ANSWER}${TRY_AGAIN}`);
  });
});

describe('the age and the refresh', () => {
  it.each<{ locale: LocaleCode; expected: string }>([
    { locale: 'en', expected: 'Updated 5 minutes ago' },
    { locale: 'uk', expected: 'Оновлено 5 хвилин тому' },
  ])('show the oldest data in the language $locale', async ({ locale, expected }) => {
    const repositoryList = ['2026-12-24T13:00:00Z', '2026-12-24T12:57:00Z'].map((readAt, index) =>
      prepareRepository({ name: `repository-${index}`, readAt }),
    );
    await openQueue(prepareAnswer({ repositoryList }), locale);

    expect(within(screen.getByRole('banner')).getByText(expected)).toBeVisible();
  });

  it('call data of less than a minute "just now"', async () => {
    await openQueue(
      prepareAnswer({
        repositoryList: [prepareRepository({ readAt: '2026-12-24T13:01:30Z' })],
      }),
    );

    expect(screen.getByText('Updated just now')).toBeVisible();
  });

  it('let the age grow while the API does not answer', async () => {
    const fetchQueue = await openQueue();
    fetchQueue.mockRejectedValue(new Error('no answer'));

    expect(screen.getByText('Updated 2 minutes ago')).toBeVisible();

    await advanceTime({ minutes: 3 });

    expect(screen.getByText('Updated 5 minutes ago')).toBeVisible();
  });

  it('ask once a minute and show the new answer', async () => {
    const fetchQueue = await openQueue();
    const newDay = prepareDay({ rowList: [prepareRow({ number: 132 })] });
    fetchQueue.mockResolvedValue(prepareAnswer({ dayList: [newDay] }));
    await advanceTime({ milliseconds: 59_999 });

    expect(fetchQueue).toHaveBeenCalledOnce();

    await advanceTime({ milliseconds: 1 });

    expect(fetchQueue).toHaveBeenCalledTimes(TWO_REQUESTS);
    expect(screen.getByText('#132')).toBeVisible();
  });

  it('ask nothing while the tab is hidden, and at once when it is back', async () => {
    const fetchQueue = await openQueue();
    await setVisibility('hidden');
    await advanceTime({ minutes: 10 });

    expect(fetchQueue).toHaveBeenCalledOnce();

    await setVisibility('visible');

    expect(fetchQueue).toHaveBeenCalledTimes(TWO_REQUESTS);
  });
});

describe('what waits', () => {
  it.each([
    { count: 1, en: '1 waits for you', uk: '1 чекає на тебе' },
    { count: 2, en: '2 wait for you', uk: '2 чекають на тебе' },
    { count: 5, en: '5 wait for you', uk: '5 чекають на тебе' },
  ])('has the number $count in the main heading', async ({ count, en, uk }) => {
    const waitingList = Array.from({ length: count }, (_value, number) =>
      prepareWaitingItem({ number }),
    );
    await openQueue(prepareAnswer({ waitingList }));

    expect(getMainHeading()).toBe(en);
    cleanup();

    await openQueue(prepareAnswer({ waitingList }), 'uk');
    expect(getMainHeading()).toBe(uk);
  });

  it('stands above the merged ones, in the order of the answer', async () => {
    const waitingList = [
      prepareWaitingItem({ number: 12, name: 'docket' }),
      prepareWaitingItem({ number: 7, waitingSince: '2026-12-24T10:22:00Z' }),
    ];
    const repositoryList = [prepareRepository(), prepareRepository({ name: 'docket' })];
    await openQueue(prepareAnswer({ waitingList, repositoryList }));
    const [cardList] = screen.getAllByRole('list');

    expect(getHeadingList()).toEqual([
      'h1 2 wait for you',
      'h2 Merged without you',
      'h3 Today, December 24',
    ]);
    expect(
      within(cardList as HTMLElement)
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent),
    ).toEqual([
      'docket #12Question to answerfeat: waits 129 min',
      'supertool #7Question to answerfeat: waits 72 h 40 min',
    ]);
    expect(cardList?.compareDocumentPosition(screen.getByText('Merged without you'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(screen.queryByText(/Checked/u)).not.toBeInTheDocument();
  });

  it('offers no action but the link', async () => {
    await openQueue(prepareAnswer({ waitingList: [prepareWaitingItem()], dayList: [] }));

    expect(within(screen.getByRole('main')).getAllByRole('link')).toHaveLength(ONE_LINK);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it.each<{ locale: LocaleCode; heading: string }>([
    { locale: 'en', heading: 'h1 Queue' },
    { locale: 'uk', heading: 'h1 Черга' },
  ])('is not counted before the first answer in the language $locale', async (expected) => {
    const backendApi = {
      ...NEVER_MARK,
      fetchQueue: async () => new Promise<never>(() => undefined),
    };
    await renderScreen({
      locale: expected.locale,
      screenElement: (
        <QueueScreen
          ItemLink={ItemLink}
          QueueLink={QueueLink}
          SettingsLink={SettingsLink}
          backendApi={backendApi}
          openDays={prepareOpenDays()}
        />
      ),
    });

    expect(getHeadingList()).toEqual([expected.heading]);
  });

  it('is not counted when the first answer failed', async () => {
    await openFailingQueue();

    expect(getHeadingList()).toEqual(['h1 Queue']);
  });
});

describe('nothing that waits', () => {
  const FAILURE = {
    code: 'GITHUB_NOT_ANSWERING',
    since: '2026-12-24T13:00:00Z',
    limitEndsAt: null,
  } as const;
  const NOT_KNOWN = 'What waits for you is not known';

  it.each<{ locale: LocaleCode; heading: string; checked: string }>([
    {
      locale: 'en',
      heading: 'Nothing waits for you',
      checked: 'Checked 2 minutes ago in supertool and docket.',
    },
    {
      locale: 'uk',
      heading: 'Нічого не чекає на тебе',
      checked: 'Перевірено 2 хвилини тому в supertool і docket.',
    },
  ])('is said with the check in the language $locale', async ({ locale, heading, checked }) => {
    const repositoryList = ['supertool', 'docket'].map((name) => prepareRepository({ name }));
    await openQueue(prepareAnswer({ repositoryList }), locale);
    const day = screen.getByRole('heading', { level: 3 });

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(heading);
    expect(screen.getByText(checked).compareDocumentPosition(day)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it.each<{ locale: LocaleCode; heading: string; failed: string }>([
    { locale: 'en', heading: NOT_KNOWN, failed: 'Could not be read: docket.' },
    {
      locale: 'uk',
      heading: 'Невідомо, що чекає на тебе',
      failed: 'Не вдалося прочитати: docket.',
    },
  ])('is not said after a failure in $locale', async ({ locale, heading, failed }) => {
    const repositoryList = [
      prepareRepository(),
      prepareRepository({ name: 'docket', failure: FAILURE }),
    ];
    await openQueue(prepareAnswer({ repositoryList }), locale);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(heading);
    expect(screen.getByText(failed)).toBeVisible();
    expect(screen.queryByText(/Checked|Перевірено/u)).not.toBeInTheDocument();
  });

  it.each([{ failure: null }, { failure: FAILURE }])(
    'is not said when a repository was never read, with $failure',
    async ({ failure }) => {
      const neverRead = prepareRepository({ name: 'docket', readAt: null, failure });
      await openQueue(prepareAnswer({ repositoryList: [prepareRepository(), neverRead] }));

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(NOT_KNOWN);
      expect(screen.getByText('Not read yet: docket.')).toBeVisible();
      expect(screen.queryByText(/Could not be read/u)).not.toBeInTheDocument();
    },
  );

  it('does not matter while something waits', async () => {
    const repositoryList = [
      prepareRepository(),
      prepareRepository({ name: 'docket', failure: FAILURE }),
    ];
    await openQueue(prepareAnswer({ repositoryList, waitingList: [prepareWaitingItem()] }));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('1 waits for you');
    expect(screen.queryByText(/Could not be read/u)).not.toBeInTheDocument();
  });
});
