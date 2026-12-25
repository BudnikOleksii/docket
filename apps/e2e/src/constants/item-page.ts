import { prepareLookList } from './looks';

export const ITEM_PATH = '/owner/supertool/229';

const LANGUAGE_LIST = [
  {
    code: 'en',
    locale: 'en-US',
    title: 'Approval needed: 325 lines of agent rules and scripts',
    tests: 'Tests 5 files, 221 lines',
  },
  {
    code: 'uk',
    locale: 'uk-UA',
    title: 'Потрібне схвалення: 325 рядків правил і скриптів агентів',
    tests: 'Тести 5 файлів, 221 рядок',
  },
] as const;

export const ITEM_LOOK_LIST = prepareLookList('item', LANGUAGE_LIST);
