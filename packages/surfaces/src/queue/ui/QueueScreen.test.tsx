import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { QueueResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

import {
  advanceTime,
  prepareAnswer,
  prepareDay,
  preparePullRequest,
  prepareRepository,
  prepareRow,
  renderQueue,
} from '../../../test/render-queue';
import { QueueScreen } from './QueueScreen';

const NOW = new Date('2026-12-24T13:02:00Z');
const NO_ANSWER = 'The API does not answer.';
const ONE_LINK = 1;
const TWO_REQUESTS = 2;
const TWO_HEADINGS = 2;
const TRY_AGAIN = 'Try again';

const setVisibility = async (visibility: DocumentVisibilityState): Promise<void> => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(visibility);
  document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
  await advanceTime();
};

const openQueue = async (answer: QueueResponseDto = prepareAnswer(), locale: LocaleCode = 'en') => {
  const fetchQueue = vi.fn<BackendApi['fetchQueue']>(async () => answer);
  await renderQueue({ locale, screenElement: <QueueScreen backendApi={{ fetchQueue }} /> });

  return fetchQueue;
};

const openFailingQueue = async () => {
  const fetchQueue = vi.fn<BackendApi['fetchQueue']>(async () => {
    throw new Error('no answer');
  });
  await renderQueue({ screenElement: <QueueScreen backendApi={{ fetchQueue }} /> });

  return fetchQueue;
};

const getDayNameList = () =>
  screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent);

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

  it('offer nothing that is not built', async () => {
    const day = prepareDay({
      rowList: [
        {
          ...prepareRow({ number: 1 }),
          reasonList: [{ code: 'QUESTION_NOT_ANSWERED', questionCount: 10, firstQuestion: 'Ok?' }],
        },
      ],
      quietList: [preparePullRequest({ number: 2 })],
    });
    await openQueue(prepareAnswer({ dayList: [day] }));

    expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual([
      '1 quiet merge',
    ]);
    expect(screen.getAllByRole('link')).toHaveLength(ONE_LINK);
    expect(document.body.textContent).not.toMatch(/Seen|Settings|\d+ \/ \d+/u);
  });

  it('name the repository of each pull request when there are two', async () => {
    const day = prepareDay({
      rowList: [prepareRow({ number: 12, name: 'docket' })],
      quietList: [preparePullRequest({ number: 7 })],
    });
    const { repositoryList } = prepareAnswer();
    await openQueue({
      repositoryList: [...repositoryList, prepareRepository({ name: 'docket' })],
      dayList: [day],
    });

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

    expect(screen.queryByRole('link')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button'));
    const linkList = within(screen.getByRole('list')).getAllByRole('link');
    const [firstLink] = linkList;

    expect(linkList.map(({ textContent }) => textContent)).toEqual([
      'feat: change 222',
      'feat: change 224',
    ]);
    expect(firstLink).toHaveAttribute('href', 'https://github.com/owner/supertool/pull/222');
    expect(firstLink).toHaveAttribute('lang', 'en');
  });

  it('is missing on a day without quiet merges', async () => {
    await openQueue();

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('the states', () => {
  it('are a skeleton without an age until the first answer', async () => {
    const backendApi: BackendApi = { fetchQueue: async () => new Promise(() => undefined) };
    await renderQueue({ screenElement: <QueueScreen backendApi={backendApi} /> });

    expect(screen.getByRole('status', { name: 'Loading the queue' })).toBeVisible();
    expect(screen.queryByText(/Updated/u)).not.toBeInTheDocument();
  });

  it('name the checked repositories when nothing was merged', async () => {
    await openQueue({
      repositoryList: ['supertool', 'docket'].map((name) => prepareRepository({ name })),
      dayList: [],
    });

    expect(
      screen.getByRole('heading', { name: 'Nothing was merged in the last seven days' }),
    ).toBeVisible();
    expect(screen.getByText('Checked 2 minutes ago in supertool and docket.')).toBeVisible();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('claim no check and no age without a repository', async () => {
    await openQueue({ repositoryList: [], dayList: [] });

    expect(screen.getByText('Nothing was merged in the last seven days')).toBeVisible();
    expect(document.body.textContent).not.toMatch(/Checked|Updated/u);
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
    await openQueue({ repositoryList: [prepareRepository(), NEVER_READ], dayList: [] }, locale);

    expect(screen.getByText(notRead)).toBeVisible();
    expect(screen.getByText(checked)).toBeVisible();
    expect(screen.getAllByRole('heading')).toHaveLength(TWO_HEADINGS);
  });

  it('claims nothing about merges when it is the only one', async () => {
    await openQueue({ repositoryList: [NEVER_READ], dayList: [] });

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
    const fetchQueue = await openQueue({ repositoryList: [NEVER_READ], dayList: [] });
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
