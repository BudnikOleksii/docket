import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { TopBar } from '@docket/ui/src/top-bar/TopBar';

export interface AgeBarProps {
  age: string | undefined;
  isWide?: boolean;
}

const PRODUCT_NAME = 'Docket';

/** The top bar of a screen with the age of its data. */
export const AgeBar: FC<AgeBarProps> = ({ age, isWide = false }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.item}.age`);

  return (
    <TopBar
      isWide={isWide}
      name={PRODUCT_NAME}
      note={age === undefined ? undefined : translate('updated', { age })}
    />
  );
};
