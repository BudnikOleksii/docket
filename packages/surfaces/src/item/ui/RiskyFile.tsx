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

export const RiskyFile: FC<RiskyFileProps> = ({
  file: { path, previousPath, addedCount, deletedCount, patch, url },
}) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.file`);

  const renderWithLink = (text: string): ReactNode => (
    <Typography className={classes['noLines']} variant="text">
      <span>{text}</span>
      <a href={url}>{translate('open')}</a>
    </Typography>
  );

  return (
    <DiffFile
      addedCount={addedCount}
      deletedCount={deletedCount}
      diff={patch}
      getHiddenCharacterNote={(count, isLowerBound) =>
        translate(isLowerBound ? 'hiddenCharactersAtLeast' : 'hiddenCharacters', { count })
      }
      language={GITHUB_LANGUAGE}
      notCompleteContent={renderWithLink(translate('notComplete'))}
      path={path}
      previousPath={previousPath}
      renderHunkTitle={({ firstLine, context }) =>
        context === null
          ? translate('line', { line: `${firstLine}` })
          : translate.rich('lineWithContext', {
              line: `${firstLine}`,
              context: () => <span lang={GITHUB_LANGUAGE}>{context}</span>,
            })
      }
    >
      {renderWithLink(translate('noDiff'))}
    </DiffFile>
  );
};
