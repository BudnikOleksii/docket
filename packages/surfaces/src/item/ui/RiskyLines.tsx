import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { RISKY_FILE_GROUP } from '@docket/config/src/item/risky-file-group';
import type { ItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import { Typography } from '@docket/ui/src/typography/Typography';

import { getLineCount } from '../lib/get-line-count';
import { FileGroup } from './FileGroup';
import classes from './RiskyLines.module.scss';

export interface RiskyLinesProps {
  item: ItemResponseDto;
}

const EMPTY_LENGTH = 0;

export const RiskyLines: FC<RiskyLinesProps> = ({
  item: { url, fileCount, lineCount, riskyFileList },
}) => {
  const translate = useTranslations(I18N_NAMESPACE.itemPage);
  const otherFileCount = fileCount - riskyFileList.length;

  return (
    <div className={classes['content']}>
      {Object.values(RISKY_FILE_GROUP).map((group) => (
        <FileGroup
          key={group}
          fileList={riskyFileList.filter((file) => file.group === group)}
          group={group}
        />
      ))}
      {riskyFileList.length === EMPTY_LENGTH && (
        <Typography variant="text">{translate('noRiskyLine')}</Typography>
      )}
      {otherFileCount > EMPTY_LENGTH && (
        <Typography className={classes['others']} variant="text">
          <span>
            {translate('otherFiles', {
              fileCount: otherFileCount,
              lineCount: lineCount - getLineCount(riskyFileList),
            })}
          </span>
          <a href={`${url}/files`}>{translate('diffOnGitHub')}</a>
        </Typography>
      )}
    </div>
  );
};
