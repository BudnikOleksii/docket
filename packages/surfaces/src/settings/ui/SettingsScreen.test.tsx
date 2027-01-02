import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type {
  CheckedRepositoryDto,
  RepositoryListResponseDto,
} from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { ERROR_500 } from '../../../test/api-problems';
import { UNCHANGED_PREFERENCES } from '../../../test/preferences';
import { fetchPlainConnection, RECORDED_CONNECTION } from '../../../test/prepare-connection';
import { prepareRepository } from '../../../test/prepare-queue';
import {
  advanceTime,
  renderScreen,
  setVisibility,
  waitForConnection,
} from '../../../test/render-screen';
import { getBarLinkList, QueueLink, SettingsLink } from '../../../test/screen-links';
import { SettingsScreen } from './SettingsScreen';

type FetchRepositoryList = BackendApi['fetchRepositoryList'];
type FailureCode = NonNullable<CheckedRepositoryDto['failure']>['code'];

const NOW = new Date('2026-12-24T13:02:00Z');
const LIMIT_ENDS_AT = '2026-12-24T13:40:00Z';
const TWO_MINUTES_AGO = '2026-12-24T13:00:00Z';
const FIVE_MINUTES_AGO = '2026-12-24T12:57:00Z';
const NO_ANSWER = 'The API does not answer.';
const TRY_AGAIN = 'Try again';
const EMPTY = 'Docket reads no repository yet.';
const TWO_REQUESTS = 2;
const BAR_LINK_LIST = [
  { name: 'Queue', href: '/', current: null },
  { name: 'Settings', href: '/settings', current: 'page' },
];

const prepareFailure = (code: FailureCode, limitEndsAt: string | null = null) => ({
  code,
  since: '2026-12-24T12:57:00Z',
  limitEndsAt,
});

const prepareList = (
  repositoryList: CheckedRepositoryDto[] = [prepareRepository({ name: 'demo' })],
  isRecorded = false,
): RepositoryListResponseDto => ({ isRecorded, repositoryList });

/** For a page on which nobody changes the list. */
const NEVER_CHANGE: Pick<BackendApi, 'addRepository' | 'removeRepository'> = {
  addRepository: async () => {
    throw new Error('nobody adds here');
  },
  removeRepository: async () => {
    throw new Error('nobody removes here');
  },
};

const openWith = async (
  fetchRepositoryList: FetchRepositoryList,
  locale: LocaleCode = 'en',
  fetchConnection = fetchPlainConnection,
) => {
  cleanup();
  await renderScreen({
    locale,
    screenElement: (
      <SettingsScreen
        {...UNCHANGED_PREFERENCES}
        QueueLink={QueueLink}
        SettingsLink={SettingsLink}
        backendApi={{ fetchRepositoryList, fetchConnection, ...NEVER_CHANGE }}
      />
    ),
  });
  await waitForConnection();
};

const openSettings = async (
  answer: RepositoryListResponseDto = prepareList(),
  locale: LocaleCode = 'en',
) => {
  const fetchRepositoryList = vi.fn<FetchRepositoryList>(async () => answer);
  await openWith(
    fetchRepositoryList,
    locale,
    answer.isRecorded ? async () => RECORDED_CONNECTION : fetchPlainConnection,
  );

  return fetchRepositoryList;
};

const openFailingSettings = async (error = new Error('no answer'), locale: LocaleCode = 'en') => {
  const fetchRepositoryList = vi.fn<FetchRepositoryList>(async () => {
    throw error;
  });
  await openWith(fetchRepositoryList, locale);

  return fetchRepositoryList;
};

/** Without the narrow space that some versions of ICU put before PM. */
const getText = (element: HTMLElement): string => element.textContent.replaceAll(/\s/gu, ' ');

const getEntryList = (): string[] =>
  within(screen.getByRole('main')).getAllByRole('listitem').map(getText);

const getAge = (): string => within(screen.getByRole('banner')).getByText(/^Updated/u).textContent;

const getHeadingList = (): string[] =>
  screen
    .getAllByRole('heading')
    .map(({ tagName, textContent }) => `${tagName.toLowerCase()} ${textContent}`);

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('the list', () => {
  it.each<{ locale: LocaleCode; headingList: string[]; expected: string[] }>([
    {
      locale: 'en',
      headingList: ['h1 Settings', 'h2 Repositories', 'h2 GitHub'],
      expected: [
        'owner/demoRead 2 minutes agoRemove',
        'owner/freshRead just nowRemove',
        'other/demoNot read yetRemove',
      ],
    },
    {
      locale: 'uk',
      headingList: ['h1 Налаштування', 'h2 Репозиторії', 'h2 GitHub'],
      expected: [
        'owner/demoПрочитано 2 хвилини томуПрибрати',
        'owner/freshПрочитано щойноПрибрати',
        'other/demoЩе не прочитаноПрибрати',
      ],
    },
  ])(
    'says when each was read, in the order of the answer, in $locale',
    async ({ locale, headingList, expected }) => {
      await openSettings(
        prepareList([
          prepareRepository({ name: 'demo' }),
          prepareRepository({ name: 'fresh', readAt: '2026-12-24T13:01:30Z' }),
          prepareRepository({ owner: 'other', name: 'demo', readAt: null }),
        ]),
        locale,
      );

      expect(getHeadingList()).toEqual(headingList);
      expect(getEntryList()).toEqual(expected);
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    },
  );

  it('says what is wrong with one and from when its data is', async () => {
    const failed = prepareRepository({
      name: 'demo',
      readAt: '2026-12-24T12:50:00Z',
      failure: prepareFailure('GITHUB_NOT_ANSWERING'),
    });
    await openSettings(prepareList([failed, prepareRepository({ name: 'other' })]));

    expect(getEntryList()).toEqual([
      'owner/demoRead 12 minutes agoRemoveGitHub does not answer. This is the data of December 24 at 2:50 PM.',
      'owner/otherRead 2 minutes agoRemove',
    ]);
  });

  it.each<{ locale: LocaleCode; expected: string }>([
    {
      locale: 'en',
      expected: 'owner/demoNot read yetRemoveThe afk.config.json of demo is missing or not valid.',
    },
    {
      locale: 'uk',
      expected:
        'owner/demoЩе не прочитаноПрибратиФайл afk.config.json у demo відсутній або неправильний.',
    },
  ])('gives no time without any data in $locale', async ({ locale, expected }) => {
    const repository = prepareRepository({
      name: 'demo',
      readAt: null,
      failure: prepareFailure('CONFIG_NOT_READABLE'),
    });
    await openSettings(prepareList([repository]), locale);

    expect(getEntryList()).toEqual([expected]);
  });

  it('has the sentence of the page of an item for each failure', async () => {
    const failureList = [
      prepareFailure('GITHUB_NOT_ANSWERING'),
      prepareFailure('TOKEN_REFUSED'),
      prepareFailure('LIMIT_REACHED', LIMIT_ENDS_AT),
      prepareFailure('ACCESS_DENIED'),
      prepareFailure('CONFIG_NOT_READABLE'),
      prepareFailure('ANSWER_NOT_READABLE'),
    ];
    await openSettings(
      prepareList(
        failureList.map((failure, index) =>
          prepareRepository({ name: `demo-${index}`, readAt: null, failure }),
        ),
      ),
    );

    expect(screen.getAllByRole('status').map(getText)).toEqual([
      'GitHub does not answer.',
      'GitHub refuses the token.',
      'The limit of requests to GitHub is reached until 3:40 PM.',
      'The token has no access to demo-3.',
      'The afk.config.json of demo-4 is missing or not valid.',
      'An answer of GitHub cannot be read.',
    ]);
  });

  it('marks a hidden character in a name, which is English text', async () => {
    await openSettings(prepareList([prepareRepository({ name: 'de\u200Bmo' })]), 'uk');
    const mark = screen.getByText('U+200B');

    expect(mark.closest('[lang]')).toHaveAttribute('lang', 'en');
    expect(mark.closest('[lang]')?.textContent).toBe('owner/deU+200Bmo');
    expect(within(screen.getByRole('main')).queryByRole('link')).not.toBeInTheDocument();
  });
});

describe('demo data', () => {
  it.each<{ locale: LocaleCode; note: string; liveModeNote: string; entry: string }>([
    {
      locale: 'en',
      note: 'This is demo data: Docket reads recorded files, not GitHub.',
      liveModeNote: 'Repositories can be added and removed only in the live mode.',
      entry: 'owner/supertoolRead 2 minutes ago',
    },
    {
      locale: 'uk',
      note: 'Це демодані: Docket читає записані файли, а не GitHub.',
      liveModeNote: 'Додавати й прибирати репозиторії можна лише в живому режимі.',
      entry: 'owner/supertoolПрочитано 2 хвилини тому',
    },
  ])('is named above the list in $locale', async ({ locale, note, liveModeNote, entry }) => {
    await openSettings(prepareList([prepareRepository()], true), locale);
    const list = within(screen.getByRole('main')).getByRole('list');

    expect(getEntryList()).toEqual([entry]);
    [note, liveModeNote].forEach((text) => {
      expect(screen.getByText(text).compareDocumentPosition(list)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    });
  });

  it('cannot be changed', async () => {
    await openSettings(prepareList([prepareRepository()], true));
    const main = within(screen.getByRole('main'));

    expect(main.queryByRole('textbox')).not.toBeInTheDocument();
    expect(main.queryByRole('button')).not.toBeInTheDocument();
  });

  it('is not named for the data of GitHub', async () => {
    await openSettings();

    expect(document.body.textContent).not.toMatch(/demo data|live mode/u);
  });
});

describe('the states', () => {
  it.each<{ locale: LocaleCode; heading: string; loading: string; empty: string }>([
    { locale: 'en', heading: 'Settings', loading: 'Loading the repositories', empty: EMPTY },
    {
      locale: 'uk',
      heading: 'Налаштування',
      loading: 'Репозиторії завантажуються',
      empty: 'Docket ще не читає жодного репозиторію.',
    },
  ])(
    'are a skeleton until the first answer in $locale',
    async ({ locale, heading, loading, empty }) => {
      await openWith(async () => new Promise<never>(() => undefined), locale);

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(heading);
      expect(screen.getByRole('status', { name: loading })).toBeVisible();
      expect(screen.queryByText(empty)).not.toBeInTheDocument();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(screen.queryByText(/Updated|Оновлено/u)).not.toBeInTheDocument();
    },
  );

  it.each<{ locale: LocaleCode; empty: string }>([
    { locale: 'en', empty: EMPTY },
    { locale: 'uk', empty: 'Docket ще не читає жодного репозиторію.' },
  ])('say that there is no repository in $locale', async ({ locale, empty }) => {
    await openSettings(prepareList([]), locale);

    expect(screen.getByText(empty)).toBeVisible();
    expect(screen.queryByText(/Updated|Оновлено/u)).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('have only the failure when the first answer fails', async () => {
    await openFailingSettings();

    expect(screen.getByRole('alert')).toHaveTextContent(NO_ANSWER);
    expect(screen.queryByText(EMPTY)).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add' })).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByText(/Updated/u)).not.toBeInTheDocument();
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
    await openFailingSettings(ERROR_500, locale);

    expect(screen.getByRole('alert').textContent).toBe(`${sentence}${button}`);

    const fetchRepositoryList = await openSettings(prepareList(), locale);
    fetchRepositoryList.mockRejectedValue(ERROR_500);
    await advanceTime({ minutes: 1 });

    expect(getText(screen.getByRole('status'))).toBe(`${sentence} ${time}${button}`);
    expect(screen.getByText('owner/demo')).toBeVisible();
  });

  it('offer another try when the first answer fails', async () => {
    const fetchRepositoryList = await openFailingSettings();
    fetchRepositoryList.mockResolvedValue(prepareList());
    fireEvent.click(screen.getByRole('button', { name: TRY_AGAIN }));
    await advanceTime();

    expect(getEntryList()).toEqual(['owner/demoRead 2 minutes agoRemove']);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keep the list below the message when a refresh fails, until the next answer', async () => {
    const fetchRepositoryList = await openSettings(
      prepareList([
        prepareRepository({ name: 'demo' }),
        prepareRepository({ name: 'older', readAt: FIVE_MINUTES_AGO }),
      ]),
    );
    fetchRepositoryList.mockRejectedValueOnce(new Error('no answer'));
    await advanceTime({ minutes: 1 });
    const message = screen.getByRole('status');

    expect(getText(message)).toBe(
      `The API does not answer. This is the data of December 24 at 2:57 PM.${TRY_AGAIN}`,
    );
    expect(message.compareDocumentPosition(screen.getByText('owner/older'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );

    await advanceTime({ minutes: 1 });

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('owner/older')).toBeVisible();
  });

  it('give no time after a failed refresh when nothing was read', async () => {
    const fetchRepositoryList = await openSettings(
      prepareList([prepareRepository({ name: 'demo', readAt: null })]),
    );
    fetchRepositoryList.mockRejectedValue(new Error('no answer'));
    await advanceTime({ minutes: 1 });

    expect(screen.getByRole('status').textContent).toBe(`${NO_ANSWER}${TRY_AGAIN}`);
    expect(getEntryList()).toEqual(['owner/demoNot read yetRemove']);
  });
});

describe('the links of the top bar', () => {
  it('mark the settings in both languages', async () => {
    await openSettings();

    expect(getBarLinkList()).toEqual(BAR_LINK_LIST);

    await openSettings(prepareList(), 'uk');

    expect(getBarLinkList()).toEqual([
      { name: 'Черга', href: '/', current: null },
      { name: 'Налаштування', href: '/settings', current: 'page' },
    ]);
  });

  it('are there while the list loads and when it fails', async () => {
    await openWith(async () => new Promise<never>(() => undefined));

    expect(getBarLinkList()).toEqual(BAR_LINK_LIST);

    await openFailingSettings();

    expect(getBarLinkList()).toEqual(BAR_LINK_LIST);
  });
});

describe('the age and the refresh', () => {
  const TWO_AGES = prepareList([
    prepareRepository({ name: 'demo', readAt: TWO_MINUTES_AGO }),
    prepareRepository({ name: 'older', readAt: FIVE_MINUTES_AGO }),
  ]);

  it.each<{ state: string; isFailing: boolean }>([
    { state: 'without a new reading', isFailing: false },
    { state: 'while the API does not answer', isFailing: true },
  ])('take the oldest data and grow $state', async ({ isFailing }) => {
    const fetchRepositoryList = await openSettings(TWO_AGES);

    expect(getAge()).toBe('Updated 5 minutes ago');

    if (isFailing) {
      fetchRepositoryList.mockRejectedValue(new Error('no answer'));
    }

    await advanceTime({ minutes: 3 });

    expect(getAge()).toBe('Updated 8 minutes ago');
    expect(getEntryList()).toEqual([
      'owner/demoRead 5 minutes agoRemove',
      'owner/olderRead 8 minutes agoRemove',
    ]);
  });

  it('ask once a minute and show the new answer', async () => {
    const fetchRepositoryList = await openSettings();
    fetchRepositoryList.mockResolvedValue(prepareList([prepareRepository({ name: 'new' })]));
    // With the millisecond of `waitForConnection` it is one less than a minute.
    await advanceTime({ milliseconds: 59_998 });

    expect(fetchRepositoryList).toHaveBeenCalledOnce();

    await advanceTime({ milliseconds: 1 });

    expect(fetchRepositoryList).toHaveBeenCalledTimes(TWO_REQUESTS);
    expect(screen.getByText('owner/new')).toBeVisible();
  });

  it('ask nothing while the tab is hidden, and at once when it is back', async () => {
    const fetchRepositoryList = await openSettings();
    await setVisibility('hidden');
    await advanceTime({ minutes: 10 });

    expect(fetchRepositoryList).toHaveBeenCalledOnce();

    await setVisibility('visible');

    expect(fetchRepositoryList).toHaveBeenCalledTimes(TWO_REQUESTS);
  });
});
