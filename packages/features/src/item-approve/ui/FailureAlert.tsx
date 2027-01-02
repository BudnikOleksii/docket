import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { APPROVAL_REFUSAL_CODE } from '@docket/config/src/decision/approval-refusal-code';
import { LABEL_STATE } from '@docket/config/src/decision/label-state';
import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';
import type { ApprovalRefusalDto } from '@docket/core/src/api-contract/types.gen';
import { ApiProblemText } from '@docket/entities/src/item/ui/ApiProblemText';
import { Alert, ALERT_TONE } from '@docket/ui/src/alert/Alert';

import type { Failure } from './use-attempts';

import classes from './ItemApproval.module.scss';
import { LabelNote } from './LabelNote';

export interface FailureAlertProps {
  failure: Pick<Failure, 'problem' | 'refusal'>;
  /** The address on GitHub. */
  pullRequestUrl: string;
  /** Undefined while an approval has to wait. */
  onTryAgain: (() => void) | undefined;
}

const MESSAGE_KEY_BY_CODE = {
  [APPROVAL_REFUSAL_CODE.ItemNotKnown]: 'refusal.itemNotKnown',
  [APPROVAL_REFUSAL_CODE.Closed]: 'refusal.closed',
  [APPROVAL_REFUSAL_CODE.NotReviewed]: 'refusal.notReviewed',
  [APPROVAL_REFUSAL_CODE.NothingToApprove]: 'refusal.nothingToApprove',
  [APPROVAL_REFUSAL_CODE.ApprovalNotValid]: 'refusal.approvalNotValid',
  // Without the new head there is nothing to say about it.
  [APPROVAL_REFUSAL_CODE.HeadMoved]: 'gitHubFailure.answerNotReadable',
} as const;

const MESSAGE_KEY_BY_GITHUB_FAILURE = {
  [REPOSITORY_FAILURE_CODE.GitHubNotAnswering]: 'gitHubFailure.gitHubNotAnswering',
  [REPOSITORY_FAILURE_CODE.TokenRefused]: 'gitHubFailure.tokenRefused',
  [REPOSITORY_FAILURE_CODE.LimitReached]: 'gitHubFailure.limitReached',
  [REPOSITORY_FAILURE_CODE.AccessDenied]: 'gitHubFailure.accessDenied',
  [REPOSITORY_FAILURE_CODE.ConfigNotReadable]: 'gitHubFailure.configNotReadable',
  [REPOSITORY_FAILURE_CODE.AnswerNotReadable]: 'gitHubFailure.answerNotReadable',
} as const;

const getReasonKey = (refusal: ApprovalRefusalDto) =>
  refusal.code === APPROVAL_REFUSAL_CODE.GitHubFailed
    ? MESSAGE_KEY_BY_GITHUB_FAILURE[
        refusal.gitHubFailureCode ?? REPOSITORY_FAILURE_CODE.AnswerNotReadable
      ]
    : MESSAGE_KEY_BY_CODE[refusal.code];

const LABEL_MESSAGE_KEY = {
  [LABEL_STATE.Set]: 'label.notConfirmed',
  [LABEL_STATE.NotSet]: 'label.notSet',
  [LABEL_STATE.NotKnown]: 'label.notKnown',
} as const;

/** The other refusals come before GitHub is asked for anything that a second attempt could change. */
const checkIsRepeatable = (refusal: ApprovalRefusalDto | undefined): boolean =>
  refusal === undefined ||
  refusal.code === APPROVAL_REFUSAL_CODE.GitHubFailed ||
  refusal.code === APPROVAL_REFUSAL_CODE.ApprovalNotValid;

export const FailureAlert: FC<FailureAlertProps> = ({
  failure: { refusal, problem },
  pullRequestUrl,
  onTryAgain,
}) => {
  const translate = useTranslations(I18N_NAMESPACE.itemApprove);
  const labelState = refusal?.labelState ?? LABEL_STATE.NotKnown;
  const isNotSet = labelState === LABEL_STATE.NotSet;
  const isRepeatable = checkIsRepeatable(refusal);

  return (
    <Alert
      tone={ALERT_TONE.Error}
      {...(isRepeatable &&
        onTryAgain !== undefined && {
          action: { label: translate('tryAgain'), onClick: onTryAgain },
        })}
    >
      <span className={classes['lines']}>
        <span>
          {refusal === undefined ? (
            <ApiProblemText problem={problem} />
          ) : (
            translate(getReasonKey(refusal))
          )}
        </span>
        {(!isNotSet || isRepeatable) && (
          <LabelNote
            text={translate(LABEL_MESSAGE_KEY[labelState])}
            url={isNotSet ? undefined : pullRequestUrl}
          />
        )}
      </span>
    </Alert>
  );
};
