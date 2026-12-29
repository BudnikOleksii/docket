import { prepareLookList } from './looks';

export const SETTINGS_PATH = '/settings';
export const REPOSITORIES_API_PATTERN = '**/api/repositories';

export const SETTINGS_LANGUAGE_LIST = [
  {
    code: 'en',
    locale: 'en-US',
    title: 'Settings',
    documentTitle: 'Docket: settings',
    queueLink: 'Queue',
    demoNote: 'This is demo data: Docket reads recorded files, not GitHub.',
    liveModeNote: 'Repositories can be added and removed only in the live mode.',
    readAt: 'Read 2 minutes ago',
  },
  {
    code: 'uk',
    locale: 'uk-UA',
    title: 'Налаштування',
    documentTitle: 'Docket: налаштування',
    queueLink: 'Черга',
    demoNote: 'Це демодані: Docket читає записані файли, а не GitHub.',
    liveModeNote: 'Додавати й прибирати репозиторії можна лише в живому режимі.',
    readAt: 'Прочитано 2 хвилини тому',
  },
] as const;

export const SETTINGS_LOOK_LIST = prepareLookList('settings', SETTINGS_LANGUAGE_LIST);
