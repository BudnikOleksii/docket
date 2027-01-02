import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';

import type { FakePullRequest } from '../../../test/mark-server';

import { ERROR_500, NOT_READABLE } from '../../../test/api-problems';
import { failMarks, holdMarks, MarkServer, refuseMarks } from '../../../test/mark-server';
import { getMainHeading, getMainText } from '../../../test/open-item';
import {
  answer,
  click,
  getButton,
  getCheckbox,
  getPlaceList,
  prepareTab,
  pressTwice,
  SECOND_CLICK,
} from '../../../test/open-marks';
import { advanceTime } from '../../../test/render-screen';

const WITH_QUESTIONS = 196;
const WITHOUT_QUESTIONS = 131;
const QUIET = 219;
const QUESTION_LIST = ['Q1', 'Q2', 'Q3'];
const TICKED_COUNT = 2;
const FIRST = 0;
const SECOND = 1;
const NO_ANSWER = 'The change was not saved. The API does not answer.';
const REFUSED = 'The change was not saved. The pull request has changed.';

const PULL_REQUEST_LIST: FakePullRequest[] = [
  { number: WITH_QUESTIONS, questionList: QUESTION_LIST },
  { number: WITHOUT_QUESTIONS },
  { number: QUIET, hasReason: false },
];

const openPage = async (number: number, locale: LocaleCode = 'en') => {
  const server = new MarkServer(PULL_REQUEST_LIST);
  const tab = prepareTab(server);
  await tab.openQueue({ locale });
  await tab.openItem({ number, locale });

  return { server, ...tab };
};

/** "Issue" is in `ItemScreen.issue.test.tsx`. */
const getMarkButton = () => screen.queryByRole('button', { name: /^(?!Issue)/u });

const getAlert = () => screen.queryByRole('alert');

const getTickedList = (): string[] =>
  QUESTION_LIST.filter((name) => (getCheckbox(name) as HTMLInputElement).checked);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-24T13:02:00Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the progress', () => {
  it.each<{ locale: LocaleCode; before: string; after: string; explanation: string }>([
    {
      locale: 'en',
      before: '0 of 3 looked at',
      after: '2 of 3 looked at',
      explanation:
        'Kept in Docket only. GitHub does not change. The row leaves the queue when every question is ticked.',
    },
    {
      locale: 'uk',
      before: 'Переглянуто 0 з 3',
      after: 'Переглянуто 2 з 3',
      explanation:
        'Лише в Docket. На GitHub нічого не змінюється. Рядок зникне з черги, коли кожне питання буде позначено.',
    },
  ])('counts the ticks in $locale', async ({ locale, before, after, explanation }) => {
    await openPage(WITH_QUESTIONS, locale);
    expect(screen.getByText(before)).toBeInTheDocument();
    expect(screen.getByText(explanation)).toBeInTheDocument();
    expect(getMarkButton()).not.toBeInTheDocument();

    await click(getCheckbox('Q1'));
    await click(getCheckbox('Q3'));

    expect(screen.getByText(after)).toBeInTheDocument();
    expect(getMarkButton()).not.toBeInTheDocument();
  });

  it('is on the row too after the way back', async () => {
    const { openQueue } = await openPage(WITH_QUESTIONS);
    await click(getCheckbox('Q1'));
    await click(getCheckbox('Q2'));
    await openQueue();

    expect(screen.getByText('2 / 3')).toBeVisible();
  });
});

describe('a tick', () => {
  it('is shown at once, and a refresh does not undo it', async () => {
    const { server } = await openPage(WITH_QUESTIONS);
    const heldList = holdMarks(server);
    await click(getCheckbox('Q1'));
    expect(getMainText()).toContain('1 of 3 looked at');

    server.fetchItem.mockClear();
    await advanceTime({ minutes: 1 });
    expect(server.fetchItem).toHaveBeenCalled();
    expect(getTickedList()).toEqual(['Q1']);

    await answer(heldList.at(FIRST)?.confirm);
    expect(getTickedList()).toEqual(['Q1']);
  });

  it('does not wait for the one of another question', async () => {
    const { server } = await openPage(WITH_QUESTIONS);
    const heldList = holdMarks(server);
    await click(getCheckbox('Q1'));
    await click(getCheckbox('Q2'));
    expect(server.requestList).toEqual(['PUT 196/Q1', 'PUT 196/Q2']);

    await answer(heldList.at(SECOND)?.confirm);
    await answer(heldList.at(FIRST)?.confirm);

    expect(getTickedList()).toEqual(['Q1', 'Q2']);
  });

  it('that is taken back quickly is sent in this order, one after the other', async () => {
    const { server } = await openPage(WITH_QUESTIONS);
    const heldList = holdMarks(server);
    await click(getCheckbox('Q1'));
    await click(getCheckbox('Q1'));
    expect(getTickedList()).toEqual([]);
    expect(server.requestList).toEqual(['PUT 196/Q1']);

    await answer(heldList.at(FIRST)?.confirm);
    expect(server.requestList).toEqual(['PUT 196/Q1', 'DELETE 196/Q1']);

    await answer(heldList.at(SECOND)?.confirm);
    expect(getTickedList()).toEqual([]);
  });

  it('and its way back are the two clicks of a double click', async () => {
    const { server } = await openPage(WITH_QUESTIONS);
    const checkbox = getCheckbox('Q1');
    // Without a render between them.
    act(() => {
      checkbox.click();
      checkbox.click();
    });
    await advanceTime();

    expect(server.requestList).toEqual(['PUT 196/Q1', 'DELETE 196/Q1']);
    expect(getTickedList()).toEqual([]);
  });

  it('is the last one: the page stays, and the row is quiet', async () => {
    const { server, openQueue, openItem } = await openPage(WITH_QUESTIONS);
    server.mark(WITH_QUESTIONS, 'Q1', 'Q2');
    await openItem({ number: WITH_QUESTIONS });
    await advanceTime({ minutes: 1 });
    await click(getCheckbox('Q3'));
    expect(getMainText()).toContain('3 of 3 looked at');

    await openQueue();
    expect(getPlaceList()).toEqual(['#131', 'quiet #196', 'quiet #219']);
  });

  it('that is confirmed after the user has left moves the row', async () => {
    const { server, openQueue, openItem } = await openPage(WITH_QUESTIONS);
    server.pullRequestList = [{ number: WITH_QUESTIONS, questionList: ['Q1'] }];
    await advanceTime({ minutes: 1 });
    await openItem({ number: WITH_QUESTIONS });
    const heldList = holdMarks(server);
    await click(getCheckbox('Q1'));
    await openQueue();
    expect(getPlaceList()).toEqual(['#196']);

    await answer(heldList.at(FIRST)?.confirm);
    expect(getPlaceList()).toEqual(['quiet #196']);
  });

  it('of a seen row that is taken back brings the row back', async () => {
    const { server, openQueue, openItem } = await openPage(QUIET);
    server.mark(WITH_QUESTIONS, ...QUESTION_LIST);
    await openQueue();
    await openItem({ number: WITH_QUESTIONS });
    await click(getCheckbox('Q2'));
    await openQueue();

    expect(getPlaceList()).toEqual(['#196', '#131', 'quiet #219']);
    expect(screen.getByText(`${TICKED_COUNT} / 3`)).toBeVisible();
  });
});

describe('"Seen" and "Bring back" on the page', () => {
  it.each<{ locale: LocaleCode; seen: string; bringBack: string; explanation: string }>([
    {
      locale: 'en',
      seen: 'Seen',
      bringBack: 'Bring back',
      explanation:
        'Kept in Docket only. GitHub does not change. The row moves to the quiet merges of its day.',
    },
    {
      locale: 'uk',
      seen: 'Бачив',
      bringBack: 'Повернути',
      explanation:
        'Лише в Docket. На GitHub нічого не змінюється. Рядок перейде до тихих мерджів свого дня.',
    },
  ])('are one button in $locale, which keeps the focus', async (expected) => {
    const { openQueue } = await openPage(WITHOUT_QUESTIONS, expected.locale);
    expect(screen.getByText(expected.explanation)).toBeInTheDocument();

    await click(getButton(expected.seen));
    expect(getButton(expected.bringBack)).toHaveFocus();
    expect(screen.getByText(expected.seen)).toBeInTheDocument();
    expect(screen.queryByText(expected.explanation)).not.toBeInTheDocument();

    await openQueue({ locale: expected.locale });
    expect(getPlaceList()).toEqual(['#196', 'quiet #131', 'quiet #219']);
  });

  it('bring the row back, also in the queue', async () => {
    const { openQueue } = await openPage(WITHOUT_QUESTIONS);
    await click(getButton('Seen'));
    await click(getButton('Bring back'));
    expect(getButton('Seen')).toHaveFocus();

    await openQueue();
    expect(getPlaceList()).toEqual(['#196', '#131', 'quiet #219']);
  });

  it('send one request, whatever is pressed while it runs', async () => {
    const { server } = await openPage(WITHOUT_QUESTIONS);
    const heldList = holdMarks(server);
    pressTwice(getButton('Seen'));
    await click(getButton('Seen'));
    expect(getButton('Seen')).toHaveAttribute('aria-disabled', 'true');
    expect(getButton('Seen')).toHaveFocus();

    await answer(heldList.at(FIRST)?.confirm);
    expect(getButton('Bring back')).toHaveAttribute('aria-disabled', 'false');
    expect(server.requestList).toEqual(['PUT 131/row']);
  });

  it('do nothing for the second click of a double click', async () => {
    const { server } = await openPage(WITHOUT_QUESTIONS);
    await click(getButton('Seen'));
    await click(getButton('Bring back'), SECOND_CLICK);
    expect(server.requestList).toEqual(['PUT 131/row']);

    await click(getButton('Bring back'));
    await click(getButton('Seen'), SECOND_CLICK);
    expect(server.requestList).toEqual(['PUT 131/row', 'DELETE 131/row']);
  });

  it('are not on the page of a quiet pull request', async () => {
    await openPage(QUIET);

    expect(getMainText()).toContain('There was no reason for a row in the queue.');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(getMainText()).not.toContain('Kept in Docket');
  });
});

describe('a mark that is not saved', () => {
  it.each<{ locale: LocaleCode; error: Error; message: string }>([
    {
      locale: 'en',
      error: ERROR_500,
      message: 'The change was not saved. The API answered with the error 500.',
    },
    {
      locale: 'uk',
      error: ERROR_500,
      message: 'Зміну не збережено. API відповів помилкою 500.',
    },
    {
      locale: 'en',
      error: NOT_READABLE,
      message: 'The change was not saved. The answer of the API cannot be read.',
    },
    {
      locale: 'uk',
      error: NOT_READABLE,
      message: 'Зміну не збережено. Відповідь API не вдалося прочитати.',
    },
  ])('says "$message"', async ({ locale, error, message }) => {
    const { server } = await openPage(WITH_QUESTIONS, locale);
    failMarks(server, error);
    await click(getCheckbox('Q1'));

    expect(getTickedList()).toEqual([]);
    expect(getAlert()?.textContent).toBe(message);
  });

  it.each<{ locale: LocaleCode; progress: string; message: string }>([
    { locale: 'en', progress: '1 of 3 looked at', message: NO_ANSWER },
    {
      locale: 'uk',
      progress: 'Переглянуто 1 з 3',
      message: 'Зміну не збережено. API не відповідає.',
    },
  ])('goes back, and the page says so in $locale', async ({ locale, progress, message }) => {
    const { server } = await openPage(WITH_QUESTIONS, locale);
    await click(getCheckbox('Q1'));
    failMarks(server);
    await click(getCheckbox('Q2'));

    expect(getTickedList()).toEqual(['Q1']);
    expect(getMainText()).toContain(progress);
    expect(getAlert()?.textContent).toBe(message);
    expect(getCheckbox('Q2')).toHaveFocus();
  });

  it('does not touch another one, and its message stays until it is made again', async () => {
    const { server } = await openPage(WITH_QUESTIONS);
    const heldList = holdMarks(server);
    await click(getCheckbox('Q1'));
    await click(getCheckbox('Q2'));
    heldList.at(FIRST)?.refuse('KEY_NOT_KNOWN');
    await answer(heldList.at(SECOND)?.confirm);
    expect(getTickedList()).toEqual(['Q2']);
    expect(getAlert()?.textContent).toBe(REFUSED);

    await click(getCheckbox('Q1'));
    expect(getAlert()).toBeNull();
  });

  it('gives no message when the owner has changed the question again', async () => {
    const { server } = await openPage(WITH_QUESTIONS);
    const heldList = holdMarks(server);
    await click(getCheckbox('Q1'));
    await click(getCheckbox('Q1'));
    await answer(heldList.at(FIRST)?.fail);
    expect(getAlert()).toBeNull();

    await answer(heldList.at(SECOND)?.confirm);
    expect(getAlert()).toBeNull();
    expect(getTickedList()).toEqual([]);
  });

  it('is ticked without a message when only the answer was lost', async () => {
    const { server } = await openPage(WITH_QUESTIONS);
    server.sendMark = async (apply) => {
      apply();
      throw new Error('no answer');
    };
    await click(getCheckbox('Q1'));

    expect(getTickedList()).toEqual(['Q1']);
    expect(getAlert()).toBeNull();
  });

  it('leaves "Seen" as it was, with the focus', async () => {
    const { server } = await openPage(WITHOUT_QUESTIONS);
    failMarks(server);
    await click(getButton('Seen'));

    expect(getAlert()?.textContent).toBe(NO_ANSWER);
    expect(getButton('Seen')).toHaveFocus();
    expect(getButton('Seen')).toHaveAttribute('aria-disabled', 'false');
  });

  it('is not told in the queue when the user has left before', async () => {
    const { server, openQueue } = await openPage(WITHOUT_QUESTIONS);
    const heldList = holdMarks(server);
    await click(getButton('Seen'));
    await openQueue();
    await answer(heldList.at(FIRST)?.fail);

    expect(getAlert()).toBeNull();
    expect(getPlaceList()).toEqual(['#196', '#131', 'quiet #219']);
    expect(getButton('Seen: #131')).toHaveAttribute('aria-disabled', 'false');
  });
});

describe('a pull request that has changed since the page was loaded', () => {
  it('KEY_NOT_KNOWN: has the new question, and the message has the focus', async () => {
    const { server } = await openPage(WITH_QUESTIONS);
    server.pullRequestList = [{ number: WITH_QUESTIONS, questionList: ['New', 'Q2', 'Q3'] }];
    refuseMarks(server, 'KEY_NOT_KNOWN');
    await click(getCheckbox('Q1'));

    expect(getCheckbox('New')).not.toBeChecked();
    expect(getAlert()?.textContent).toBe(REFUSED);
    expect(getAlert()).toHaveFocus();
  });

  it('KEY_NOT_KNOWN: the focus stays where the user has put it', async () => {
    const { server } = await openPage(WITH_QUESTIONS);
    const heldList = holdMarks(server);
    await click(getCheckbox('Q1'));
    act(() => {
      getCheckbox('Q2').focus();
    });
    server.pullRequestList = [{ number: WITH_QUESTIONS, questionList: ['New', 'Q2', 'Q3'] }];
    heldList.at(FIRST)?.refuse('KEY_NOT_KNOWN');
    await advanceTime();

    expect(screen.queryByRole('checkbox', { name: 'Q1' })).not.toBeInTheDocument();
    expect(getAlert()?.textContent).toBe(REFUSED);
    expect(getCheckbox('Q2')).toHaveFocus();
  });

  it('HAS_QUESTIONS: has the progress in the place of the button', async () => {
    const { server } = await openPage(WITHOUT_QUESTIONS);
    server.pullRequestList = [{ number: WITHOUT_QUESTIONS, questionList: ['New'] }];
    refuseMarks(server, 'HAS_QUESTIONS');
    await click(getButton('Seen'));

    expect(getMainText()).toContain('0 of 1 looked at');
    expect(getMarkButton()).not.toBeInTheDocument();
    expect(getAlert()?.textContent).toBe(REFUSED);
    expect(getAlert()).toHaveFocus();
  });

  it('NOT_A_ROW: has no reason and no button, but the message', async () => {
    const { server } = await openPage(WITHOUT_QUESTIONS);
    server.pullRequestList = [{ number: WITHOUT_QUESTIONS, hasReason: false }];
    refuseMarks(server, 'NOT_A_ROW');
    await click(getButton('Seen'));

    expect(getMainText()).toContain('There was no reason for a row in the queue.');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(getAlert()?.textContent).toBe(REFUSED);
    expect(getAlert()).toHaveFocus();
  });

  it.each<{ locale: LocaleCode; seen: string; heading: string; message: string }>([
    {
      locale: 'en',
      seen: 'Seen',
      heading: 'Docket does not know supertool #131',
      message: REFUSED,
    },
    {
      locale: 'uk',
      seen: 'Бачив',
      heading: 'Docket не знає supertool #131',
      message: 'Зміну не збережено. Pull request змінився.',
    },
  ])('ITEM_NOT_KNOWN: is not known in $locale', async ({ locale, seen, heading, message }) => {
    const { server } = await openPage(WITHOUT_QUESTIONS, locale);
    server.pullRequestList = [];
    refuseMarks(server, 'ITEM_NOT_KNOWN');
    await click(getButton(seen));

    expect(getMainHeading()).toBe(heading);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(getAlert()?.textContent).toBe(message);
    expect(getAlert()).toHaveFocus();
  });
});
