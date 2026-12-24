import { useTranslations } from 'use-intl';

export const ExportMenu = () => {
  const t = useTranslations('transactionsExport');

  return <span>{t('title')}</span>;
};
