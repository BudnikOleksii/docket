import type { AbstractIntlMessages } from 'use-intl';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { LocaleCode } from '@docket/config/src/i18n/locales';

const MESSAGES_DIRECTORY = join(import.meta.dirname, '../../../apps/web/messages');

const convertToKebabCase = (name: string): string =>
  name.replaceAll(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`);

export const readMessages = (locale: LocaleCode, namespace: string): AbstractIntlMessages => {
  const path = join(MESSAGES_DIRECTORY, locale, `${convertToKebabCase(namespace)}.json`);

  return { [namespace]: JSON.parse(readFileSync(path, 'utf8')) };
};
