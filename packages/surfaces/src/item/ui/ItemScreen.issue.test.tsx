import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';
import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { IssueRefusalDto } from '@docket/core/src/api-contract/types.gen';

import type { FakePullRequest } from '../../../test/mark-server';

import { holdIssues, MarkServer } from '../../../test/mark-server';
import { getMainText } from '../../../test/open-item';
import {
  answer,
  click,
  getButton,
  getCheckbox,
  getPlaceList,
  prepareTab,
  pressTwice,
} from '../../../test/open-marks';
import { advanceTime } from '../../../test/render-screen';

const WITH_QUESTIONS = 196;
const WITHOUT_QUESTIONS = 131;
const FIRST = 0;
const SECOND = 1;
const ONCE = 1;
const TWICE = 2;
const TITLE = ' Fix "it" ';
const TEXT = 'Another text';
const LINK_NAME = 'Issue #232';
const LINK_URL = 'https://github.com/owner/supertool/issues/232';
const NOT_KNOWN = 'It is not known whether the issue exists';

const PULL_REQUEST_LIST: FakePullRequest[] = [
  { number: WITH_QUESTIONS, questionList: ['Q1', 'Q2'] },
  { number: WITHOUT_QUESTIONS },
];

const prepareRefusal = (refusal: Partial<IssueRefusalDto> = {}): IssueRefusalDto => ({
  code: 'GITHUB_FAILED',
  issueState: 'NOT_KNOWN',
  issueNumber: null,
  gitHubFailureCode: 'GITHUB_NOT_ANSWERING',
  ...refusal,
});

const openPage = async (number: number, locale: LocaleCode = 'en') => {
  const server = new MarkServer(PULL_REQUEST_LIST);
  const tab = prepareTab(server);
  await tab.openQueue({ locale });
  await tab.openItem({ number, locale });

  /** `whileAway` is what happens before the way back. */
  const visitQueue = async (whileAway?: () => Promise<void>): Promise<void> => {
    await tab.openQueue({ locale });
    await whileAway?.();
    await tab.openItem({ number, locale });
  };

  return { server, visitQueue, ...tab };
};

const getTitleField = (): HTMLElement =>
  screen.getByRole('textbox', { name: /^(?:Title|Заголовок)$/u });

const getTextField = (): HTMLElement => screen.getByRole('textbox', { name: /^(?:Text|Текст)$/u });

const typeIn = (field: HTMLElement, value: string): void => {
  fireEvent.change(field, { target: { value } });
};

const getTexts = (): [string, string] => {
  const [title, text] = screen.getAllByRole<HTMLInputElement | HTMLTextAreaElement>('textbox');

  return [title?.value ?? '', text?.value ?? ''];
};

const type = (title: string, text: string): void => {
  typeIn(getTitleField(), title);
  typeIn(getTextField(), text);
};

const openDialog = async (name = 'Issue Q1'): Promise<void> => {
  await click(getButton(name));
};

/** What the browser does with Escape. */
const pressEscape = async (): Promise<void> => {
  await act(async () => {
    screen.getByRole<HTMLDialogElement>('dialog').close();
  });
};

const fillAndCreate = async (name?: string): Promise<void> => {
  await openDialog(name);
  typeIn(getTitleField(), TITLE);
  await click(getButton('Create issue'));
};

const expectRunning = (name: string): void => {
  expect(getButton(name)).toHaveAttribute('aria-disabled', 'true');
  expect(getTexts()).toEqual([TITLE, TEXT]);
  expect(getTitleField()).toHaveAttribute('readonly');
  expect(getTextField()).toHaveAttribute('readonly');
  expect(getCheckbox('Q1')).not.toBeChecked();
  expect(screen.queryByRole('link', { name: LINK_NAME })).not.toBeInTheDocument();
};

/** In the dialog and nowhere else. */
const expectAlertInDialog = (text: string): void => {
  expect(screen.getAllByRole('alert')).toHaveLength(ONCE);
  expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent(text);
};

const getDialog = () => screen.queryByRole('dialog');

const getQuestion = (name: string) =>
  within(
    screen.getAllByRole('listitem').find(({ textContent }) => textContent.startsWith(name)) ??
      document.body,
  );

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-24T13:02:00Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the request for an issue', () => {
  it.each<{ locale: LocaleCode; create: string; running: string }>([
    { locale: 'en', create: 'Create issue', running: 'Creating…' },
    { locale: 'uk', create: 'Створити issue', running: 'Створюється…' },
  ])('is one in $locale, whatever is pressed while it runs', async (testCase) => {
    const { server } = await openPage(WITH_QUESTIONS, testCase.locale);
    holdIssues(server);
    await openDialog();
    type(TITLE, TEXT);
    pressTwice(getButton(testCase.create));
    await advanceTime({ milliseconds: 1 });
    await click(getButton(testCase.running));

    expect(server.issueRequestList).toEqual([
      { owner: 'owner', repo: 'supertool', number: '196', itemKey: 'Q1', title: TITLE, body: TEXT },
    ]);
    expect(getButton(testCase.running)).toHaveFocus();
    expectRunning(testCase.running);
  });

  it.each([{ hasLeft: false }, { hasLeft: true }])(
    'is in the dialog again while it runs, after a visit to the queue: $hasLeft',
    async ({ hasLeft }) => {
      const { server, visitQueue } = await openPage(WITH_QUESTIONS);
      holdIssues(server);
      await openDialog();
      type(TITLE, TEXT);
      await click(getButton('Create issue'));
      await (hasLeft ? visitQueue() : pressEscape());
      await openDialog();
      await click(getButton('Creating…'));

      expectRunning('Creating…');
      expect(server.issueRequestList).toHaveLength(ONCE);
    },
  );

  it('does not wait for the one of another question', async () => {
    const { server } = await openPage(WITH_QUESTIONS);
    const heldList = holdIssues(server);
    await fillAndCreate();
    await pressEscape();
    await fillAndCreate('Issue Q2');
    expect(server.issueRequestList.map(({ itemKey }) => itemKey)).toEqual(['Q1', 'Q2']);

    await answer(heldList.at(SECOND)?.confirm);
    await answer(heldList.at(FIRST)?.confirm);
    expect(getQuestion('Q2').getByRole('link', { name: 'Issue #232' })).toBeVisible();
    expect(getQuestion('Q1').getByRole('link', { name: 'Issue #233' })).toBeVisible();
  });
});

describe('a created issue', () => {
  it('is the link of its question, which is ticked, and the row has the tick', async () => {
    const { openQueue } = await openPage(WITH_QUESTIONS);
    await fillAndCreate();

    expect(getDialog()).toBeNull();
    expect(getCheckbox('Q1')).toBeChecked();
    expect(getMainText()).toContain('1 of 2 looked at');
    expect(getQuestion('Q1').getByRole('link', { name: LINK_NAME })).toHaveAttribute(
      'href',
      LINK_URL,
    );
    expect(getQuestion('Q1').queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: LINK_NAME })).toHaveFocus();

    await openQueue();
    expect(screen.getByText('1 / 2')).toBeVisible();
  });

  it('makes a row without questions seen, and its link is in the panel', async () => {
    const { openQueue } = await openPage(WITHOUT_QUESTIONS);
    await fillAndCreate('Issue');

    expect(screen.getByText('Seen')).toBeInTheDocument();
    expect(getButton('Bring back')).toBeVisible();
    expect(screen.getByRole('link', { name: LINK_NAME })).toHaveAttribute('href', LINK_URL);
    expect(screen.queryByRole('button', { name: 'Issue' })).not.toBeInTheDocument();

    await openQueue();
    expect(getPlaceList()).toEqual(['#196', 'quiet #131']);
  });

  it('stays when the tick is taken back', async () => {
    await openPage(WITH_QUESTIONS);
    await fillAndCreate();
    await click(getCheckbox('Q1'));

    expect(getCheckbox('Q1')).not.toBeChecked();
    expect(getQuestion('Q1').getByRole('link', { name: LINK_NAME })).toBeVisible();
    expect(getQuestion('Q1').queryByRole('button')).not.toBeInTheDocument();
  });

  it('stays when the row is brought back', async () => {
    await openPage(WITHOUT_QUESTIONS);
    await fillAndCreate('Issue');
    await click(getButton('Bring back'));

    expect(getButton('Seen')).toBeVisible();
    expect(screen.getByRole('link', { name: LINK_NAME })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Issue' })).not.toBeInTheDocument();
  });

  it('of the last question moves the row into the quiet line, and the page stays', async () => {
    const { openQueue } = await openPage(WITH_QUESTIONS);
    await click(getCheckbox('Q2'));
    await fillAndCreate();
    expect(getMainText()).toContain('2 of 2 looked at');

    await openQueue();
    expect(getPlaceList()).toEqual(['#131', 'quiet #196']);
  });

  it.each<{ name: string; change: Partial<FakePullRequest>; buttonList: string[] }>([
    { name: 'questions', change: { questionList: ['Q1'] }, buttonList: ['Issue Q1'] },
    { name: 'no reason', change: { hasReason: false }, buttonList: [] },
  ])('of a whole row stays when it has $name now', async ({ change, buttonList }) => {
    const { server, openItem } = await openPage(WITHOUT_QUESTIONS);
    server.addIssue(WITHOUT_QUESTIONS, WHOLE_ROW_KEY);
    server.pullRequestList = [{ number: WITHOUT_QUESTIONS, ...change }];
    await advanceTime({ minutes: 1 });
    await openItem({ number: WITHOUT_QUESTIONS });

    expect(screen.getByRole('link', { name: LINK_NAME })).toBeVisible();
    expect(screen.queryAllByRole('button')).toEqual(buttonList.map((name) => getButton(name)));
  });

  it('that is confirmed after the user has left changes the row, and opens nothing', async () => {
    const { server, openQueue } = await openPage(WITH_QUESTIONS);
    const heldList = holdIssues(server);
    await fillAndCreate();
    await openQueue();
    expect(screen.getByText('0 / 2')).toBeVisible();

    await answer(heldList.at(FIRST)?.confirm);
    expect(screen.getByText('1 / 2')).toBeVisible();
    expect(getDialog()).toBeNull();
  });
});

describe('an issue that is not confirmed', () => {
  it('leaves the dialog open and the question without a tick', async () => {
    const { server } = await openPage(WITH_QUESTIONS);
    server.sendIssue = async () => prepareRefusal();
    server.fetchItem.mockClear();
    await fillAndCreate();
    await advanceTime({ minutes: 1 });

    expectAlertInDialog(NOT_KNOWN);
    expect(getTexts()).toEqual([TITLE, 'Pull request #196\n\n> Q1']);
    expect(getCheckbox('Q1')).not.toBeChecked();
    expect(server.issueRequestList).toHaveLength(ONCE);
    expect(server.fetchItem).toHaveBeenCalledTimes(TWICE);
  });

  it('has no message while the next attempt runs', async () => {
    const { server } = await openPage(WITH_QUESTIONS);
    server.sendIssue = async () => prepareRefusal();
    await fillAndCreate();
    holdIssues(server);
    await click(getButton('Create issue'));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each<{
    code: IssueRefusalDto['code'];
    number: number;
    pullRequestList: FakePullRequest[];
    button?: string;
  }>([
    {
      code: 'KEY_NOT_KNOWN',
      number: WITH_QUESTIONS,
      pullRequestList: [{ number: WITH_QUESTIONS, questionList: ['New'] }],
    },
    {
      code: 'HAS_QUESTIONS',
      number: WITHOUT_QUESTIONS,
      pullRequestList: [{ number: WITHOUT_QUESTIONS, questionList: ['New'] }],
      button: 'Issue',
    },
    {
      code: 'NOT_A_ROW',
      number: WITHOUT_QUESTIONS,
      pullRequestList: [{ number: WITHOUT_QUESTIONS, hasReason: false }],
      button: 'Issue',
    },
    { code: 'NOT_MERGED', number: WITH_QUESTIONS, pullRequestList: [] },
    { code: 'ITEM_NOT_KNOWN', number: WITH_QUESTIONS, pullRequestList: [] },
  ])('$code: keeps the dialog, and then the page gets the focus', async (testCase) => {
    const { server } = await openPage(testCase.number);
    server.sendIssue = async () => {
      server.pullRequestList = testCase.pullRequestList;

      return prepareRefusal({
        code: testCase.code,
        issueState: 'NOT_CREATED',
        gitHubFailureCode: null,
      });
    };
    await fillAndCreate(testCase.button);

    expect(screen.queryByRole('button', { name: testCase.button ?? 'Issue Q1' })).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'The pull request has changed.The issue is not created.',
    );
    expect(getTexts().at(FIRST)).toBe(TITLE);

    await click(getButton('Close'));
    expect(getDialog()).toBeNull();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it.each<{ name: string; learn: (server: MarkServer) => Promise<void> }>([
    {
      name: 'the API refuses with its number',
      learn: async (server) => {
        server.sendIssue = async () =>
          prepareRefusal({ code: 'ISSUE_EXISTS', issueState: 'NOT_CREATED', issueNumber: 232 });
        typeIn(getTitleField(), TITLE);
        await click(getButton('Create issue'));
      },
    },
    {
      name: 'a refresh brings its number',
      learn: async () => advanceTime({ minutes: 1 }),
    },
  ])('names the issue of another tab when $name', async ({ learn }) => {
    const { server } = await openPage(WITH_QUESTIONS);
    await openDialog();
    server.addIssue(WITH_QUESTIONS, 'Q1');
    await learn(server);
    expectAlertInDialog('There is an issue already.Issue #232');
    expect(screen.queryByRole('button', { name: 'Create issue' })).not.toBeInTheDocument();
    expect(getQuestion('Q1').getByRole('link', { name: LINK_NAME })).toBeInTheDocument();

    await pressEscape();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: LINK_NAME })).toHaveFocus();
  });

  it('whose number was not kept is offered no second time', async () => {
    const { server } = await openPage(WITH_QUESTIONS);
    server.sendIssue = async () =>
      prepareRefusal({ code: 'NOT_STORED', issueState: 'CREATED', issueNumber: 12 });
    await fillAndCreate();
    await pressEscape();
    await openDialog();

    expect(screen.getByRole('alert')).toHaveTextContent('Docket could not keep its number.');
    expect(screen.queryByRole('button', { name: 'Create issue' })).not.toBeInTheDocument();
    expect(getCheckbox('Q1')).not.toBeChecked();
  });

  it.each([{ hasLeft: false }, { hasLeft: true }])(
    'is told at the question when the dialog is closed, after a visit to the queue: $hasLeft',
    async ({ hasLeft }) => {
      const { server, visitQueue } = await openPage(WITH_QUESTIONS);
      const heldList = holdIssues(server);
      await fillAndCreate();
      const refuse = async (): Promise<void> => {
        heldList.at(FIRST)?.refuse(prepareRefusal());
        await advanceTime({ milliseconds: 1 });
      };
      await pressEscape();
      await (hasLeft ? visitQueue(refuse) : refuse());
      expect(getQuestion('Q1').getByRole('alert')).toHaveTextContent(NOT_KNOWN);

      await openDialog();
      expectAlertInDialog(NOT_KNOWN);
      expect(getTexts()).toEqual([TITLE, 'Pull request #196\n\n> Q1']);
    },
  );

  it('is told in the language of the page, also in the list of the questions', async () => {
    const { server } = await openPage(WITH_QUESTIONS, 'uk');
    server.sendIssue = async () => prepareRefusal();
    await openDialog();
    typeIn(getTitleField(), TITLE);
    await click(getButton('Створити issue'));
    await pressEscape();

    expect(screen.getByRole('alert').closest('[lang]')).toHaveAttribute('lang', 'uk');
  });
});

describe('the typed issue', () => {
  it('stays for its question when the dialog is closed and the page is refreshed', async () => {
    await openPage(WITH_QUESTIONS);
    await openDialog();
    type(TITLE, TEXT);
    await pressEscape();
    await advanceTime({ minutes: 1 });
    await openDialog('Issue Q2');
    expect(getTexts()).toEqual(['', 'Pull request #196\n\n> Q2']);

    await pressEscape();
    await openDialog();
    expect(getTexts()).toEqual([TITLE, TEXT]);
  });

  it('is gone with the page when it was not sent', async () => {
    const { openQueue, openItem } = await openPage(WITH_QUESTIONS);
    await openDialog();
    typeIn(getTitleField(), TITLE);
    await openQueue();
    await openItem({ number: WITH_QUESTIONS });
    await openDialog();

    expect(getTexts()).toEqual(['', 'Pull request #196\n\n> Q1']);
  });
});

describe('the focus after the dialog', () => {
  it('stays where the user has put it since then', async () => {
    const { server } = await openPage(WITH_QUESTIONS);
    const heldList = holdIssues(server);
    await fillAndCreate();
    await pressEscape();
    act(() => {
      getCheckbox('Q2').focus();
    });
    await answer(heldList.at(FIRST)?.confirm);

    expect(screen.getByRole('link', { name: LINK_NAME })).toBeVisible();
    expect(getCheckbox('Q2')).toHaveFocus();
  });
});
