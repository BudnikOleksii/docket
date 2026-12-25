import type { FC } from 'react';

import { useFormatter, useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { QueueDayDto } from '@docket/core/src/api-contract/types.gen';
import { QueueRow } from '@docket/entities/src/item/ui/QueueRow';
import { QuietPullRequest } from '@docket/entities/src/item/ui/QuietPullRequest';
import { Disclosure } from '@docket/ui/src/disclosure/Disclosure';
import { Typography } from '@docket/ui/src/typography/Typography';

import { getDayName } from '../lib/get-day-name';
import classes from './QueueDay.module.scss';

export interface QueueDayProps {
  day: QueueDayDto;
  now: Date;
  timeZone: string;
  isRepositoryShown: boolean;
}

const EMPTY_LENGTH = 0;

export const QueueDay: FC<QueueDayProps> = ({ day, now, timeZone, isRepositoryShown }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.queue}.day`);
  const format = useFormatter();
  const { mergedCount, rowList, quietList } = day;
  const dayName = getDayName({ date: day.date, now, timeZone });
  const date = format.dateTime(new Date(day.date), {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
  });

  return (
    <section className={classes['day']}>
      <div className={classes['head']}>
        <Typography as="h2" className={classes['name']} variant="text">
          {dayName === undefined ? date : translate(dayName, { date })}
        </Typography>
        <Typography as="span" className={classes['count']} variant="text">
          {translate('mergedCount', { count: mergedCount })}
        </Typography>
      </div>
      {rowList.length > EMPTY_LENGTH && (
        <ul className={classes['list']}>
          {rowList.map((row) => (
            <li key={row.url} className={classes['row']}>
              <QueueRow isRepositoryShown={isRepositoryShown} row={row} />
            </li>
          ))}
        </ul>
      )}
      {quietList.length > EMPTY_LENGTH && (
        <div className={classes['quiet']}>
          <Disclosure
            label={translate('quietCount', { count: quietList.length })}
            toggleClassName={isRepositoryShown ? undefined : classes['toggle']}
          >
            <ul className={classes['quietList']}>
              {quietList.map((pullRequest) => (
                <li key={pullRequest.url}>
                  <QuietPullRequest
                    isRepositoryShown={isRepositoryShown}
                    pullRequest={pullRequest}
                  />
                </li>
              ))}
            </ul>
          </Disclosure>
        </div>
      )}
    </section>
  );
};
