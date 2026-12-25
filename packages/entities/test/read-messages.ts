import type { AbstractIntlMessages } from 'use-intl';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { LocaleCode } from '@docket/config/src/i18n/locales';

const MESSAGES_DIRECTORY = join(import.meta.dirname, '../../../apps/web/messages');

export const readMessages = (locale: LocaleCode, namespace: string): AbstractIntlMessages => ({
  [namespace]: JSON.parse(
    readFileSync(join(MESSAGES_DIRECTORY, locale, `${namespace}.json`), 'utf8'),
  ),
});
