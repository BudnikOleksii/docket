import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Alert, ALERT_TONE } from '@docket/ui/src/alert/Alert';
import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';

import type { Approval } from './use-approval';

import { getShortSha } from './render-sha';

export type ApprovedMessageProps = Omit<Approval, 'nextFocus'>;

export const ApprovedMessage: FC<ApprovedMessageProps> = ({ repositoryName, number, headSha }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemApprove);

  return (
    <Alert tone={ALERT_TONE.Success}>
      <MarkedText
        text={translate('approved', {
          repository: repositoryName,
          number,
          sha: getShortSha(headSha),
        })}
      />
    </Alert>
  );
};
