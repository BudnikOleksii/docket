import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { ReasonCode } from '@docket/config/src/queue/reason-code';
import { REASON_CODE } from '@docket/config/src/queue/reason-code';
import type { MergedItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import { Typography } from '@docket/ui/src/typography/Typography';

import type { QuestionsProps } from './Questions';

import { ChangedSpecs } from './ChangedSpecs';
import { DeviatedItems } from './DeviatedItems';
import classes from './MergedContent.module.scss';
import { MergedHead } from './MergedHead';
import { Questions } from './Questions';
import { ReviewProblem } from './ReviewProblem';

export interface MergedContentProps {
  item: MergedItemResponseDto;
  onTick: QuestionsProps['onTick'];
  getIssue: QuestionsProps['getIssue'];
}

const EMPTY_LENGTH = 0;

/** The page of a merged pull request. Each part stands there because of a reason. */
export const MergedContent: FC<MergedContentProps> = ({ item, onTick, getIssue }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.merged`);
  const { reasonList, questionList, changedSpecList, storyReview, headReview } = item;

  const checkHasReason = (code: ReasonCode): boolean =>
    reasonList.some((reason) => reason.code === code);

  return (
    <div className={classes['content']}>
      <MergedHead item={item} />
      {reasonList.length === EMPTY_LENGTH && (
        <Typography variant="text">{translate('noReason')}</Typography>
      )}
      {checkHasReason(REASON_CODE.QuestionNotAnswered) && (
        <Questions getIssue={getIssue} questionList={questionList} onTick={onTick} />
      )}
      {checkHasReason(REASON_CODE.UserCanNotice) && (
        <ChangedSpecs changedSpecList={changedSpecList} />
      )}
      {checkHasReason(REASON_CODE.DiffersFromStory) && <DeviatedItems storyReview={storyReview} />}
      <ReviewProblem
        headReview={headReview}
        isMergedPast={checkHasReason(REASON_CODE.MergedPastReview)}
        isNotReadable={checkHasReason(REASON_CODE.ReviewNotReadable)}
        reviewUrl={storyReview.url}
      />
    </div>
  );
};
