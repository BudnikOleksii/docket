import type { FC, Ref } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { ApiProblemText } from '@docket/entities/src/item/ui/ApiProblemText';
import { Alert, ALERT_TONE } from '@docket/ui/src/alert/Alert';

import type { MarkFailure } from '../lib/mark-changes';

import { MARK_REFUSED } from '../lib/mark-changes';

export interface MarkAlertProps {
  failure: MarkFailure;
  ref?: Ref<HTMLDivElement> | undefined;
}

const SENTENCE_SEPARATOR = ' ';

/** That a change is not saved, and why. The control that made it is the way to try again. */
export const MarkAlert: FC<MarkAlertProps> = ({ failure, ref }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemMarkSeen}.failure`);

  return (
    <Alert ref={ref} tone={ALERT_TONE.Error}>
      {failure === MARK_REFUSED ? (
        translate('refused')
      ) : (
        <>
          {translate('notSaved')}
          {SENTENCE_SEPARATOR}
          <ApiProblemText problem={failure} />
        </>
      )}
    </Alert>
  );
};
