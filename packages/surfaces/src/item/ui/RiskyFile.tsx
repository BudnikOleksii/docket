import type { FC, ReactNode } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { RiskyFileDto } from '@docket/core/src/api-contract/types.gen';
import { GITHUB_LANGUAGE } from '@docket/entities/src/item/ui/github-language';
import { DiffFile } from '@docket/ui/src/diff-file/DiffFile';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './RiskyFile.module.scss';

export interface RiskyFileProps {
  file: RiskyFileDto;
}

const NO_CONTEXT = '';

const renderContext = (context: ReactNode): ReactNode => (
  <span lang={GITHUB_LANGUAGE}>{context}</span>
);

export const RiskyFile: FC<RiskyFileProps> = ({
  file: { path, previousPath, addedCount, deletedCount, patch, url },
}) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.file`);

  return (
    <DiffFile
      addedCount={addedCount}
      deletedCount={deletedCount}
      diff={patch}
      language={GITHUB_LANGUAGE}
      path={path}
      previousPath={previousPath}
      renderHunkTitle={({ firstLine, context }) =>
        context === NO_CONTEXT
          ? translate('line', { line: `${firstLine}` })
          : translate.rich('lineWithContext', {
              line: `${firstLine}`,
              text: context,
              context: renderContext,
            })
      }
    >
      <Typography className={classes['noDiff']} variant="text">
        <span>{translate('noDiff')}</span>
        <a href={url}>{translate('open')}</a>
      </Typography>
    </DiffFile>
  );
};
