import type { LocaleCode } from '@docket/config/src/i18n/locales';

import enHomePage from '../../messages/en/home-page.json';
import enItem from '../../messages/en/item.json';
import enQueue from '../../messages/en/queue.json';
import ukHomePage from '../../messages/uk/home-page.json';
import ukItem from '../../messages/uk/item.json';
import ukQueue from '../../messages/uk/queue.json';

const EN_MESSAGES = { homePage: enHomePage, item: enItem, queue: enQueue };

export type Messages = typeof EN_MESSAGES;

export const MESSAGES_BY_LOCALE: Record<LocaleCode, Messages> = {
  en: EN_MESSAGES,
  uk: { homePage: ukHomePage, item: ukItem, queue: ukQueue },
};
