import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Typography } from '@docket/ui/src/typography/Typography';

import type { ItemMarks } from './use-item-marks';

import classes from './ItemMarkPanel.module.scss';
import { MarkAlert } from './MarkAlert';
import { SeenButton } from './SeenButton';

export interface ItemMarkPanelProps {
  marks: Omit<ItemMarks, 'answer' | 'tick'>;
}

const EMPTY_LENGTH = 0;

export const checkHasMarkPanel = ({ row, failure }: Pick<ItemMarks, 'failure' | 'row'>): boolean =>
  row !== undefined || failure !== undefined;

/** How far the user is with the questions, or the button of a row without questions. */
export const ItemMarkPanel: FC<ItemMarkPanelProps> = ({
  marks: { row, isRunning, failure, alertRef, markRow },
}) => {
  const translate = useTranslations(I18N_NAMESPACE.itemMarkSeen);
  const hasQuestions = row !== undefined && row.questionList.length > EMPTY_LENGTH;
  const hasButton = row !== undefined && !hasQuestions;
  const isSeen = row?.isSeen === true;

  return (
    <>
      {failure !== undefined && <MarkAlert ref={alertRef} failure={failure} />}
      {hasQuestions && (
        <Typography className={classes['state']} variant="text">
          {translate('progress', {
            tickedCount: `${row.questionList.filter(({ isTicked }) => isTicked).length}`,
            questionCount: `${row.questionList.length}`,
          })}
        </Typography>
      )}
      {hasButton && isSeen && (
        <Typography className={classes['state']} variant="text">
          {translate('seen')}
        </Typography>
      )}
      {hasButton && <SeenButton isRunning={isRunning} isSeen={isSeen} onPress={markRow} />}
      {(hasQuestions || (hasButton && !isSeen)) && (
        <Typography className={classes['explanation']} variant="note">
          {translate(hasQuestions ? 'explanation.questions' : 'explanation.row')}
        </Typography>
      )}
    </>
  );
};
