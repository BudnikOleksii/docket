import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { MergedItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';
import { Typography } from '@docket/ui/src/typography/Typography';

import { GithubTextList } from './GithubTextList';

export type ChangedSpecsProps = Pick<MergedItemResponseDto, 'changedSpecList'>;

export const ChangedSpecs: FC<ChangedSpecsProps> = ({ changedSpecList }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.merged`);

  return (
    <section>
      <Typography variant="section">{translate('changedSpecs')}</Typography>
      <GithubTextList
        itemList={changedSpecList.map(({ capability, url }) => ({
          id: url,
          content: (
            <a href={url}>
              <MarkedText text={capability} />
            </a>
          ),
        }))}
      />
    </section>
  );
};
