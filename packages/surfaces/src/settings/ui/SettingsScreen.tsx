import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import type { ScreenLinks } from '@docket/entities/src/item/ui/AgeBar';
import { AgeBar } from '@docket/entities/src/item/ui/AgeBar';
import { ApiFailure } from '@docket/entities/src/item/ui/ApiFailure';
import { useAgeText } from '@docket/entities/src/item/ui/use-age-text';
import { Typography } from '@docket/ui/src/typography/Typography';

import type { PreferenceGroupsProps } from './PreferenceGroups';

import { ConnectionSection } from './ConnectionSection';
import { PreferenceGroups } from './PreferenceGroups';
import { RepositorySection } from './RepositorySection';
import classes from './SettingsScreen.module.scss';
import { SettingsSkeleton } from './SettingsSkeleton';
import { useRepositoryList } from './use-repository-list';

export interface SettingsScreenProps extends ScreenLinks, PreferenceGroupsProps {
  backendApi: Pick<
    BackendApi,
    'addRepository' | 'fetchConnection' | 'fetchRepositoryList' | 'removeRepository'
  >;
}

export const SettingsScreen: FC<SettingsScreenProps> = ({
  backendApi,
  QueueLink,
  SettingsLink,
  ...preferences
}) => {
  const translate = useTranslations(I18N_NAMESPACE.settings);
  const { answer, readAt, isError, problem, now, tryAgain } = useRepositoryList(backendApi);
  const age = useAgeText({ readAt, now });

  return (
    <>
      <AgeBar QueueLink={QueueLink} SettingsLink={SettingsLink} age={age} openScreen="settings" />
      <main className={classes['page']}>
        <Typography variant="title">{translate('title')}</Typography>
        {isError && (
          <div className={classes['failure']}>
            <ApiFailure
              problem={problem}
              hasOlderData={answer !== undefined}
              readAt={readAt}
              onTryAgain={tryAgain}
            />
          </div>
        )}
        {answer === undefined && !isError && <SettingsSkeleton />}
        {answer?.isRecorded === true && (
          <>
            <Typography className={classes['note']} variant="text">
              {translate('recorded')}
            </Typography>
            <Typography className={classes['note']} variant="text">
              {translate('liveModeOnly')}
            </Typography>
          </>
        )}
        {answer !== undefined && (
          <>
            <RepositorySection answer={answer} backendApi={backendApi} now={now} />
            <ConnectionSection backendApi={backendApi} repositoryList={answer.repositoryList} />
          </>
        )}
        <PreferenceGroups {...preferences} />
      </main>
    </>
  );
};
