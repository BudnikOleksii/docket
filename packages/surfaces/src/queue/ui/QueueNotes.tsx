import type { FC } from 'react';

import { useFormatter, useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { QueueResponseDto } from '@docket/core/src/api-contract/types.gen';
import { Typography } from '@docket/ui/src/typography/Typography';

import { getRepositoryNames } from '../lib/repository-state';
import classes from './QueueContent.module.scss';

export interface QueueNotesProps {
  queue: QueueResponseDto;
  /** When and where it was checked, if nothing waits. */
  checkedText: string | undefined;
}

const EMPTY_LENGTH = 0;

/** The lines under the main heading: what its claim rests on. */
export const QueueNotes: FC<QueueNotesProps> = ({ queue, checkedText }) => {
  const translate = useTranslations(I18N_NAMESPACE.queue);
  const format = useFormatter();
  const { neverReadNameList, failedNameList } = getRepositoryNames(queue.repositoryList);
  const isFailureShown =
    queue.waitingList.length === EMPTY_LENGTH && failedNameList.length > EMPTY_LENGTH;

  return (
    <>
      {checkedText !== undefined && (
        <Typography className={classes['note']} variant="text">
          {checkedText}
        </Typography>
      )}
      {isFailureShown && (
        <Typography className={classes['note']} variant="text">
          {translate('waiting.failed', { repositories: format.list(failedNameList) })}
        </Typography>
      )}
      {neverReadNameList.length > EMPTY_LENGTH && (
        <Typography className={classes['note']} variant="text">
          {translate('notRead', { repositories: format.list(neverReadNameList) })}
        </Typography>
      )}
    </>
  );
};
