import type { FC } from 'react';

import { useFormatter, useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { QueueResponseDto } from '@docket/core/src/api-contract/types.gen';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './QueueContent.module.scss';
import { QueueDay } from './QueueDay';

export interface QueueContentProps {
  queue: QueueResponseDto;
  age: string | undefined;
  now: Date;
  timeZone: string;
}

const EMPTY_LENGTH = 0;
const ONE_REPOSITORY = 1;

export const QueueContent: FC<QueueContentProps> = ({ queue, age, now, timeZone }) => {
  const translate = useTranslations(I18N_NAMESPACE.queue);
  const format = useFormatter();
  const { repositoryList, dayList } = queue;

  if (dayList.length === EMPTY_LENGTH) {
    return (
      <section className={classes['empty']}>
        <Typography variant="section">{translate('empty.title')}</Typography>
        {age !== undefined && (
          <Typography className={classes['note']} variant="text">
            {translate('empty.checked', {
              age,
              repositories: format.list(repositoryList.map(({ name }) => name)),
            })}
          </Typography>
        )}
      </section>
    );
  }

  return (
    <>
      <Typography className={classes['note']} variant="text">
        {translate('hint')}
      </Typography>
      {dayList.map((day) => (
        <QueueDay
          key={day.date}
          day={day}
          isRepositoryShown={repositoryList.length > ONE_REPOSITORY}
          now={now}
          timeZone={timeZone}
        />
      ))}
    </>
  );
};
