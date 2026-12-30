import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { RepositoryListResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { RepositoryAddingProps } from '@docket/features/src/repository-manage/ui/RepositoryAdding';
import { RepositoryAdding } from '@docket/features/src/repository-manage/ui/RepositoryAdding';
import { useSettledAttempts } from '@docket/features/src/repository-manage/ui/use-settled-attempts';
import { Typography } from '@docket/ui/src/typography/Typography';

import type { RepositoryEntryProps } from './RepositoryEntry';

import { RepositoryEntry } from './RepositoryEntry';
import classes from './RepositorySection.module.scss';
import { useHeadingFocus } from './use-heading-focus';

export interface RepositorySectionProps {
  answer: RepositoryListResponseDto;
  now: Date;
  backendApi: RepositoryAddingProps['backendApi'] & RepositoryEntryProps['backendApi'];
}

const EMPTY_LENGTH = 0;

export const RepositorySection: FC<RepositorySectionProps> = ({ answer, now, backendApi }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.settings}.repositories`);
  const { isRecorded, repositoryList } = answer;
  const { headingRef, handleFocus, handleBlur } = useHeadingFocus('li');
  useSettledAttempts(answer);

  return (
    <section className={classes['section']}>
      <Typography ref={headingRef} tabIndex={-1} variant="section">
        {translate('title')}
      </Typography>
      {repositoryList.length === EMPTY_LENGTH ? (
        <Typography className={classes['empty']} variant="text">
          {translate('empty')}
        </Typography>
      ) : (
        <ul className={classes['list']} onBlur={handleBlur} onFocus={handleFocus}>
          {repositoryList.map((repository) => (
            <RepositoryEntry
              key={`${repository.owner}/${repository.name}`}
              backendApi={backendApi}
              canBeRemoved={!isRecorded}
              now={now}
              repository={repository}
            />
          ))}
        </ul>
      )}
      {!isRecorded && (
        <div className={classes['adding']}>
          <RepositoryAdding backendApi={backendApi} repositoryList={repositoryList} />
        </div>
      )}
    </section>
  );
};
