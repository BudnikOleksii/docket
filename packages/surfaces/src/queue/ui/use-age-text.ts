import { useFormatter, useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';

import { checkIsJustRead } from '../lib/data-age';

interface UseAgeTextOptions {
  readAt: Date | undefined;
  now: Date;
}

export const useAgeText = ({ readAt, now }: UseAgeTextOptions): string | undefined => {
  const translate = useTranslations(`${I18N_NAMESPACE.queue}.age`);
  const format = useFormatter();

  if (readAt === undefined) {
    return undefined;
  }

  return checkIsJustRead({ readAt, now }) ? translate('justNow') : format.relativeTime(readAt, now);
};
