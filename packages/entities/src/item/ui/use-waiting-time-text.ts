import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';

import type { GetWaitingTimeOptions } from '../lib/get-waiting-time';

import { getWaitingTime } from '../lib/get-waiting-time';

type GetWaitingTimeText = (options: GetWaitingTimeOptions) => string;

export const useWaitingTimeText = (): GetWaitingTimeText => {
  const translate = useTranslations(`${I18N_NAMESPACE.item}.time`);

  return (options) => {
    const { unit, ...values } = getWaitingTime(options);

    return translate(unit, values);
  };
};
