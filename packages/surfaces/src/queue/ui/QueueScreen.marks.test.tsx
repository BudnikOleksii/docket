import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';

import type { FakePullRequest } from '../../../test/mark-server';

import { ERROR_500 } from '../../../test/api-problems';
import { failMarks, holdMarks, MarkServer, refuseMarks } from '../../../test/mark-server';
import {
  answer,
  click,
  getButton,
  getPlaceList,
  getTitle,
  prepareTab,
  pressTwice,
  SECOND_CLICK,
} from '../../../test/open-marks';
import { advanceTime } from '../../../test/render-screen';

const A_ROW = 226;
const NEXT_ROW = 228;
const QUIET = 222;
const SEEN = 230;
const WITH_QUESTIONS = 196;
const FIRST = 0;
const KEYBOARD = 0;
const NO_ANSWER = 'The change was not saved. The API does not answer.';
const REFUSED = 'The change was not saved. The pull request has changed.';
const PULL_REQUEST_LIST: FakePullRequest[] = [
  { number: QUIET, hasReason: false },
  { number: A_ROW },
  { number: NEXT_ROW },
];

interface OpenOptions {
  pullRequestList?: FakePullRequest[];
  seenList?: number[];
  locale?: LocaleCode;
}

const openQueue = async ({
  pullRequestList = PULL_REQUEST_LIST,
  seenList = [],
  locale = 'en',
}: OpenOptions = {}) => {
  const server = new MarkServer(pullRequestList);
  seenList.forEach((number) => {
    const pullRequest = pullRequestList.find((candidate) => candidate.number === number);
    server.mark(number, ...(pullRequest?.questionList ?? ['row']));
  });
  const tab = prepareTab(server);
  await tab.openQueue({ locale });

  return { server, ...tab };
};

const getQuietLine = (): HTMLElement => screen.getByRole('button', { name: /quiet merge/u });

const openQuietLine = async (): Promise<void> => {
  await click(getQuietLine());
};

/** The next request for the queue waits until the test ends it. */
const holdNextQueue = (server: MarkServer) => {
  const held: { answer?: () => void; fail?: () => void } = {};
  const fetchQueue = server.fetchQueue.getMockImplementation();
  server.fetchQueue.mockImplementationOnce(async (options) => {
    const queue = await fetchQueue?.(options);

    return new Promise((resolve, reject) => {
      held.answer = () => {
        resolve(queue ?? { repositoryList: [], waitingList: [], dayList: [] });
      };
      held.fail = () => {
        reject(new Error('no answer'));
      };
    });
  });

  return held;
};

const getAlert = () => screen.queryByRole('alert');

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-24T13:02:00Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('"Seen" of a row', () => {
  it('moves it into the closed quiet line of its day, also when the queue is loaded anew', async () => {
    const { server } = await openQueue();
    await click(getButton('Seen: #226'));
    expect(getPlaceList()).toEqual(['#228', 'quiet #222', 'quiet #226']);
    expect(getQuietLine()).toHaveAttribute('aria-expanded', 'false');
    expect(getQuietLine()).toHaveTextContent('2 quiet merges');
    expect(screen.getByText('3 merged')).toBeVisible();

    await prepareTab(server).openQueue();
    expect(getPlaceList()).toEqual(['#228', 'quiet #222', 'quiet #226']);
  });

  it('waits for the API and sends one request, whatever is pressed', async () => {
    const { server } = await openQueue();
    const heldList = holdMarks(server);
    pressTwice(getButton('Seen: #226'));
    await click(getButton('Seen: #226'), KEYBOARD);
    expect(server.requestList).toEqual(['PUT 226/row']);
    expect(getPlaceList()).toEqual(['#226', '#228', 'quiet #222']);
    expect(getButton('Seen: #226')).toHaveAttribute('aria-disabled', 'true');

    await answer(heldList.at(FIRST)?.confirm);
    expect(getPlaceList()).toEqual(['#228', 'quiet #222', 'quiet #226']);
    expect(server.requestList).toEqual(['PUT 226/row']);
  });

  it('is not done by the second click of a double click on the row above', async () => {
    const { server } = await openQueue();
    await click(getButton('Seen: #226'));
    await click(getButton('Seen: #228'), SECOND_CLICK);

    expect(server.requestList).toEqual(['PUT 226/row']);
    expect(getPlaceList()).toEqual(['#228', 'quiet #222', 'quiet #226']);
  });

  it('is not undone by the answer to an older request', async () => {
    const { server } = await openQueue();
    const heldQueue = holdNextQueue(server);
    await advanceTime({ minutes: 1 });
    await click(getButton('Seen: #226'));
    await answer(heldQueue.answer);

    expect(getPlaceList()).toEqual(['#228', 'quiet #222', 'quiet #226']);
  });

  it('has the name of the repository when there are two', async () => {
    const { server } = await openQueue();
    const queue = await server.fetchQueue({ timeZone: 'Europe/Kyiv' });
    const [repository] = queue.repositoryList;
    server.fetchQueue.mockResolvedValue({
      ...queue,
      repositoryList: repository === undefined ? [] : [repository, { ...repository, name: 'b' }],
    });
    await advanceTime({ minutes: 1 });

    expect(getButton('Seen: supertool #226')).toHaveTextContent('Seen');
  });

  it('works while GitHub cannot be read', async () => {
    const { server } = await openQueue();
    const { getMockImplementation } = server.fetchQueue;
    const fetchQueue = getMockImplementation();
    server.fetchQueue.mockImplementation(async (options) => {
      const queue = await fetchQueue?.(options);

      return {
        ...queue,
        waitingList: [],
        dayList: queue?.dayList ?? [],
        repositoryList: (queue?.repositoryList ?? []).map(({ owner, name, readAt }) => ({
          owner,
          name,
          readAt,
          failure: {
            code: 'GITHUB_NOT_ANSWERING',
            since: '2026-12-24T12:57:00Z',
            limitEndsAt: null,
          },
        })),
      };
    });
    await advanceTime({ minutes: 1 });
    await click(getButton('Seen: #226'));

    expect(getPlaceList()).toEqual(['#228', 'quiet #222', 'quiet #226']);
  });
});

describe('"Bring back"', () => {
  it.each<{ locale: LocaleCode; word: string; name: string }>([
    { locale: 'en', word: 'Seen', name: 'Bring back: #226' },
    { locale: 'uk', word: 'Бачив', name: 'Повернути: #226' },
  ])('stands only at a seen one, which says so in $locale', async ({ locale, word, name }) => {
    await openQueue({ locale, seenList: [A_ROW, NEXT_ROW] });
    await click(screen.getByRole('button', { name: /тих|quiet/u }));
    const [neverRow, seenEntry] = screen.getAllByRole('listitem') as [HTMLElement, HTMLElement];

    expect(within(neverRow).queryByRole('button')).not.toBeInTheDocument();
    expect(neverRow).not.toHaveTextContent(word);
    expect(within(seenEntry).getByRole('button', { name })).toBeVisible();
    expect(within(seenEntry).getByText(word)).toBeVisible();
  });

  it('makes it a row again, and the quiet line stays open', async () => {
    await openQueue({ seenList: [A_ROW] });
    await openQuietLine();
    await click(getButton('Bring back: #226'));

    expect(getPlaceList()).toEqual(['#226', '#228', 'quiet #222']);
    expect(getButton('Seen: #226')).toBeVisible();
    expect(getQuietLine()).toHaveAttribute('aria-expanded', 'true');
  });

  it('takes back each tick, also on the page that was shown before', async () => {
    const {
      server,
      openQueue: goToQueue,
      openItem,
    } = await openQueue({
      pullRequestList: [{ number: WITH_QUESTIONS, questionList: ['Q1', 'Q2'] }],
      seenList: [WITH_QUESTIONS],
    });
    await openItem({ number: WITH_QUESTIONS });
    await goToQueue();
    await openQuietLine();
    await click(getButton('Bring back: #196'));
    expect(screen.getByText('0 / 2')).toBeVisible();

    server.fetchItem.mockImplementation(async () => new Promise(() => undefined));
    await openItem({ number: WITH_QUESTIONS });
    screen.getAllByRole('checkbox').forEach((checkbox) => {
      expect(checkbox).not.toBeChecked();
    });
  });

  it('is disabled until the queue is loaded, and can be pressed again when it is not', async () => {
    const { server } = await openQueue({ seenList: [A_ROW] });
    await openQuietLine();
    const heldQueue = holdNextQueue(server);
    await click(getButton('Bring back: #226'));
    expect(getButton('Bring back: #226')).toHaveAttribute('aria-disabled', 'true');

    await answer(heldQueue.fail);
    expect(screen.getByText(/^The API does not answer/u)).toBeVisible();
    expect(getButton('Bring back: #226')).toHaveAttribute('aria-disabled', 'false');

    await advanceTime({ minutes: 1 });
    expect(getPlaceList()).toEqual(['#226', '#228', 'quiet #222']);
  });

  it('is not done by the second click of a double click on the entry above', async () => {
    const { server } = await openQueue({ seenList: [A_ROW, NEXT_ROW] });
    await openQuietLine();
    await click(getButton('Bring back: #226'));
    await click(getButton('Bring back: #228'), SECOND_CLICK);

    expect(server.requestList).toEqual(['DELETE 226/row']);
    expect(getPlaceList()).toEqual(['#226', 'quiet #222', 'quiet #228']);
  });
});

describe('a mark in the queue that is not saved', () => {
  it.each<{ locale: LocaleCode; button: string; message: string }>([
    {
      locale: 'en',
      button: 'Seen: #226',
      message: 'The change was not saved. The API answered with the error 500.',
    },
    {
      locale: 'uk',
      button: 'Бачив: #226',
      message: 'Зміну не збережено. API відповів помилкою 500.',
    },
  ])('says that the API answered with an error in $locale', async (testCase) => {
    const { server } = await openQueue({ locale: testCase.locale });
    failMarks(server, ERROR_500);
    await click(getButton(testCase.button));
    const [row] = screen.getAllByRole('listitem');

    expect(getPlaceList()[FIRST]).toBe('#226');
    expect(within(row as HTMLElement).getByRole('alert').textContent).toBe(testCase.message);
  });

  it('leaves the row with the message, and the button works again', async () => {
    const { server } = await openQueue();
    failMarks(server);
    await click(getButton('Seen: #226'));
    const [row] = screen.getAllByRole('listitem');
    expect(within(row as HTMLElement).getByRole('alert').textContent).toBe(NO_ANSWER);
    expect(getButton('Seen: #226')).toHaveFocus();

    holdMarks(server);
    await click(getButton('Seen: #226'));
    expect(getAlert()).toBeNull();
    expect(server.requestList).toEqual(['PUT 226/row', 'PUT 226/row']);
  });

  it('leaves the entry of the quiet line with the message', async () => {
    const { server } = await openQueue({ seenList: [A_ROW] });
    await openQuietLine();
    failMarks(server);
    await click(getButton('Bring back: #226'));

    expect(getPlaceList()).toEqual(['#228', 'quiet #222', 'quiet #226']);
    expect(getAlert()?.closest('li')).toHaveTextContent('#226');
    expect(getButton('Bring back: #226')).toHaveAttribute('aria-disabled', 'false');
    expect(getButton('Bring back: #226')).toHaveFocus();
  });

  it('HAS_QUESTIONS: the row has its progress and the message, its title the focus', async () => {
    const { server } = await openQueue();
    server.pullRequestList = [{ number: A_ROW, questionList: ['New'] }, { number: NEXT_ROW }];
    refuseMarks(server, 'HAS_QUESTIONS');
    await click(getButton('Seen: #226'));

    expect(screen.getByText('0 / 1')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Seen: #226' })).not.toBeInTheDocument();
    expect(getAlert()?.textContent).toBe(REFUSED);
    expect(getTitle(A_ROW)).toHaveFocus();
  });

  it.each([
    { name: 'the next row', number: A_ROW, getPlace: () => getTitle(NEXT_ROW) },
    { name: 'the quiet line', number: NEXT_ROW, getPlace: getQuietLine },
  ])('NOT_A_ROW: opens the quiet line, and $name has the focus', async ({ number, getPlace }) => {
    const { server } = await openQueue();
    server.pullRequestList = PULL_REQUEST_LIST.map((pullRequest) =>
      pullRequest.number === number ? { number, hasReason: false } : pullRequest,
    );
    refuseMarks(server, 'NOT_A_ROW');
    await click(getButton(`Seen: #${number}`));
    const entry = getAlert()?.closest('li');

    expect(getQuietLine()).toHaveAttribute('aria-expanded', 'true');
    expect(entry).toHaveTextContent(`#${number}feat: change ${number}${REFUSED}`);
    expect(within(entry as HTMLElement).queryByRole('button')).not.toBeInTheDocument();
    expect(getPlace()).toHaveFocus();
  });

  it('NOT_A_ROW: the quiet line is still open after the way back', async () => {
    const { server, openQueue: goToQueue, openItem } = await openQueue();
    server.pullRequestList = [{ number: A_ROW, hasReason: false }];
    refuseMarks(server, 'NOT_A_ROW');
    await click(getButton('Seen: #226'));
    await openItem({ number: A_ROW });
    await goToQueue();

    expect(getQuietLine()).toHaveAttribute('aria-expanded', 'true');
    expect(getAlert()).toBeNull();
  });

  it('ITEM_NOT_KNOWN: leaves no message, and the next row has the focus', async () => {
    const { server } = await openQueue();
    server.pullRequestList = [{ number: NEXT_ROW }];
    refuseMarks(server, 'ITEM_NOT_KNOWN');
    await click(getButton('Seen: #226'));

    expect(getPlaceList()).toEqual(['#228']);
    expect(getAlert()).toBeNull();
    expect(getTitle(NEXT_ROW)).toHaveFocus();
  });

  it.each<{ name: string; otherList: FakePullRequest[] }>([
    { name: 'its day', otherList: [{ number: NEXT_ROW, date: '2026-12-23' }] },
    { name: 'the queue', otherList: [] },
  ])('ITEM_NOT_KNOWN: the heading has the focus when $name is empty', async ({ otherList }) => {
    const { server } = await openQueue({ pullRequestList: [{ number: A_ROW }, ...otherList] });
    server.pullRequestList = otherList;
    refuseMarks(server, 'ITEM_NOT_KNOWN');
    await click(getButton('Seen: #226'));

    expect(screen.queryByText('#226')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Merged without you' })).toHaveFocus();
  });
});

describe('the focus after a mark', () => {
  it('is on the title of the next row', async () => {
    await openQueue();
    await click(getButton('Seen: #226'), KEYBOARD);

    expect(getTitle(NEXT_ROW)).toHaveFocus();
  });

  it('is on the quiet line when no row follows, also when it is new', async () => {
    await openQueue({ pullRequestList: [{ number: A_ROW }] });
    await click(getButton('Seen: #226'));

    expect(getQuietLine()).toHaveFocus();
  });

  it('is on the row that came back, also when the quiet line is gone with it', async () => {
    await openQueue({ pullRequestList: [{ number: SEEN }], seenList: [SEEN] });
    await openQuietLine();
    await click(getButton('Bring back: #230'));

    expect(screen.queryByRole('button', { name: /quiet/u })).not.toBeInTheDocument();
    expect(getTitle(SEEN)).toHaveFocus();
  });

  it('stays where the user has put it', async () => {
    const { server } = await openQueue();
    const heldList = holdMarks(server);
    await click(getButton('Seen: #226'));
    act(() => {
      getButton('Seen: #228').focus();
    });
    await answer(heldList.at(FIRST)?.confirm);

    expect(getButton('Seen: #228')).toHaveFocus();
  });

  it('is nowhere when the user has taken it away', async () => {
    const { server } = await openQueue();
    const heldList = holdMarks(server);
    const button = getButton('Seen: #226');
    await click(button);
    act(() => {
      button.blur();
    });
    await answer(heldList.at(FIRST)?.confirm);

    expect(document.body).toHaveFocus();
  });

  it('comes back when the window was not in front', async () => {
    const { server } = await openQueue();
    const heldList = holdMarks(server);
    await click(getButton('Seen: #226'));
    // The element stays the active one of the page.
    fireEvent.blur(getButton('Seen: #226'));
    await answer(heldList.at(FIRST)?.confirm);

    expect(getTitle(NEXT_ROW)).toHaveFocus();
  });

  it('follows a row that a refresh moves', async () => {
    const { server } = await openQueue();
    act(() => {
      getTitle(A_ROW)?.focus();
    });
    server.mark(A_ROW, 'row');
    await advanceTime({ minutes: 1 });

    expect(getTitle(NEXT_ROW)).toHaveFocus();
  });
});
