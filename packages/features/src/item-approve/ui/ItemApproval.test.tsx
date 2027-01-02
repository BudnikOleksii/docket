import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { ApprovalRefusalDto } from '@docket/core/src/api-contract/types.gen';
import type { ApprovalAnswer, ItemAnswer } from '@docket/core/src/ports/backend-api';

import { ERROR_500, NOT_READABLE } from '../../../test/api-problems';
import {
  NEW_SHA,
  NOT_ANSWERING,
  PASSED,
  prepareMerged,
  prepareMoved,
  preparePullRequest,
  prepareRefusal,
  PULL_REQUEST_URL,
  READ_SHA,
} from '../../../test/prepare-pull-request';
import {
  CONTENT,
  getApproveButton,
  openPage,
  press,
  waitForCache,
} from '../../../test/render-approval';

const APPROVE_READ = 'Approve commit 0bf46d3';
const APPROVE_NEW = 'Approve commit 3b279fe';
const MOVED_TEXT = 'There is a new commit, 3b279fe. The page showed 0bf46d3.';
const TRY_AGAIN = 'Try again';
const CHECK = 'Check on GitHub';
const NOTHING = 0;
const LAST = -1;
const NOT_KNOWN: ItemAnswer = { code: 'ITEM_NOT_KNOWN', repository: null };

const queryButton = () => screen.queryByRole('button');

/** An API that answers the last approval only when the test says so. */
const openWaitingPage = async () => {
  const answerList: ((answer: ApprovalAnswer) => void)[] = [];
  const page = openPage({
    approveItem: async () =>
      new Promise<ApprovalAnswer>((resolve) => {
        answerList.push(resolve);
      }),
  });
  await press();

  return {
    ...page,
    answerLast: async (answer: ApprovalAnswer) => {
      answerList.at(LAST)?.(answer);
      await waitForCache();
    },
  };
};

const failWith = async (refusal: ApprovalRefusalDto, locale: LocaleCode = 'en') => {
  cleanup();
  const page = openPage({ approveItem: async () => refusal, locale });
  await press();

  return page;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the button', () => {
  it.each<{ locale: LocaleCode; name: string; explanation: string }>([
    {
      locale: 'en',
      name: APPROVE_READ,
      explanation:
        'Marks this commit as approved on GitHub. A new commit needs a new approval. Docket does not merge.',
    },
    {
      locale: 'uk',
      name: 'Схвалити коміт 0bf46d3',
      explanation:
        'Позначає цей коміт на GitHub як схвалений. Новий коміт потребує нового схвалення. Docket не мерджить.',
    },
  ])('names the shown commit: "$name"', ({ locale, name, explanation }) => {
    openPage({ locale });

    expect(screen.getByRole('button', { name })).not.toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(explanation)).toBeInTheDocument();
  });

  it('sends the full SHA', async () => {
    const { approve } = openPage();
    await press();

    expect(approve).toHaveBeenCalledExactlyOnceWith({
      owner: 'owner',
      repo: 'supertool',
      number: '229',
      headSha: READ_SHA,
    });
  });

  it.each<{ state: string; answer: ItemAnswer }>([
    { state: 'no reason', answer: preparePullRequest({ reason: null }) },
    {
      state: 'a question',
      answer: preparePullRequest({ reason: { code: 'QUESTION_TO_ANSWER' } }),
    },
    { state: 'a merge', answer: prepareMerged() },
    { state: 'an unknown item', answer: NOT_KNOWN },
  ])('is missing with $state, and the content stays', ({ answer }) => {
    openPage({ answer });

    expect(queryButton()).not.toBeInTheDocument();
    expect(screen.getByText(CONTENT)).toBeVisible();
  });
});

describe('a running approval', () => {
  it.each<{ locale: LocaleCode; name: string }>([
    { locale: 'en', name: 'Approving commit 0bf46d3…' },
    { locale: 'uk', name: 'Коміт 0bf46d3 схвалюється…' },
  ])('says "$name", keeps the focus and is sent once', async ({ locale, name }) => {
    const { approve, handleApproved } = openPage({ locale });
    await press();
    await press();
    const button = screen.getByRole('button', { name });

    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveFocus();
    expect(approve).toHaveBeenCalledOnce();
    expect(handleApproved).not.toHaveBeenCalled();
  });

  it('is known to a page that is opened again, and its success is reported once', async () => {
    const { approve, handleApproved, leave, show, answerLast } = await openWaitingPage();
    leave();
    show(preparePullRequest());
    await press();

    expect(approve).toHaveBeenCalledOnce();

    await answerLast({ headSha: READ_SHA });
    await press();

    expect(handleApproved).toHaveBeenCalledExactlyOnceWith({
      repositoryName: 'supertool',
      number: '229',
      headSha: READ_SHA,
      nextFocus: { kind: 'FIRST_CARD' },
    });
    expect(approve).toHaveBeenCalledOnce();
  });

  it('reports nothing to a page that is opened after the success', async () => {
    const { handleApproved, leave, show, answerLast } = await openWaitingPage();
    leave();
    await answerLast({ headSha: READ_SHA });
    show(preparePullRequest());

    expect(handleApproved).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: APPROVE_READ })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('keeps its button when a refresh brings the merged pull request', async () => {
    const { show } = openPage();
    await press();
    show(prepareMerged());

    expect(getApproveButton()).toHaveTextContent('Approving commit 0bf46d3…');
  });
});

describe('a moved head', () => {
  it.each<{ locale: LocaleCode; textList: string[]; link: string; name: string }>([
    {
      locale: 'en',
      textList: [MOVED_TEXT, 'Wait for the review of this commit.'],
      link: 'What changed on GitHub',
      name: APPROVE_NEW,
    },
    {
      locale: 'uk',
      textList: [
        'Є новий коміт, 3b279fe. На сторінці був 0bf46d3.',
        'Зачекай на рев’ю цього коміту.',
      ],
      link: 'Що змінилося, на GitHub',
      name: 'Схвалити коміт 3b279fe',
    },
  ])('is named with a link to the difference: $textList.0', async (testCase) => {
    await failWith(prepareMoved(), testCase.locale);

    testCase.textList.forEach((text) => {
      expect(document.body).toHaveTextContent(text);
    });

    expect(screen.getByRole('link').textContent).toBe(testCase.link);
    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      `https://github.com/owner/supertool/compare/${READ_SHA}..${NEW_SHA}`,
    );
    expect(screen.getByRole('button', { name: testCase.name })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps the notice while the answer has the old commit', async () => {
    const { approve, show } = await failWith(prepareMoved());
    show(preparePullRequest({ fileCount: 4 }));
    await press();

    expect(screen.getByRole('status')).toHaveTextContent(MOVED_TEXT);
    expect(getApproveButton()).toHaveTextContent(APPROVE_NEW);
    expect(approve).toHaveBeenCalledOnce();
  });

  it('that a refresh brings waits for its review and is approved with its own SHA', async () => {
    const { approve, show } = openPage();
    const waitingList = [
      preparePullRequest({ headSha: NEW_SHA, headReview: null, reason: null }),
      preparePullRequest({
        headSha: NEW_SHA,
        headReview: { ...PASSED, state: 'CHANGES_REQUESTED' },
        reason: { code: 'AGENT_STOPPED', itemIdList: [], reportSentence: null },
      }),
    ];

    waitingList.forEach((answer) => {
      show(answer);

      expect(screen.getByRole('status')).toHaveTextContent(MOVED_TEXT);
      expect(getApproveButton()).toHaveAttribute('aria-disabled', 'true');
    });

    show(preparePullRequest({ headSha: NEW_SHA }));

    expect(screen.getByRole('status')).toHaveTextContent(MOVED_TEXT);

    await press();

    expect(approve).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ headSha: NEW_SHA }));
  });

  it('has only the notice when the new commit needs no approval', () => {
    const { show } = openPage();
    show(preparePullRequest({ headSha: NEW_SHA, reason: null }));

    expect(queryButton()).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(MOVED_TEXT);
  });

  it.each<{ labelState: 'NOT_KNOWN' | 'SET'; locale: LocaleCode; text: string; link: string }>([
    {
      labelState: 'SET',
      locale: 'en',
      text: 'The approval label is on the pull request.',
      link: CHECK,
    },
    {
      labelState: 'SET',
      locale: 'uk',
      text: 'Мітка схвалення є на pull request.',
      link: 'Перевірити на GitHub',
    },
    {
      labelState: 'NOT_KNOWN',
      locale: 'en',
      text: 'It is not known whether the approval label is set.',
      link: CHECK,
    },
    {
      labelState: 'NOT_KNOWN',
      locale: 'uk',
      text: 'Невідомо, чи поставлено мітку схвалення.',
      link: 'Перевірити на GitHub',
    },
  ])('also says "$text"', async ({ labelState, locale, text, link }) => {
    await failWith(prepareMoved({ labelState, gitHubFailureCode: 'ACCESS_DENIED' }), locale);

    expect(screen.getByText(text)).toBeVisible();
    expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', PULL_REQUEST_URL);
    expect(screen.getAllByRole('button')).toEqual([getApproveButton()]);
  });

  it.each<{ state: string; answer: ItemAnswer }>([
    { state: 'was merged without a review', answer: prepareMerged() },
    { state: 'is not known any more', answer: NOT_KNOWN },
  ])('has neither notice nor button when the pull request $state', async ({ answer }) => {
    const { show } = await failWith(prepareMoved());
    show(answer);

    expect(queryButton()).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText(CONTENT)).toBeVisible();
  });

  it('keeps the notice while approving waits for GitHub', async () => {
    const { show } = await failWith(prepareMoved());
    show(preparePullRequest({ repository: NOT_ANSWERING }));

    expect(getApproveButton()).toHaveTextContent('Approving waits for GitHub');
    expect(screen.getByRole('status')).toHaveTextContent(MOVED_TEXT);
  });

  it('without the new head is a failure', async () => {
    await failWith(prepareMoved({ headSha: null }));

    expect(screen.getByRole('alert')).toHaveTextContent('An answer of GitHub cannot be read.');
  });
});

describe('a refusal', () => {
  const NOT_SET = 'The approval label is not set.';
  const NOT_SET_UK = 'Мітку схвалення не поставлено.';

  it.each<{ refusal: Partial<ApprovalRefusalDto>; en: string; uk: string }>([
    {
      refusal: { gitHubFailureCode: 'GITHUB_NOT_ANSWERING' },
      en: `GitHub does not answer.${NOT_SET}`,
      uk: `GitHub не відповідає.${NOT_SET_UK}`,
    },
    {
      refusal: { gitHubFailureCode: 'TOKEN_REFUSED' },
      en: `GitHub refuses the token.${NOT_SET}`,
      uk: `GitHub відхиляє токен.${NOT_SET_UK}`,
    },
    {
      refusal: { gitHubFailureCode: 'LIMIT_REACHED' },
      en: `The limit of requests to GitHub is reached.${NOT_SET}`,
      uk: `Ліміт запитів до GitHub вичерпано.${NOT_SET_UK}`,
    },
    {
      refusal: { gitHubFailureCode: 'ACCESS_DENIED' },
      en: `The token may not do this.${NOT_SET}`,
      uk: `Токен не має на це права.${NOT_SET_UK}`,
    },
    {
      refusal: { gitHubFailureCode: 'CONFIG_NOT_READABLE' },
      en: `The afk.config.json of the repository is missing or not valid.${NOT_SET}`,
      uk: `Файл afk.config.json у репозиторії відсутній або неправильний.${NOT_SET_UK}`,
    },
    {
      refusal: { gitHubFailureCode: 'ANSWER_NOT_READABLE' },
      en: `An answer of GitHub cannot be read.${NOT_SET}`,
      uk: `Відповідь GitHub не вдалося прочитати.${NOT_SET_UK}`,
    },
    {
      refusal: { code: 'APPROVAL_NOT_VALID', gitHubFailureCode: null },
      en: `The label would not count as your approval. Check that the token belongs to a login in “humans” of afk.config.json.${NOT_SET}`,
      uk: `Мітка не вважалася б твоїм схваленням. Перевір, чи токен належить логіну з «humans» у afk.config.json.${NOT_SET_UK}`,
    },
  ])('can be tried again: "$en"', async ({ refusal, en, uk }) => {
    await failWith(prepareRefusal(refusal));

    expect(screen.getByRole('alert').textContent).toBe(`${en}${TRY_AGAIN}`);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();

    await failWith(prepareRefusal(refusal), 'uk');

    expect(screen.getByRole('alert').textContent).toBe(`${uk}Спробувати ще раз`);
  });

  it.each<{ code: ApprovalRefusalDto['code']; en: string; uk: string }>([
    { code: 'CLOSED', en: 'The pull request is closed.', uk: 'Pull request закрито.' },
    {
      code: 'NOT_REVIEWED',
      en: 'The review of this commit has not passed.',
      uk: 'Рев’ю цього коміту не пройдено.',
    },
    {
      code: 'NOTHING_TO_APPROVE',
      en: 'This pull request needs no approval now.',
      uk: 'Цей pull request зараз не потребує схвалення.',
    },
  ])('of Docket cannot: "$en"', async ({ code, en, uk }) => {
    const refusal = prepareRefusal({ code, gitHubFailureCode: null });
    await failWith(refusal);

    expect(screen.getByRole('alert').textContent).toBe(en);

    await failWith(refusal, 'uk');

    expect(screen.getByRole('alert').textContent).toBe(uk);
  });

  it('says that the label is not known when Docket does not know the pull request', async () => {
    const refusal = prepareRefusal({ code: 'ITEM_NOT_KNOWN', labelState: 'NOT_KNOWN' });
    await failWith(refusal);

    expect(screen.getByRole('alert').textContent).toBe(
      `Docket does not know this pull request.It is not known whether the approval label is set.${CHECK}`,
    );

    await failWith(refusal, 'uk');

    expect(screen.getByRole('alert')).toHaveTextContent('Docket не знає цього pull request.');
  });

  it.each<{ labelState: 'NOT_KNOWN' | 'SET'; en: string; uk: string }>([
    {
      labelState: 'NOT_KNOWN',
      en: 'It is not known whether the approval label is set.',
      uk: 'Невідомо, чи поставлено мітку схвалення.',
    },
    {
      labelState: 'SET',
      en: 'The approval label is on the pull request, but Docket could not confirm it.',
      uk: 'Мітка схвалення є на pull request, але Docket не зміг її підтвердити.',
    },
  ])('links to GitHub: "$en"', async ({ labelState, en, uk }) => {
    await failWith(prepareRefusal({ labelState }));

    expect(screen.getByText(en)).toBeVisible();
    expect(screen.getByRole('link', { name: CHECK })).toHaveAttribute('href', PULL_REQUEST_URL);
    expect(screen.getByRole('button', { name: TRY_AGAIN })).toBeVisible();

    await failWith(prepareRefusal({ labelState }), 'uk');

    expect(screen.getByText(uk)).toBeVisible();
  });

  it.each<{ locale: LocaleCode; error?: Error; text: string }>([
    {
      locale: 'en',
      text: `The API does not answer.It is not known whether the approval label is set.${CHECK}${TRY_AGAIN}`,
    },
    {
      locale: 'uk',
      text: 'API не відповідає.Невідомо, чи поставлено мітку схвалення.Перевірити на GitHubСпробувати ще раз',
    },
    {
      locale: 'en',
      error: ERROR_500,
      text: `The API answered with the error 500.It is not known whether the approval label is set.${CHECK}${TRY_AGAIN}`,
    },
    {
      locale: 'uk',
      error: ERROR_500,
      text: 'API відповів помилкою 500.Невідомо, чи поставлено мітку схвалення.Перевірити на GitHubСпробувати ще раз',
    },
    {
      locale: 'en',
      error: NOT_READABLE,
      text: `The answer of the API cannot be read.It is not known whether the approval label is set.${CHECK}${TRY_AGAIN}`,
    },
    {
      locale: 'uk',
      error: NOT_READABLE,
      text: 'Відповідь API не вдалося прочитати.Невідомо, чи поставлено мітку схвалення.Перевірити на GitHubСпробувати ще раз',
    },
  ])('without a readable answer says "$text"', async ({ locale, error, text }) => {
    openPage({
      locale,
      approveItem: async () => {
        throw error ?? new Error('no answer');
      },
    });
    await press();

    expect(screen.getByRole('alert').textContent).toBe(text);
  });
});

describe('another try', () => {
  it('sends the same SHA, without the alert and with the focus on the button', async () => {
    const { approve, answerLast } = await openWaitingPage();
    await answerLast(prepareRefusal());
    await press(screen.getByRole('button', { name: TRY_AGAIN }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(getApproveButton()).toHaveFocus();
    expect(approve.mock.calls.map(([{ headSha }]) => headSha)).toEqual([READ_SHA, READ_SHA]);
  });

  it('can succeed', async () => {
    const { handleApproved, answerLast } = await openWaitingPage();
    await answerLast(prepareRefusal());
    await press(screen.getByRole('button', { name: TRY_AGAIN }));
    await answerLast({ headSha: READ_SHA });

    expect(handleApproved).toHaveBeenCalledOnce();
  });

  it.each([
    { state: 'shows another commit', item: preparePullRequest({ headSha: NEW_SHA }) },
    { state: 'needs no approval', item: preparePullRequest({ reason: null }) },
  ])('is not offered when the page $state', async ({ item }) => {
    const { show } = await failWith(prepareRefusal());
    show(item);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('is not offered while approving waits for GitHub', async () => {
    const { show } = await failWith(prepareRefusal({ gitHubFailureCode: 'LIMIT_REACHED' }));
    show(preparePullRequest({ repository: NOT_ANSWERING }));

    expect(screen.getByRole('alert')).toHaveTextContent('The limit of requests');
    expect(screen.getAllByRole('button')).toEqual([getApproveButton()]);
    expect(getApproveButton()).toHaveTextContent('Approving waits for GitHub');
  });
});

describe('while GitHub does not answer', () => {
  it.each<{ locale: LocaleCode; name: string }>([
    { locale: 'en', name: 'Approving waits for GitHub' },
    { locale: 'uk', name: 'Схвалення чекає на GitHub' },
  ])('the button says "$name" and sends nothing', async ({ locale, name }) => {
    const { approve } = openPage({
      answer: preparePullRequest({ repository: NOT_ANSWERING }),
      locale,
    });
    await press();

    expect(screen.getByRole('button', { name })).toHaveAttribute('aria-disabled', 'true');
    expect(approve).toHaveBeenCalledTimes(NOTHING);
    expect(screen.getByText(CONTENT)).toBeVisible();
  });

  it('it works again after an answer without a failure', () => {
    const { show } = openPage({ answer: preparePullRequest({ repository: NOT_ANSWERING }) });
    show(preparePullRequest());

    expect(screen.getByRole('button', { name: APPROVE_READ })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });
});
