import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import type { LabelState } from '@docket/config/src/decision/label-state';
import { LABEL_STATE } from '@docket/config/src/decision/label-state';
import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Alert, ALERT_TONE } from '@docket/ui/src/alert/Alert';

import type { Move } from '../lib/get-approve-state';

import { getComparisonUrl } from '../lib/get-comparison-url';
import classes from './ItemApproval.module.scss';
import { LabelNote } from './LabelNote';
import { getShortSha, renderSha } from './render-sha';

export interface MovedNoticeProps {
  move: Move;
  /** The address on GitHub. */
  pullRequestUrl: string;
  labelState: LabelState | undefined;
}

export const MovedNotice: FC<MovedNoticeProps> = ({ move, pullRequestUrl, labelState }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemApprove);

  return (
    <Alert tone={ALERT_TONE.Warning}>
      <span className={classes['lines']}>
        <span>
          {translate.rich('moved', {
            newSha: getShortSha(move.newSha),
            readSha: getShortSha(move.readSha),
            code: renderSha,
          })}
        </span>
        <span>
          <a href={getComparisonUrl({ pullRequestUrl, ...move })}>{translate('difference')}</a>
        </span>
        {labelState === LABEL_STATE.Set && (
          <LabelNote text={translate('label.set')} url={pullRequestUrl} />
        )}
        {labelState === LABEL_STATE.NotKnown && (
          <LabelNote text={translate('label.notKnown')} url={pullRequestUrl} />
        )}
      </span>
    </Alert>
  );
};
