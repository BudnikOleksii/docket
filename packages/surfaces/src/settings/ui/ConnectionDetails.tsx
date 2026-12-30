import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { READING_STATE } from '@docket/config/src/connection/reading-state';
import { WRITING_STATE } from '@docket/config/src/connection/writing-state';
import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { ConnectionResponseDto } from '@docket/core/src/api-contract/types.gen';
import { GithubNames } from '@docket/entities/src/item/ui/GithubNames';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './ConnectionDetails.module.scss';

export interface ConnectionDetailsProps {
  /** One without a failure. */
  connection: ConnectionResponseDto;
}

const EMPTY_LENGTH = 0;

const READING_KEY = {
  [READING_STATE.Works]: 'reading.works',
  [READING_STATE.NoAccess]: 'reading.noAccess',
  [READING_STATE.NotKnown]: 'reading.notKnown',
} as const;

const WRITING_KEY = {
  [WRITING_STATE.NoAccess]: 'writing.noAccess',
  [WRITING_STATE.NotKnown]: 'writing.notKnown',
} as const;

export const ConnectionDetails: FC<ConnectionDetailsProps> = ({
  connection: { isRecorded, login, repositoryList },
}) => {
  const translate = useTranslations(`${I18N_NAMESPACE.settings}.connection`);

  if (isRecorded || login === null) {
    return (
      <Typography className={classes['text']} variant="text">
        {translate('demo')}
      </Typography>
    );
  }

  const loginName = <GithubNames nameList={[login]} />;

  return (
    <>
      <Typography className={classes['text']} variant="text">
        {translate.rich('connected', { login: () => loginName })}
      </Typography>
      {repositoryList.length > EMPTY_LENGTH && (
        <ul className={classes['list']}>
          {repositoryList.map(({ owner, name, reading, writing }) => (
            <li key={`${owner}/${name}`} className={classes['entry']}>
              <Typography as="span" className={classes['name']} variant="text">
                <GithubNames nameList={[`${owner}/${name}`]} />
              </Typography>
              <div className={classes['side']}>
                <Typography as="span" variant="note">
                  {translate(READING_KEY[reading])}
                </Typography>
                <Typography as="span" variant="note">
                  {translate(WRITING_KEY[writing])}
                </Typography>
              </div>
            </li>
          ))}
        </ul>
      )}
      {repositoryList.some(({ writing }) => writing === WRITING_STATE.NotKnown) && (
        <Typography className={classes['reason']} variant="note">
          {translate('whyNotKnown')}
        </Typography>
      )}
    </>
  );
};
