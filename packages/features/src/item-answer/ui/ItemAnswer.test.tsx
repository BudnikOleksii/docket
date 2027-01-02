import { cleanup, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { CommentRefusalDto } from '@docket/core/src/api-contract/types.gen';
import type { CommentAnswer, ItemAnswer } from '@docket/core/src/ports/backend-api';

import { ERROR_500, NOT_READABLE } from '../../../test/api-problems';
import { ISSUE_URL, prepareCommentRefusal, prepareIssue } from '../../../test/prepare-issue';
import {
  NOT_ANSWERING,
  prepareMerged,
  preparePullRequest,
  PULL_REQUEST_URL,
} from '../../../test/prepare-pull-request';
import {
  getAlert,
  getField,
  getSendButton,
  openAnswerPage,
  openDialog,
  pressSend,
  type,
} from '../../../test/render-answer';
import { waitForCache } from '../../../test/render-approval';

const TEXT = ' Yes.\n\nGo on. ';
const TOO_LONG = 65_537;
const LAST = -1;
const ADDRESS = { owner: 'owner', repo: 'supertool', number: '230' };
const NOT_KNOWN: ItemAnswer = { code: 'ITEM_NOT_KNOWN', repository: null };
const TRY_AGAIN = 'Try again';
const CHECK = 'Check on GitHub';
const STAYS = 'Your comment is posted. The label that stops the agent is still there.';
const LABEL_NOT_KNOWN =
  'Your comment is posted. It is not known whether the label that stops the agent is gone.';

const QUESTION = prepareIssue({ reason: { code: 'QUESTION_TO_ANSWER' } });
const NO_REASON = prepareIssue({ reason: null, waitingSince: null });
const WAITING = prepareIssue({ repository: NOT_ANSWERING });

/** An API that gives these answers one after the other, and none to the next request. */
const openAnsweringPage = async (
  ...answerList: (CommentAnswer | Error | 'none')[]
): Promise<ReturnType<typeof openAnswerPage>> => {
  const remainingList = [...answerList];
  const page = openAnswerPage({
    commentOnItem: async () => {
      const answer = remainingList.shift();

      if (answer === 'none') {
        throw new Error('no answer');
      }

      if (answer instanceof Error) {
        throw answer;
      }

      return answer ?? new Promise<CommentAnswer>(() => undefined);
    },
  });
  type(TEXT);
  await pressSend();

  return page;
};

/** The text is sent, and the API answers when the test says so. */
const openRunningPage = async () => {
  const answerList: ((answer: CommentAnswer) => void)[] = [];
  const page = openAnswerPage({
    commentOnItem: async () =>
      new Promise((resolve) => {
        answerList.push(resolve);
      }),
  });
  type(TEXT);
  await pressSend();

  return {
    ...page,
    answerRequest: async (answer: CommentAnswer) => {
      answerList.at(LAST)?.(answer);
      await waitForCache();
    },
  };
};

const failWith = async (
  refusal: CommentRefusalDto,
  { locale = 'en', answer = prepareIssue() }: { locale?: LocaleCode; answer?: ItemAnswer } = {},
) => {
  const page = openAnswerPage({ commentOnItem: async () => refusal, locale, answer });
  type(TEXT);
  await pressSend();

  return page;
};

const getAlertText = async (refusal: CommentRefusalDto, locale: LocaleCode): Promise<string> => {
  cleanup();
  await failWith(refusal, { locale });

  return getAlert().textContent;
};

const pressTryAgain = async (): Promise<void> => {
  await pressSend(within(getAlert()).getByRole('button', { name: TRY_AGAIN }));
};

const queryTryAgain = () => within(getAlert()).queryByRole('button', { name: TRY_AGAIN });

describe('the form', () => {
  it.each<{
    name: string;
    answer: ItemAnswer;
    locale: LocaleCode;
    label: string;
    button: string;
    explanation: string;
    resume: boolean;
  }>([
    {
      name: 'a stopped issue',
      answer: prepareIssue(),
      locale: 'en',
      label: 'Your answer',
      button: 'Send and let the agent continue',
      explanation: 'Posts your comment and removes the label that stops the agent.',
      resume: true,
    },
    {
      name: 'a stopped issue',
      answer: prepareIssue(),
      locale: 'uk',
      label: 'Твоя відповідь',
      button: 'Надіслати і дати агенту продовжити',
      explanation: 'Публікує твій коментар і знімає мітку, яка зупиняє агента.',
      resume: true,
    },
    {
      name: 'a question',
      answer: QUESTION,
      locale: 'en',
      label: 'Your answer',
      button: 'Send',
      explanation: 'Posts your comment as the answer to the agent.',
      resume: false,
    },
    {
      name: 'a question',
      answer: QUESTION,
      locale: 'uk',
      label: 'Твоя відповідь',
      button: 'Надіслати',
      explanation: 'Публікує твій коментар як відповідь агенту.',
      resume: false,
    },
    {
      name: 'a pull request',
      answer: preparePullRequest(),
      locale: 'en',
      label: 'Your comment',
      button: 'Comment',
      explanation: 'Posts your comment. No label changes.',
      resume: false,
    },
    {
      name: 'a pull request without a reason',
      answer: preparePullRequest({ reason: null }),
      locale: 'uk',
      label: 'Твій коментар',
      button: 'Прокоментувати',
      explanation: 'Публікує твій коментар. Мітки не змінюються.',
      resume: false,
    },
  ])('of $name in $locale has the button "$button"', async (testCase) => {
    const { comment } = openAnswerPage(testCase);

    expect(getField()).toHaveAccessibleName(testCase.label);
    expect(getSendButton()).toHaveTextContent(testCase.button);
    expect(screen.getByText(testCase.explanation)).toBeInTheDocument();

    type(TEXT);
    await pressSend();

    expect(comment).toHaveBeenCalledExactlyOnceWith({
      ...ADDRESS,
      body: TEXT,
      resume: testCase.resume,
    });
  });

  it.each([
    { name: 'a merged pull request', answer: prepareMerged() },
    { name: 'an item that is not known', answer: NOT_KNOWN },
    { name: 'an issue without a reason', answer: NO_REASON },
  ])('is not there for $name', ({ answer }) => {
    openAnswerPage({ answer });

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it.each<{ name: string; text: string; locale?: LocaleCode; note?: string }>([
    { name: 'nothing', text: '' },
    { name: 'only invisible characters', text: ' \n\u200B' },
    {
      name: 'a marker',
      text: '\n<!-- afk:role=x -->',
      note: 'A text that begins with “<!-- afk:” would count as one of an agent.',
    },
    {
      name: 'a marker',
      text: '\n<!-- afk:role=x -->',
      locale: 'uk',
      note: 'Текст, що починається з «<!-- afk:», вважався б текстом агента.',
    },
    {
      name: 'too much',
      text: 'a'.repeat(TOO_LONG),
      note: 'The text has more than 65,536 characters.',
    },
    {
      name: 'too much',
      text: 'a'.repeat(TOO_LONG),
      locale: 'uk',
      note: 'Текст має понад 65\u00A0536 символів.',
    },
  ])('sends nothing with $name', async ({ text, note, locale }) => {
    const { comment } = openAnswerPage(locale === undefined ? {} : { locale });
    type(text);
    await pressSend();

    expect(comment).not.toHaveBeenCalled();
    expect(getSendButton()).toHaveAttribute('aria-disabled', 'true');
    expect(getField().getAttribute('aria-invalid')).toBe(`${note !== undefined}`);
    expect(getField()).toHaveAccessibleDescription(note ?? '');
  });

  it('can be typed in without GitHub, and sends when GitHub is back', async () => {
    const { comment, show } = openAnswerPage({ answer: WAITING });
    type(TEXT);
    await pressSend();

    expect(comment).not.toHaveBeenCalled();
    expect(getSendButton()).toHaveTextContent('Sending waits for GitHub');

    show(prepareIssue());
    await pressSend();

    expect(comment).toHaveBeenCalledOnce();
  });

  it('says in Ukrainian that sending waits', () => {
    openAnswerPage({ answer: WAITING, locale: 'uk' });

    expect(getSendButton()).toHaveTextContent('Надсилання чекає на GitHub');
  });
});

describe('while it is sent', () => {
  it.each<{ locale: LocaleCode; text: string }>([
    { locale: 'en', text: 'Sending…' },
    { locale: 'uk', text: 'Надсилається…' },
  ])('says "$text", and nothing can be changed or sent', async ({ locale, text }) => {
    const { comment, handleAnswered } = openAnswerPage({ locale });
    type(TEXT);
    const button = getSendButton();
    await pressSend();
    await pressSend();

    expect(comment).toHaveBeenCalledOnce();
    expect(handleAnswered).not.toHaveBeenCalled();
    expect(button).toHaveFocus();
    expect(button).toHaveTextContent(text);
    expect(getField()).toHaveAttribute('readonly');
  });
});

describe('after a success', () => {
  it('tells the page once, and nothing can be pressed until it is gone', async () => {
    const { handleAnswered } = await openAnsweringPage({ isResumed: true });

    expect(handleAnswered).toHaveBeenCalledExactlyOnceWith({
      repositoryName: 'supertool',
      number: '230',
      isResumed: true,
      nextFocus: { kind: 'FIRST_CARD' },
    });
    expect(getSendButton()).toHaveTextContent('Sending…');
  });

  it('tells nobody when the user had left, also not when the page opens again', async () => {
    const { handleAnswered, leave, show, answerRequest } = await openRunningPage();
    leave();
    await answerRequest({ isResumed: true });
    show(prepareIssue());

    expect(handleAnswered).not.toHaveBeenCalled();
    expect(getSendButton()).toHaveTextContent('Send and let the agent continue');
    expect(getField()).toHaveValue('');
  });
});

describe('when the comment is posted and the label stays', () => {
  it.each<{ locale: LocaleCode; refusal: CommentRefusalDto; text: string; hasTryAgain: boolean }>([
    {
      locale: 'en',
      refusal: prepareCommentRefusal(),
      text: `The token may not do this.${STAYS}${CHECK}${TRY_AGAIN}`,
      hasTryAgain: true,
    },
    {
      locale: 'uk',
      refusal: prepareCommentRefusal(),
      text: 'Токен не має на це права.Твій коментар опубліковано. Мітка, яка зупиняє агента, досі стоїть.Перевірити на GitHubСпробувати ще раз',
      hasTryAgain: true,
    },
    {
      locale: 'en',
      refusal: prepareCommentRefusal({ labelState: 'NOT_KNOWN' }),
      text: `The token may not do this.${LABEL_NOT_KNOWN}${CHECK}${TRY_AGAIN}`,
      hasTryAgain: true,
    },
    {
      locale: 'uk',
      refusal: prepareCommentRefusal({ labelState: 'NOT_KNOWN' }),
      text: 'Токен не має на це права.Твій коментар опубліковано. Невідомо, чи знято мітку, яка зупиняє агента.Перевірити на GitHubСпробувати ще раз',
      hasTryAgain: true,
    },
    {
      locale: 'en',
      refusal: prepareCommentRefusal({ code: 'COMMENT_NOT_VALID', gitHubFailureCode: null }),
      text: `Your comment is posted, but it does not count as yours. Check that the token belongs to a login in “humans” of afk.config.json.${CHECK}`,
      hasTryAgain: false,
    },
    {
      locale: 'uk',
      refusal: prepareCommentRefusal({ code: 'COMMENT_NOT_VALID', gitHubFailureCode: null }),
      text: 'Твій коментар опубліковано, але він не вважається твоїм. Перевір, чи токен належить логіну з «humans» у afk.config.json.Перевірити на GitHub',
      hasTryAgain: false,
    },
  ])('says so in $locale: $refusal.code, $refusal.labelState', async (testCase) => {
    await failWith(testCase.refusal, testCase);
    const alert = getAlert();

    expect(alert.textContent).toBe(testCase.text);
    expect(within(alert).getByRole('link')).toHaveAttribute('href', ISSUE_URL);
    expect(alert.querySelector('button') !== null).toBe(testCase.hasTryAgain);
    expect(getField()).toHaveValue('');
  });

  it('asks only for the label with "Try again"', async () => {
    const { comment, handleAnswered } = await openAnsweringPage(prepareCommentRefusal(), {
      isResumed: true,
    });
    await pressTryAgain();

    expect(comment.mock.calls).toEqual([
      [{ ...ADDRESS, body: TEXT, resume: true }],
      [{ ...ADDRESS, body: null, resume: true }],
    ]);
    expect(handleAnswered).toHaveBeenCalledOnce();
  });

  it('keeps the message and the focus while the second attempt runs', async () => {
    await openAnsweringPage(prepareCommentRefusal());
    await pressTryAgain();

    expect(getAlert()).toHaveTextContent(STAYS);
    expect(queryTryAgain()).not.toBeInTheDocument();
    expect(getSendButton()).toHaveFocus();
  });

  it('still says that the comment is posted after more failures', async () => {
    const stillSet = prepareCommentRefusal({ commentState: 'NOT_POSTED' });
    await openAnsweringPage(prepareCommentRefusal(), stillSet, 'none');
    await pressTryAgain();

    expect(getAlert()).toHaveTextContent(STAYS);

    await pressTryAgain();

    expect(getAlert()).toHaveTextContent(LABEL_NOT_KNOWN);
    expect(queryTryAgain()).toBeInTheDocument();
  });

  it('says what went wrong with the attempt that was only about the label', async () => {
    await openAnsweringPage(prepareCommentRefusal(), ERROR_500);
    await pressTryAgain();

    expect(getAlert()).toHaveTextContent(`The API answered with the error 500.${LABEL_NOT_KNOWN}`);
    expect(queryTryAgain()).toBeInTheDocument();
  });

  it('says it in Ukrainian too', async () => {
    let answer: CommentAnswer | undefined = prepareCommentRefusal();
    openAnswerPage({
      locale: 'uk',
      commentOnItem: async () => {
        const current = answer;
        answer = undefined;

        if (current === undefined) {
          throw ERROR_500;
        }

        return current;
      },
    });
    type(TEXT);
    await pressSend();
    await pressSend(within(getAlert()).getByRole('button', { name: 'Спробувати ще раз' }));

    expect(getAlert()).toHaveTextContent(
      'API відповів помилкою 500.Твій коментар опубліковано. Невідомо, чи знято мітку, яка зупиняє агента.',
    );
  });

  it.each<{ locale: LocaleCode; text: string; tryAgain: string }>([
    {
      locale: 'en',
      text: 'The agent has stopped again since your comment. Write a new answer.',
      tryAgain: TRY_AGAIN,
    },
    {
      locale: 'uk',
      text: 'Після твого коментаря агент зупинився знову. Напиши нову відповідь.',
      tryAgain: 'Спробувати ще раз',
    },
  ])('says in $locale that the agent has stopped again', async ({ locale, text, tryAgain }) => {
    openAnswerPage({
      locale,
      commentOnItem: async ({ body }) =>
        body === null
          ? prepareCommentRefusal({ code: 'NOT_ANSWERED', commentState: 'NOT_POSTED' })
          : prepareCommentRefusal(),
    });
    type(TEXT);
    await pressSend();
    await pressSend(within(getAlert()).getByRole('button', { name: tryAgain }));

    expect(getAlert()).toHaveTextContent(text);
    expect(screen.queryByRole('button', { name: tryAgain })).not.toBeInTheDocument();
  });

  it('says it also after a visit to the queue, until the issue is not stopped', async () => {
    const { leave, show } = await failWith(prepareCommentRefusal());
    leave();
    show(prepareIssue());

    expect(getAlert()).toHaveTextContent(STAYS);

    show(QUESTION);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    show(NO_REASON);

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('has no "Try again" while GitHub cannot be reached', async () => {
    const { show } = await failWith(prepareCommentRefusal());
    show(WAITING);

    expect(getAlert()).toHaveTextContent(STAYS);
    expect(queryTryAgain()).not.toBeInTheDocument();
  });
});

describe('when nothing was posted', () => {
  it.each<{ code: CommentRefusalDto['gitHubFailureCode']; en: string; uk: string }>([
    {
      code: 'GITHUB_NOT_ANSWERING',
      en: 'GitHub does not answer.',
      uk: 'GitHub не відповідає.',
    },
    { code: 'TOKEN_REFUSED', en: 'GitHub refuses the token.', uk: 'GitHub відхиляє токен.' },
    {
      code: 'LIMIT_REACHED',
      en: 'The limit of requests to GitHub is reached.',
      uk: 'Ліміт запитів до GitHub вичерпано.',
    },
    { code: 'ACCESS_DENIED', en: 'The token may not do this.', uk: 'Токен не має на це права.' },
    {
      code: 'CONFIG_NOT_READABLE',
      en: 'The afk.config.json of the repository is missing or not valid.',
      uk: 'Файл afk.config.json у репозиторії відсутній або неправильний.',
    },
    {
      code: 'ANSWER_NOT_READABLE',
      en: 'An answer of GitHub cannot be read.',
      uk: 'Відповідь GitHub не вдалося прочитати.',
    },
  ])('says why: $code', async ({ code, en, uk }) => {
    const refusal = prepareCommentRefusal({ commentState: 'NOT_POSTED', gitHubFailureCode: code });

    expect(await getAlertText(refusal, 'en')).toBe(`${en}Your comment is not posted.`);
    expect(await getAlertText(refusal, 'uk')).toBe(`${uk}Твій коментар не опубліковано.`);
  });

  it.each<{ code: CommentRefusalDto['code']; en: string; uk: string }>([
    { code: 'CLOSED', en: 'It is closed on GitHub.', uk: 'На GitHub це вже закрито.' },
    { code: 'ITEM_NOT_KNOWN', en: 'Docket does not know this item.', uk: 'Docket цього не знає.' },
    {
      code: 'NOT_AN_ISSUE',
      en: 'This is a pull request, its label stays.',
      uk: 'Це pull request, його мітка залишається.',
    },
  ])('says what Docket refused: $code', async ({ code, en, uk }) => {
    const refusal = prepareCommentRefusal({
      code,
      commentState: 'NOT_POSTED',
      gitHubFailureCode: null,
    });

    expect(await getAlertText(refusal, 'en')).toBe(`${en}Your comment is not posted.`);
    expect(await getAlertText(refusal, 'uk')).toBe(`${uk}Твій коментар не опубліковано.`);
  });

  it('keeps the text, and the button sends it again', async () => {
    const { comment } = await openAnsweringPage(
      prepareCommentRefusal({ commentState: 'NOT_POSTED' }),
    );

    expect(getField()).toHaveValue(TEXT);

    await pressSend();

    expect(comment).toHaveBeenLastCalledWith({ ...ADDRESS, body: TEXT, resume: true });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each<{ locale: LocaleCode; reason: string; text: string; link: string }>([
    {
      locale: 'en',
      reason: 'The API does not answer.',
      text: 'It is not known whether your comment is posted.',
      link: CHECK,
    },
    {
      locale: 'uk',
      reason: 'API не відповідає.',
      text: 'Невідомо, чи опубліковано твій коментар.',
      link: 'Перевірити на GitHub',
    },
  ])('says in $locale that nobody knows', async ({ locale, reason, text, link }) => {
    openAnswerPage({
      locale,
      answer: preparePullRequest(),
      commentOnItem: async () => {
        throw new Error('no answer');
      },
    });
    type(TEXT);
    await pressSend();

    expect(getAlert().textContent).toBe(`${reason}${text}${link}`);
    expect(within(getAlert()).getByRole('link', { name: link })).toHaveAttribute(
      'href',
      PULL_REQUEST_URL,
    );
    expect(getField()).toHaveValue(TEXT);
  });

  it.each<{ locale: LocaleCode; error: Error; text: string }>([
    {
      locale: 'en',
      error: ERROR_500,
      text: 'The API answered with the error 500.It is not known whether your comment is posted.',
    },
    {
      locale: 'uk',
      error: ERROR_500,
      text: 'API відповів помилкою 500.Невідомо, чи опубліковано твій коментар.',
    },
    {
      locale: 'en',
      error: NOT_READABLE,
      text: 'The answer of the API cannot be read.It is not known whether your comment is posted.',
    },
    {
      locale: 'uk',
      error: NOT_READABLE,
      text: 'Відповідь API не вдалося прочитати.Невідомо, чи опубліковано твій коментар.',
    },
  ])('says "$text"', async ({ locale, error, text }) => {
    openAnswerPage({
      locale,
      commentOnItem: async () => {
        throw error;
      },
    });
    type(TEXT);
    await pressSend();

    expect(getAlert().textContent).toContain(text);
    expect(getField()).toHaveValue(TEXT);
  });

  it('says it is not known when GitHub did not answer to the comment', async () => {
    await failWith(
      prepareCommentRefusal({
        commentState: 'NOT_KNOWN',
        gitHubFailureCode: 'GITHUB_NOT_ANSWERING',
      }),
    );

    expect(getAlert().textContent).toBe(
      `GitHub does not answer.It is not known whether your comment is posted.${CHECK}`,
    );
  });

  it('was sent by a page that was left', async () => {
    const { leave, show, answerRequest } = await openRunningPage();
    leave();
    show(prepareIssue());

    expect(getSendButton()).toHaveTextContent('Sending…');

    await answerRequest(prepareCommentRefusal({ commentState: 'NOT_POSTED' }));

    expect(getField()).toHaveValue(TEXT);
    expect(getAlert()).toHaveTextContent('Your comment is not posted.');
  });
});

describe('the text', () => {
  it('stays over a refresh and a visit to another item, which has its own', () => {
    const { show, leave } = openAnswerPage();
    type(TEXT);
    show(prepareIssue({ title: 'new' }));
    leave();
    show(preparePullRequest(), '229');

    expect(getField()).toHaveValue('');

    show(prepareIssue(), '230');

    expect(getField()).toHaveValue(TEXT);
  });

  it('stays when the reason goes away, and can be sent without the label', async () => {
    const { comment, show } = openAnswerPage();
    type(TEXT);
    show(NO_REASON);

    expect(getField()).toHaveValue(TEXT);
    expect(getSendButton()).toHaveAccessibleName('Send');

    await pressSend();

    expect(comment).toHaveBeenCalledExactlyOnceWith({ ...ADDRESS, body: TEXT, resume: false });
  });
});

describe('the dialog', () => {
  it.each<{ locale: LocaleCode; answer: ItemAnswer; button: string; name: string }>([
    { locale: 'en', answer: prepareIssue(), button: 'Answer', name: 'Your answer' },
    { locale: 'uk', answer: prepareIssue(), button: 'Відповісти', name: 'Твоя відповідь' },
  ])('is named "$name" and has the same text', ({ button, name, ...options }) => {
    openAnswerPage(options);
    const dialog = openDialog(button);
    const field = dialog.getByRole<HTMLTextAreaElement>('textbox', { name });

    expect(screen.getByRole('dialog', { name })).toBeInTheDocument();
    expect(field).toHaveFocus();

    type(TEXT, field);

    expect(getField()).toHaveValue(TEXT);
  });

  it('is gone after its button, and opens again with the text', async () => {
    openAnswerPage();
    const dialog = openDialog();
    type(TEXT, dialog.getByRole<HTMLTextAreaElement>('textbox'));
    await pressSend(dialog.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(openDialog().getByRole('textbox')).toHaveValue(TEXT);
  });

  it('says the same as the bar after a failure', async () => {
    const setFocus = vi.fn<() => void>();
    openAnswerPage({ commentOnItem: async () => prepareCommentRefusal() });
    const dialog = openDialog();
    type(TEXT, dialog.getByRole<HTMLTextAreaElement>('textbox'));
    await pressSend(dialog.getByRole('button', { name: /^Send/u }));

    expect(dialog.getByRole('alert')).toHaveTextContent(STAYS);
    expect(screen.getAllByRole('button', { name: TRY_AGAIN, hidden: true })).toHaveLength(
      screen.getAllByRole('alert', { hidden: true }).length,
    );

    dialog.getByRole('button', { name: /^Send/u }).addEventListener('focus', setFocus);
    await pressSend(dialog.getByRole('button', { name: TRY_AGAIN }));

    expect(setFocus).toHaveBeenCalledOnce();
  });
});
