import type { FC } from 'react';

import { useFormatter, useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { QueueResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { ItemLinkProps } from '@docket/entities/src/item/ui/item-link-props';
import type { RowMarks } from '@docket/features/src/item-mark-seen/ui/use-row-marks';

import type { OpenDays } from '../lib/open-days';
import type { FocusedCard } from './use-decision-focus';

import { checkIsNothingWaiting, getRepositoryNames } from '../lib/repository-state';
import { MergedSection } from './MergedSection';
import { QueueNotes } from './QueueNotes';
import { WaitingList } from './WaitingList';

export interface QueueContentProps {
  queue: QueueResponseDto;
  age: string | undefined;
  now: Date;
  timeZone: string;
  ItemLink: FC<ItemLinkProps>;
  openDays: OpenDays;
  rowMarks: RowMarks;
  focusedCard: FocusedCard;
}

const EMPTY_LENGTH = 0;
const ONE_REPOSITORY = 1;

export const QueueContent: FC<QueueContentProps> = ({
  queue,
  age,
  now,
  timeZone,
  ItemLink,
  openDays,
  rowMarks,
  focusedCard,
}) => {
  const translate = useTranslations(I18N_NAMESPACE.queue);
  const format = useFormatter();
  const { repositoryList, waitingList, dayList } = queue;
  const { readNameList } = getRepositoryNames(repositoryList);
  const isRepositoryShown = repositoryList.length > ONE_REPOSITORY;
  const isNothingWaiting = checkIsNothingWaiting(queue);
  const isNothingRead =
    repositoryList.length > EMPTY_LENGTH && readNameList.length === EMPTY_LENGTH;
  const checkedText =
    age === undefined
      ? undefined
      : translate('empty.checked', { age, repositories: format.list(readNameList) });

  return (
    <>
      <QueueNotes checkedText={isNothingWaiting ? checkedText : undefined} queue={queue} />
      {waitingList.length > EMPTY_LENGTH && (
        <WaitingList
          ItemLink={ItemLink}
          focusedCard={focusedCard}
          isRepositoryShown={isRepositoryShown}
          now={now}
          waitingList={waitingList}
        />
      )}
      {!isNothingRead && (
        <MergedSection
          ItemLink={ItemLink}
          checkedText={isNothingWaiting ? undefined : checkedText}
          dayList={dayList}
          isRepositoryShown={isRepositoryShown}
          now={now}
          openDays={openDays}
          rowMarks={rowMarks}
          timeZone={timeZone}
        />
      )}
    </>
  );
};
