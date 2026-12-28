import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { QueueDayDto } from '@docket/core/src/api-contract/types.gen';
import type { ItemLinkProps } from '@docket/entities/src/item/ui/item-link-props';
import type { RowMarks } from '@docket/features/src/item-mark-seen/ui/use-row-marks';
import { Typography } from '@docket/ui/src/typography/Typography';

import type { OpenDays } from '../lib/open-days';

import classes from './QueueContent.module.scss';
import { QueueDay } from './QueueDay';
import { useRowFocus } from './use-row-focus';

export interface MergedSectionProps {
  dayList: readonly QueueDayDto[];
  /** When and where it was checked, unless the page says so already. */
  checkedText: string | undefined;
  now: Date;
  timeZone: string;
  isRepositoryShown: boolean;
  ItemLink: FC<ItemLinkProps>;
  openDays: OpenDays;
  rowMarks: RowMarks;
}

const EMPTY_LENGTH = 0;

export const MergedSection: FC<MergedSectionProps> = ({
  dayList,
  checkedText,
  now,
  timeZone,
  isRepositoryShown,
  ItemLink,
  openDays,
  rowMarks,
}) => {
  const translate = useTranslations(I18N_NAMESPACE.queue);
  const { sectionRef, handleFocus, handleBlur } = useRowFocus(dayList);

  return (
    <section
      ref={sectionRef}
      className={classes['merged']}
      onBlur={handleBlur}
      onFocus={handleFocus}
    >
      <Typography tabIndex={-1} variant="section">
        {translate('merged')}
      </Typography>
      {dayList.length > EMPTY_LENGTH ? (
        <Typography className={classes['note']} variant="text">
          {translate('hint')}
        </Typography>
      ) : (
        <div className={classes['empty']}>
          <Typography as="h3" className={classes['emptyTitle']} variant="text">
            {translate('empty.title')}
          </Typography>
          {checkedText !== undefined && (
            <Typography className={classes['note']} variant="text">
              {checkedText}
            </Typography>
          )}
        </div>
      )}
      {dayList.map((day) => (
        <QueueDay
          key={day.date}
          ItemLink={ItemLink}
          day={day}
          isRepositoryShown={isRepositoryShown}
          now={now}
          openDays={openDays}
          rowMarks={rowMarks}
          timeZone={timeZone}
        />
      ))}
    </section>
  );
};
