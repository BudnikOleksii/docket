import type { FC } from 'react';

import { createFileRoute } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';

const HomePage: FC = () => {
  const translate = useTranslations(I18N_NAMESPACE.homePage);

  return (
    <main>
      <title>{translate('documentTitle')}</title>
      <h1>Docket</h1>
      <p>{translate('description')}</p>
    </main>
  );
};

export const Route = createFileRoute('/')({ component: HomePage });
