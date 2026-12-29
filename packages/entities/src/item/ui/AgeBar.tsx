import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { TopBar } from '@docket/ui/src/top-bar/TopBar';

import type { ScreenLinkProps } from './screen-link-props';

/** The two links that every screen passes on. */
export interface ScreenLinks {
  QueueLink: FC<ScreenLinkProps>;
  SettingsLink: FC<ScreenLinkProps>;
}

export interface AgeBarProps extends ScreenLinks {
  openScreen: 'queue' | 'item' | 'settings';
  age: string | undefined;
  isWide?: boolean;
}

const PRODUCT_NAME = 'Docket';

// The page of an item belongs to the queue.
const QUEUE_MARK_BY_SCREEN = { queue: 'page', item: 'true', settings: undefined } as const;

/** The top bar of a screen with the links to the others and the age of its data. */
export const AgeBar: FC<AgeBarProps> = ({
  openScreen,
  QueueLink,
  SettingsLink,
  age,
  isWide = false,
}) => {
  const translate = useTranslations(I18N_NAMESPACE.item);

  return (
    <TopBar
      isWide={isWide}
      linkList={[
        {
          label: translate('navigation.queue'),
          Link: QueueLink,
          current: QUEUE_MARK_BY_SCREEN[openScreen],
        },
        {
          label: translate('navigation.settings'),
          Link: SettingsLink,
          current: openScreen === 'settings' ? 'page' : undefined,
        },
      ]}
      name={PRODUCT_NAME}
      note={age === undefined ? undefined : translate('age.updated', { age })}
    />
  );
};
