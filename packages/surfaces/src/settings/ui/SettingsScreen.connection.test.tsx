import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { ConnectionResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { ERROR_500, NOT_READABLE } from '../../../test/api-problems';
import { prepareRepositoryTab } from '../../../test/open-repositories';
import { UNCHANGED_PREFERENCES } from '../../../test/preferences';
import {
  prepareConnectedRepository,
  prepareConnection,
  RECORDED_CONNECTION,
} from '../../../test/prepare-connection';
import { prepareRepository } from '../../../test/prepare-queue';
import {
  advanceTime,
  renderScreen,
  setVisibility,
  waitForConnection,
} from '../../../test/render-screen';
import { RepositoryServer } from '../../../test/repository-server';
import { QueueLink, SettingsLink } from '../../../test/screen-links';
import { SettingsScreen } from './SettingsScreen';

type FetchConnection = BackendApi['fetchConnection'];

const REFUSED = prepareConnection({ login: null, failureCode: 'TOKEN_REFUSED' });
const WHY_NOT_KNOWN = 'Docket sends nothing to GitHub just to try whether it can write.';
const WHY_NOT_KNOWN_UK =
  'Docket нічого не надсилає на GitHub лише для того, щоб перевірити, чи може писати.';
const API_SILENT = 'The API does not answer. The state of the connection is not known.';
const API_ERROR = 'The API answered with the error 500. The state of the connection is not known.';
const CHECK_AGAIN = 'Check again';
const CHECKING = 'Checking…';
const TIME_LIMIT_MS = 10_000;
const TWO_REQUESTS = 2;

const refuse = async (): Promise<never> => {
  throw new Error('no answer');
};

const answerWithError = async (): Promise<never> => {
  throw ERROR_500;
};

const answerNotReadable = async (): Promise<never> => {
  throw NOT_READABLE;
};

const waitForever = async (): Promise<never> => new Promise(() => undefined);

/** As the adapter does it when the API is silent. */
const failAfterTimeLimit = async (): Promise<never> =>
  new Promise((_resolve, reject) => {
    setTimeout(() => {
      reject(new Error('no answer in time'));
    }, TIME_LIMIT_MS);
  });

/** Ends every request that it holds with this answer, when the test says so. */
const prepareHeldAnswer = (answer: ConnectionResponseDto) => {
  const heldList: ((answer: ConnectionResponseDto) => void)[] = [];

  return {
    hold: async (): Promise<ConnectionResponseDto> =>
      new Promise((resolve) => {
        heldList.push(resolve);
      }),
    release: (): void => {
      heldList.forEach((resolve) => {
        resolve(answer);
      });
    },
  };
};

interface OpenOptions {
  locale?: LocaleCode;
  fetchRepositoryList?: BackendApi['fetchRepositoryList'];
}

const openWith = async (
  fetchConnection: FetchConnection,
  {
    locale = 'en',
    fetchRepositoryList = async () => ({
      isRecorded: false,
      repositoryList: [prepareRepository({ name: 'demo' })],
    }),
  }: OpenOptions = {},
) => {
  const port = vi.fn(fetchConnection);
  await renderScreen({
    locale,
    screenElement: (
      <SettingsScreen
        {...UNCHANGED_PREFERENCES}
        QueueLink={QueueLink}
        SettingsLink={SettingsLink}
        backendApi={{
          fetchConnection: port,
          fetchRepositoryList,
          addRepository: refuse,
          removeRepository: refuse,
        }}
      />
    ),
  });
  await waitForConnection();

  return port;
};

const openAnswer = async (answer: ConnectionResponseDto, locale: LocaleCode = 'en') =>
  openWith(async () => answer, { locale });

const getHeading = (): HTMLElement => screen.getByRole('heading', { name: 'GitHub' });

const getSection = (): HTMLElement => {
  const section = getHeading().closest('section');

  if (section === null) {
    throw new Error('The heading "GitHub" has no section');
  }

  return section;
};

/** What stands below the heading. */
const getTextList = (): (string | null)[] => {
  const [, ...contentList] = getSection().children;

  return contentList.map(({ textContent }) => textContent);
};

const getEntryList = (): string[] =>
  within(getSection())
    .queryAllByRole('listitem')
    .map(({ textContent }) => textContent);

/** What it says when it has no login, and its button. */
const getFailure = (): (string | null)[] => {
  const section = within(getSection());

  return [section.getByRole('status'), section.getByRole('button')].map(
    ({ textContent }) => textContent,
  );
};

const getButton = (name: string): HTMLElement => within(getSection()).getByRole('button', { name });

const clickWithFocus = (button: HTMLElement): void => {
  act(() => {
    button.focus();
  });
  fireEvent.click(button);
};

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-24T13:02:00Z') });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('a connection', () => {
  it.each<{ locale: LocaleCode; expected: string[]; entryList: string[] }>([
    {
      locale: 'en',
      expected: ['Connected as owner.', WHY_NOT_KNOWN],
      entryList: [
        'owner/demoRead: worksWrite: not known',
        'owner/otherRead: no accessWrite: no access',
      ],
    },
    {
      locale: 'uk',
      expected: ['Підключено як owner.', WHY_NOT_KNOWN_UK],
      entryList: [
        'owner/demoЧитання: працюєЗапис: невідомо',
        'owner/otherЧитання: немає доступуЗапис: немає доступу',
      ],
    },
  ])('names the login and each repository in $locale', async ({ locale, expected, entryList }) => {
    await openAnswer(
      prepareConnection({
        repositoryList: [
          prepareConnectedRepository(),
          prepareConnectedRepository({
            name: 'other',
            reading: 'NO_ACCESS',
            writing: 'NO_ACCESS',
          }),
        ],
      }),
      locale,
    );
    const [first, last] = expected;

    expect(getTextList()).toEqual([first, entryList.join(''), last]);
    expect(getEntryList()).toEqual(entryList);
    expect(within(getSection()).queryByRole('button')).not.toBeInTheDocument();
  });

  it.each<{ locale: LocaleCode; connected: string; entry: string }>([
    {
      locale: 'en',
      connected: 'Connected as owner.',
      entry: 'owner/demoRead: not knownWrite: no access',
    },
    {
      locale: 'uk',
      connected: 'Підключено як owner.',
      entry: 'owner/demoЧитання: невідомоЗапис: немає доступу',
    },
  ])('does not explain writing without a reason in $locale', async (testCase) => {
    const repository = prepareConnectedRepository({ reading: 'NOT_KNOWN', writing: 'NO_ACCESS' });
    await openAnswer(prepareConnection({ repositoryList: [repository] }), testCase.locale);

    expect(getTextList()).toEqual([testCase.connected, testCase.entry]);
  });

  it('without a repository has only the login', async () => {
    await openAnswer(prepareConnection());

    expect(getTextList()).toEqual(['Connected as owner.']);
  });

  it('marks a hidden character in a name and in the login, which are English text', async () => {
    const repositoryList = [prepareConnectedRepository({ name: 'de\u200Bmo' })];
    await openAnswer(prepareConnection({ login: 'ow\u200Bner', repositoryList }), 'uk');
    const markList = within(getSection()).getAllByText('U+200B');

    expect(markList.map((mark) => mark.closest('[lang="en"]')?.textContent)).toEqual([
      'owU+200Bner',
      'owner/deU+200Bmo',
    ]);
  });

  it('stands below the repositories and above the theme', async () => {
    await openAnswer(prepareConnection());
    const repositories = screen.getByRole('heading', { name: 'Repositories' });
    const theme = screen.getByRole('group', { name: 'Theme' });

    expect(repositories.compareDocumentPosition(getHeading())).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(getHeading().compareDocumentPosition(theme)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it.each<{ locale: LocaleCode; expected: string }>([
    { locale: 'en', expected: 'This is demo data: Docket uses no token.' },
    { locale: 'uk', expected: 'Це демодані: Docket не використовує токен.' },
  ])('is demo data with recorded data in $locale', async ({ locale, expected }) => {
    await openAnswer(RECORDED_CONNECTION, locale);

    expect(getTextList()).toEqual([expected]);
    expect(within(getSection()).queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('a connection that does not work', () => {
  it.each<{ locale: LocaleCode; expected: string; button: string }>([
    {
      locale: 'en',
      expected:
        'GitHub refused the token. Create a new one and put it into apps/api/.env, then restart Docket.',
      button: CHECK_AGAIN,
    },
    {
      locale: 'uk',
      expected:
        'GitHub відхилив токен. Створи новий і запиши його в apps/api/.env, а потім перезапусти Docket.',
      button: 'Перевірити ще раз',
    },
  ])('says where to put a new token in $locale', async ({ locale, expected, button }) => {
    await openAnswer(REFUSED, locale);

    expect(within(getSection()).getByRole('alert').textContent).toBe(expected);
    expect(screen.getByText('apps/api/.env').tagName).toBe('CODE');
    expect(getButton(button)).toBeVisible();
    expect(getEntryList()).toEqual([]);
    // The only field of the page is the one for a repository.
    expect(getSection()).not.toContainElement(screen.getByRole('textbox'));
  });

  it.each<{
    code: ConnectionResponseDto['failureCode'];
    /** The API itself fails in this way. */
    fail?: () => Promise<never>;
    en: string;
    uk: string;
  }>([
    {
      code: 'GITHUB_NOT_ANSWERING',
      en: 'GitHub does not answer. The state of the connection is not known.',
      uk: 'GitHub не відповідає. Стан підключення невідомий.',
    },
    {
      code: 'LIMIT_REACHED',
      en: 'The limit of requests to GitHub is reached. The state of the connection is not known.',
      uk: 'Ліміт запитів до GitHub вичерпано. Стан підключення невідомий.',
    },
    ...(['ACCESS_DENIED', 'CONFIG_NOT_READABLE', 'ANSWER_NOT_READABLE'] as const).map((code) => ({
      code,
      en: 'GitHub did not say whose token this is. The state of the connection is not known.',
      uk: 'GitHub не повідомив, чий це токен. Стан підключення невідомий.',
    })),
    {
      code: null,
      fail: refuse,
      en: API_SILENT,
      uk: 'API не відповідає. Стан підключення невідомий.',
    },
    {
      code: null,
      fail: answerWithError,
      en: API_ERROR,
      uk: 'API відповів помилкою 500. Стан підключення невідомий.',
    },
    {
      code: null,
      fail: answerNotReadable,
      en: 'The answer of the API cannot be read. The state of the connection is not known.',
      uk: 'Відповідь API не вдалося прочитати. Стан підключення невідомий.',
    },
  ])('says "$en" and has the button', async ({ code, fail, en, uk }) => {
    const answer = prepareConnection({ login: null, failureCode: code });
    const port = fail ?? (async () => answer);
    await openWith(port);

    expect(getFailure()).toEqual([en, CHECK_AGAIN]);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('owner/demo')).toBeVisible();

    cleanup();
    await openWith(port, { locale: 'uk' });

    expect(getFailure()).toEqual([uk, 'Перевірити ще раз']);
  });

  it('takes the place of an older answer, which is not known to be true any more', async () => {
    const fetchConnection = await openAnswer(prepareConnection());
    fetchConnection.mockImplementation(refuse);
    await setVisibility('hidden');
    await advanceTime({ minutes: 2 });
    await setVisibility('visible');

    expect(getFailure()).toEqual([API_SILENT, CHECK_AGAIN]);
  });
});

describe('a check after an error', () => {
  it('still says what went wrong until the answer', async () => {
    const fetchConnection = await openWith(answerWithError);
    fetchConnection.mockImplementation(waitForever);
    fireEvent.click(getButton(CHECK_AGAIN));
    await advanceTime();

    expect(fetchConnection).toHaveBeenCalledTimes(TWO_REQUESTS);
    expect(getFailure()).toEqual([API_ERROR, CHECKING]);
  });

  it('says it also when the user has left the page and is back', async () => {
    const server = new RepositoryServer(['demo']);
    server.fetchConnection.mockImplementation(answerWithError);
    const { openQueue, openSettings } = prepareRepositoryTab(server);
    await openSettings();
    await openQueue();
    server.fetchConnection.mockImplementation(waitForever);
    await openSettings();

    expect(server.fetchConnection).toHaveBeenCalledTimes(TWO_REQUESTS);
    expect(getFailure()).toEqual([API_ERROR, CHECKING]);
  });

  it('says what the last request failed with', async () => {
    const fetchConnection = await openWith(answerWithError);
    fetchConnection.mockImplementation(refuse);
    fireEvent.click(getButton(CHECK_AGAIN));
    await advanceTime();

    expect(getFailure()).toEqual([API_SILENT, CHECK_AGAIN]);
  });
});

/** A page without a login, after a double click on the button. The next answer has a login. */
const openHeldCheck = async (first: FetchConnection) => {
  const fetchConnection = await openWith(first);
  const { hold, release } = prepareHeldAnswer(prepareConnection());
  fetchConnection.mockImplementation(hold);
  const button = getButton(CHECK_AGAIN);
  clickWithFocus(button);
  fireEvent.click(button);
  await advanceTime();

  return { fetchConnection, release };
};

describe('the button', () => {
  it.each([
    { state: 'a refused token', first: async () => REFUSED },
    { state: 'an API that did not answer', first: refuse },
  ])('sends one request for each check after $state', async ({ first }) => {
    const { fetchConnection } = await openHeldCheck(first);
    fireEvent.click(getButton(CHECKING));
    await advanceTime();

    expect(fetchConnection).toHaveBeenCalledTimes(TWO_REQUESTS);
    expect(getButton(CHECKING)).toHaveFocus();
    expect(getButton(CHECKING)).toHaveAttribute('aria-disabled', 'true');
  });

  it.each([
    { state: 'a refused token', first: async () => REFUSED },
    { state: 'an API that did not answer', first: refuse },
  ])('is gone after a login, and the heading has the focus, after $state', async ({ first }) => {
    const { release } = await openHeldCheck(first);
    release();
    await advanceTime();

    expect(getTextList()).toEqual(['Connected as owner.']);
    expect(getHeading()).toHaveFocus();
  });

  it('says that it is checked, in Ukrainian', async () => {
    const fetchConnection = await openAnswer(REFUSED, 'uk');
    fetchConnection.mockImplementation(waitForever);
    fireEvent.click(getButton('Перевірити ще раз'));
    await advanceTime();

    expect(getButton('Перевіряється…')).toBeVisible();
  });

  it('stays with the focus when the check fails again', async () => {
    const fetchConnection = await openAnswer(REFUSED);
    fetchConnection.mockImplementation(refuse);
    clickWithFocus(getButton(CHECK_AGAIN));
    await advanceTime();

    expect(getFailure()).toEqual([API_SILENT, CHECK_AGAIN]);
    expect(getButton(CHECK_AGAIN)).toHaveFocus();
  });

  it('leaves the focus where the user has moved it', async () => {
    const fetchConnection = await openAnswer(REFUSED);
    fetchConnection.mockResolvedValue(prepareConnection());
    clickWithFocus(getButton(CHECK_AGAIN));
    const field = screen.getByRole('textbox');
    act(() => {
      field.focus();
    });
    await advanceTime();

    expect(getTextList()).toEqual(['Connected as owner.']);
    expect(field).toHaveFocus();
  });
});

describe('the first check', () => {
  it.each<{ locale: LocaleCode; expected: string; apiSilent: string }>([
    { locale: 'en', expected: 'Checking the connection', apiSilent: API_SILENT },
    {
      locale: 'uk',
      expected: 'Підключення перевіряється',
      apiSilent: 'API не відповідає. Стан підключення невідомий.',
    },
  ])('is a status next to a page that works, in $locale', async (testCase) => {
    await openWith(failAfterTimeLimit, { locale: testCase.locale });

    expect(within(getSection()).getByRole('status', { name: testCase.expected })).toBeVisible();
    expect(screen.getByText('owner/demo')).toBeVisible();
    expect(screen.getByRole('textbox')).toBeEnabled();
    screen.getAllByRole('radio').forEach((radio) => {
      expect(radio).toBeEnabled();
    });

    await advanceTime({ milliseconds: TIME_LIMIT_MS });

    expect(getSection().textContent).toContain(testCase.apiSilent);
  });

  it('waits for the list', async () => {
    const fetchConnection = await openWith(refuse, { fetchRepositoryList: waitForever });

    expect(screen.queryByRole('heading', { name: 'GitHub' })).not.toBeInTheDocument();
    expect(fetchConnection).not.toHaveBeenCalled();
  });
});

describe('the requests', () => {
  it('are one in ten minutes, and one more when the tab is back', async () => {
    const fetchConnection = await openAnswer(prepareConnection());
    await advanceTime({ minutes: 10 });

    expect(fetchConnection).toHaveBeenCalledOnce();

    await setVisibility('hidden');
    await setVisibility('visible');

    expect(fetchConnection).toHaveBeenCalledTimes(TWO_REQUESTS);
  });
});

const press = async (name: string, place: HTMLElement = document.body): Promise<void> => {
  fireEvent.click(within(place).getByRole('button', { name }));
  await advanceTime();
  await waitForConnection();
};

const add = async (name: string): Promise<void> => {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: `owner/${name}` } });
  await press('Add');
};

const remove = async (name: string): Promise<void> => {
  await press(`Remove owner/${name}`);
  await press('Remove', screen.getByRole('dialog'));
};

/** An API whose connection has the list of this moment, open on the settings. */
const openChangingSettings = async () => {
  const server = new RepositoryServer(['demo']);
  let askedList: string[] = [];
  server.fetchConnection.mockImplementation(async () => {
    askedList.push(server.nameList.join(' '));

    return prepareConnection({
      repositoryList: server.nameList.map((name) => prepareConnectedRepository({ name })),
    });
  });
  await prepareRepositoryTab(server).openSettings();

  return {
    /** The lists that the API had at the requests since the last look. */
    takeAskedList: (): string[] => {
      const takenList = askedList;
      askedList = [];

      return takenList;
    },
  };
};

const getNameList = (): (string | undefined)[] =>
  getEntryList().map((entry) => /^owner\/(?<name>.+)Read/u.exec(entry)?.groups?.['name']);

describe('a changed list', () => {
  it('has a connection of its own after an adding and after a removal', async () => {
    const { takeAskedList } = await openChangingSettings();

    expect(getNameList()).toEqual(['demo']);
    expect(takeAskedList()).toEqual(['demo']);

    await add('other');

    expect(getNameList()).toEqual(['demo', 'other']);
    expect(takeAskedList()).toContain('demo other');

    await remove('demo');

    expect(getNameList()).toEqual(['other']);
    expect(takeAskedList()).toContain('other');
  });

  it('is asked for again when it is the old one within a minute', async () => {
    const { takeAskedList } = await openChangingSettings();
    takeAskedList();
    await add('other');

    expect(takeAskedList()).toContain('demo other');

    await remove('other');

    expect(takeAskedList()).toContain('demo');
    expect(getNameList()).toEqual(['demo']);
  });
});
