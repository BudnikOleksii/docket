import type { FC, ReactNode } from 'react';

import { useFormatter, useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { QueueDayDto, QueuePullRequestDto } from '@docket/core/src/api-contract/types.gen';
import type { ItemAddress } from '@docket/entities/src/item/api/prepare-item-query';
import { getPullRequestName } from '@docket/entities/src/item/lib/get-pull-request-name';
import type { ItemLinkProps } from '@docket/entities/src/item/ui/item-link-props';
import { QueueRow } from '@docket/entities/src/item/ui/QueueRow';
import { QuietPullRequest } from '@docket/entities/src/item/ui/QuietPullRequest';
import type { MarkFailure } from '@docket/features/src/item-mark-seen/lib/mark-changes';
import { MarkAlert } from '@docket/features/src/item-mark-seen/ui/MarkAlert';
import { SeenButton } from '@docket/features/src/item-mark-seen/ui/SeenButton';
import type { RowMarks } from '@docket/features/src/item-mark-seen/ui/use-row-marks';
import { Disclosure } from '@docket/ui/src/disclosure/Disclosure';
import { Typography } from '@docket/ui/src/typography/Typography';

import type { OpenDays } from '../lib/open-days';

import { getDayName } from '../lib/get-day-name';
import classes from './QueueDay.module.scss';
import { prepareQuietLinePlace, prepareRowPlace } from './row-place';

export interface QueueDayProps {
  day: QueueDayDto;
  now: Date;
  timeZone: string;
  isRepositoryShown: boolean;
  ItemLink: FC<ItemLinkProps>;
  openDays: OpenDays;
  rowMarks: RowMarks;
}

const EMPTY_LENGTH = 0;

const getAddress = ({ repository, number }: QueuePullRequestDto): ItemAddress => ({
  owner: repository.owner,
  repo: repository.name,
  number: `${number}`,
});

export const QueueDay: FC<QueueDayProps> = ({
  day,
  now,
  timeZone,
  isRepositoryShown,
  ItemLink,
  openDays,
  rowMarks,
}) => {
  const translate = useTranslations(`${I18N_NAMESPACE.queue}.day`);
  const format = useFormatter();
  const { mergedCount, rowList, quietList } = day;
  const dayName = getDayName({ date: day.date, now, timeZone });
  const date = format.dateTime(new Date(day.date), {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
  });

  const getFailure = (pullRequest: QueuePullRequestDto, isSeen: boolean): MarkFailure | undefined =>
    rowMarks.getFailure(getAddress(pullRequest), isSeen);

  const renderMessage = (pullRequest: QueuePullRequestDto, isSeen: boolean): ReactNode => {
    const failure = getFailure(pullRequest, isSeen);

    return failure !== undefined && <MarkAlert failure={failure} />;
  };

  const renderButton = (pullRequest: QueuePullRequestDto, isSeen: boolean): ReactNode => (
    <SeenButton
      isRunning={rowMarks.checkIsRunning(getAddress(pullRequest))}
      isSeen={isSeen}
      pullRequestName={getPullRequestName(pullRequest, isRepositoryShown)}
      onPress={(isNowSeen) => {
        rowMarks.mark(getAddress(pullRequest), isNowSeen);
      }}
    />
  );

  return (
    <section className={classes['day']}>
      <div className={classes['head']}>
        <Typography as="h3" className={classes['name']} variant="text">
          {dayName === undefined ? date : translate(dayName, { date })}
        </Typography>
        <Typography as="span" className={classes['count']} variant="text">
          {translate('mergedCount', { count: mergedCount })}
        </Typography>
      </div>
      {rowList.length > EMPTY_LENGTH && (
        <ul className={classes['list']}>
          {rowList.map((row) => (
            <li key={row.url} className={classes['row']} {...prepareRowPlace(row.url)}>
              <QueueRow
                ItemLink={ItemLink}
                action={renderButton(row, false)}
                isRepositoryShown={isRepositoryShown}
                message={renderMessage(row, false)}
                row={row}
              />
            </li>
          ))}
        </ul>
      )}
      {quietList.length > EMPTY_LENGTH && (
        <div className={classes['quiet']} {...prepareQuietLinePlace(day.date)}>
          <Disclosure
            defaultOpen={openDays.checkIsOpen(day.date)}
            openRequestCount={
              quietList.filter((pullRequest) => getFailure(pullRequest, pullRequest.isSeen)).length
            }
            label={translate('quietCount', { count: quietList.length })}
            toggleClassName={isRepositoryShown ? undefined : classes['toggle']}
            onToggle={(isOpen) => {
              openDays.onToggle(day.date, isOpen);
            }}
          >
            <ul className={classes['quietList']}>
              {quietList.map((pullRequest) => (
                <li key={pullRequest.url} {...prepareRowPlace(pullRequest.url)}>
                  <QuietPullRequest
                    ItemLink={ItemLink}
                    action={renderButton(pullRequest, true)}
                    message={renderMessage(pullRequest, pullRequest.isSeen)}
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
