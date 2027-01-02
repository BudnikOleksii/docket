import type { FC, Ref } from 'react';

import { useTranslations } from 'use-intl';

import { ISSUE_REFUSAL_CODE } from '@docket/config/src/decision/issue-refusal-code';
import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';
import { ApiProblemText } from '@docket/entities/src/item/ui/ApiProblemText';
import { Alert, ALERT_TONE } from '@docket/ui/src/alert/Alert';

import type { IssueMessage, Refusal } from '../lib/get-issue-message';

import { ISSUE_MESSAGE } from '../lib/get-issue-message';
import { getIssueListUrl, getIssueUrl } from '../lib/get-issue-url';
import classes from './IssueCreate.module.scss';

export interface IssueAlertProps {
  message: IssueMessage;
  /** The address on GitHub. */
  pullRequestUrl: string;
  ref?: Ref<HTMLDivElement> | undefined;
}

const MESSAGE_KEY_BY_KIND = {
  [ISSUE_MESSAGE.Exists]: 'message.exists',
  [ISSUE_MESSAGE.NotStored]: 'message.notStored',
  [ISSUE_MESSAGE.NotCreated]: 'message.notCreated',
  [ISSUE_MESSAGE.NotKnown]: 'message.notKnown',
} as const;

const REASON_KEY_BY_GITHUB_FAILURE = {
  [REPOSITORY_FAILURE_CODE.GitHubNotAnswering]: 'gitHubFailure.gitHubNotAnswering',
  [REPOSITORY_FAILURE_CODE.TokenRefused]: 'gitHubFailure.tokenRefused',
  [REPOSITORY_FAILURE_CODE.LimitReached]: 'gitHubFailure.limitReached',
  [REPOSITORY_FAILURE_CODE.AccessDenied]: 'gitHubFailure.accessDenied',
  [REPOSITORY_FAILURE_CODE.ConfigNotReadable]: 'gitHubFailure.configNotReadable',
  [REPOSITORY_FAILURE_CODE.AnswerNotReadable]: 'gitHubFailure.answerNotReadable',
} as const;

const REASON_KEY_BY_CODE = {
  [ISSUE_REFUSAL_CODE.ItemNotKnown]: 'reason.changed',
  [ISSUE_REFUSAL_CODE.NotMerged]: 'reason.changed',
  [ISSUE_REFUSAL_CODE.NotARow]: 'reason.changed',
  [ISSUE_REFUSAL_CODE.KeyNotKnown]: 'reason.changed',
  [ISSUE_REFUSAL_CODE.HasQuestions]: 'reason.changed',
  // Both come with a number. Without it there is nothing to say about the issue.
  [ISSUE_REFUSAL_CODE.IssueExists]: 'gitHubFailure.answerNotReadable',
  [ISSUE_REFUSAL_CODE.NotStored]: 'gitHubFailure.answerNotReadable',
} as const;

const getReasonKey = (refusal: Refusal) =>
  refusal.code === ISSUE_REFUSAL_CODE.GitHubFailed
    ? REASON_KEY_BY_GITHUB_FAILURE[
        refusal.gitHubFailureCode ?? REPOSITORY_FAILURE_CODE.AnswerNotReadable
      ]
    : REASON_KEY_BY_CODE[refusal.code];

/** Why the issue is not confirmed, and where to look for it. */
export const IssueAlert: FC<IssueAlertProps> = ({ message, pullRequestUrl, ref }) => {
  const translate = useTranslations(I18N_NAMESPACE.issueCreate);

  return (
    <Alert ref={ref} tone={ALERT_TONE.Error}>
      <span className={classes['lines']}>
        {'refusal' in message && (
          <span>
            {message.refusal === undefined ? (
              <ApiProblemText problem={message.problem} />
            ) : (
              translate(getReasonKey(message.refusal))
            )}
          </span>
        )}
        <span>{translate(MESSAGE_KEY_BY_KIND[message.kind])}</span>
        {'issueNumber' in message && (
          <span>
            <a href={getIssueUrl(pullRequestUrl, message.issueNumber)}>
              {translate('link', { number: `${message.issueNumber}` })}
            </a>
          </span>
        )}
        {message.kind === ISSUE_MESSAGE.NotKnown && (
          <span>
            <a href={getIssueListUrl(pullRequestUrl)}>{translate('issueList')}</a>
          </span>
        )}
      </span>
    </Alert>
  );
};
