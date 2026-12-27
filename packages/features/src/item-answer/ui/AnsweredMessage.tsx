import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Alert, ALERT_TONE } from '@docket/ui/src/alert/Alert';
import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';

import type { PostedAnswer } from './use-answer';

export type AnsweredMessageProps = Omit<PostedAnswer, 'nextFocus'>;

export const AnsweredMessage: FC<AnsweredMessageProps> = ({
  repositoryName,
  number,
  isResumed,
}) => {
  const translate = useTranslations(I18N_NAMESPACE.itemAnswer);

  return (
    <Alert tone={ALERT_TONE.Success}>
      <MarkedText
        text={translate(isResumed ? 'doneAndResumed' : 'done', {
          repository: repositoryName,
          number,
        })}
      />
    </Alert>
  );
};
