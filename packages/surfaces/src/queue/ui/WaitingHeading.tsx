import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { QueueResponseDto } from '@docket/core/src/api-contract/types.gen';
import { Typography } from '@docket/ui/src/typography/Typography';

import { checkIsNothingWaiting } from '../lib/repository-state';

export interface WaitingHeadingProps {
  queue: QueueResponseDto | undefined;
}

const EMPTY_LENGTH = 0;

export const WaitingHeading: FC<WaitingHeadingProps> = ({ queue }) => {
  const translate = useTranslations(I18N_NAMESPACE.queue);

  const getText = (): string => {
    if (queue === undefined) {
      return translate('title');
    }

    if (queue.waitingList.length > EMPTY_LENGTH) {
      return translate('waiting.title', { count: queue.waitingList.length });
    }

    return translate(checkIsNothingWaiting(queue) ? 'waiting.nothing' : 'waiting.notKnown');
  };

  return <Typography variant="title">{getText()}</Typography>;
};
