import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { COMMENT_REFUSAL_CODE } from '@docket/config/src/decision/comment-refusal-code';
import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';
import { ApiProblemText } from '@docket/entities/src/item/ui/ApiProblemText';
import { Alert, ALERT_TONE } from '@docket/ui/src/alert/Alert';

import type { AnswerMessage, Refusal } from '../lib/get-answer-message';
import type { OpenAnswer } from './use-answer';

import { ANSWER_MESSAGE } from '../lib/get-answer-message';
import classes from './ItemAnswer.module.scss';

export interface AnswerAlertProps {
  answer: OpenAnswer;
  /** The pressed button goes away, so the focus needs another place. */
  onTryAgain: () => void;
}

const MESSAGE_KEY_BY_KIND = {
  [ANSWER_MESSAGE.NotPosted]: 'notPosted',
  [ANSWER_MESSAGE.NotKnown]: 'notKnown',
  [ANSWER_MESSAGE.LabelStays]: 'posted.labelStays',
  [ANSWER_MESSAGE.LabelNotKnown]: 'posted.labelNotKnown',
  [ANSWER_MESSAGE.StoppedAgain]: 'posted.stoppedAgain',
  [ANSWER_MESSAGE.NotCounted]: 'posted.notCounted',
} as const;

const MESSAGE_KEY_BY_GITHUB_FAILURE = {
  [REPOSITORY_FAILURE_CODE.GitHubNotAnswering]: 'gitHubFailure.gitHubNotAnswering',
  [REPOSITORY_FAILURE_CODE.TokenRefused]: 'gitHubFailure.tokenRefused',
  [REPOSITORY_FAILURE_CODE.LimitReached]: 'gitHubFailure.limitReached',
  [REPOSITORY_FAILURE_CODE.AccessDenied]: 'gitHubFailure.accessDenied',
  [REPOSITORY_FAILURE_CODE.ConfigNotReadable]: 'gitHubFailure.configNotReadable',
  [REPOSITORY_FAILURE_CODE.AnswerNotReadable]: 'gitHubFailure.answerNotReadable',
} as const;

/** The messages of the other codes have the reason in them. */
const REASON_KEY_BY_CODE = {
  [COMMENT_REFUSAL_CODE.ItemNotKnown]: 'refusal.itemNotKnown',
  [COMMENT_REFUSAL_CODE.Closed]: 'refusal.closed',
  [COMMENT_REFUSAL_CODE.NotAnIssue]: 'refusal.notAnIssue',
  [COMMENT_REFUSAL_CODE.NotAnswered]: undefined,
  [COMMENT_REFUSAL_CODE.CommentNotValid]: undefined,
} as const;

const getReasonKey = (refusal: Refusal) =>
  refusal.code === COMMENT_REFUSAL_CODE.GitHubFailed
    ? MESSAGE_KEY_BY_GITHUB_FAILURE[
        refusal.gitHubFailureCode ?? REPOSITORY_FAILURE_CODE.AnswerNotReadable
      ]
    : REASON_KEY_BY_CODE[refusal.code];

const checkIsLabelLeft = ({ kind }: AnswerMessage): boolean =>
  kind === ANSWER_MESSAGE.LabelStays || kind === ANSWER_MESSAGE.LabelNotKnown;

/** What is said about the last attempt. */
export const AnswerAlert: FC<AnswerAlertProps> = ({ answer, onTryAgain }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemAnswer);
  const { message, itemUrl, isWaiting, removeLabel } = answer;

  if (message === undefined) {
    return null;
  }

  const { refusal, problem } = message;
  const reasonKey = refusal && getReasonKey(refusal);

  const handleTryAgain = (): void => {
    onTryAgain();
    removeLabel();
  };

  return (
    <Alert
      tone={ALERT_TONE.Error}
      {...(checkIsLabelLeft(message) &&
        !isWaiting && { action: { label: translate('tryAgain'), onClick: handleTryAgain } })}
    >
      <span className={classes['lines']}>
        {refusal === undefined && (
          <span>
            <ApiProblemText problem={problem} />
          </span>
        )}
        {reasonKey !== undefined && <span>{translate(reasonKey)}</span>}
        <span>{translate(MESSAGE_KEY_BY_KIND[message.kind])}</span>
        {message.kind !== ANSWER_MESSAGE.NotPosted && (
          <span>
            <a href={itemUrl}>{translate('checkOnGitHub')}</a>
          </span>
        )}
      </span>
    </Alert>
  );
};
