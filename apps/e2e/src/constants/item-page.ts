import { prepareLookList } from './looks';

export const ITEM_PATH = '/owner/supertool/229';
export const REQUIREMENTS_PATH = '/owner/supertool/231';
export const MERGED_PATH = '/owner/supertool/196';
export const STOPPED_PATH = '/owner/supertool/230';
export const QUIET_PATH = '/owner/supertool/219';
export const REQUIREMENTS_TITLE = 'fix(features): make the import screen read well on a phone';

const LANGUAGE_LIST = [
  {
    code: 'en',
    path: ITEM_PATH,
    locale: 'en-US',
    title: 'Approval needed: 325 lines of agent rules and scripts',
    folded: 'Tests 5 files, 221 lines',
  },
  {
    code: 'uk',
    path: ITEM_PATH,
    locale: 'uk-UA',
    title: 'Потрібне схвалення: 325 рядків правил і скриптів агентів',
    folded: 'Тести 5 файлів, 221 рядок',
  },
] as const;

const REQUIREMENTS_LANGUAGE_LIST = [
  {
    code: 'en',
    path: REQUIREMENTS_PATH,
    locale: 'en-US',
    title: REQUIREMENTS_TITLE,
    folded: '6 items without open points',
  },
  {
    code: 'uk',
    path: REQUIREMENTS_PATH,
    locale: 'uk-UA',
    title: REQUIREMENTS_TITLE,
    folded: '6 пунктів без відкритих питань',
  },
] as const;

const MERGED_LANGUAGE_LIST = [
  {
    code: 'en',
    path: MERGED_PATH,
    locale: 'en-US',
    title: '10 questions to you, not answered',
    folded: null,
  },
  {
    code: 'uk',
    path: MERGED_PATH,
    locale: 'uk-UA',
    title: '10 питань до тебе без відповіді',
    folded: null,
  },
] as const;

const STOPPED_LANGUAGE_LIST = [
  {
    code: 'en',
    path: STOPPED_PATH,
    locale: 'en-US',
    title: 'The agent stopped: A2 differs from the story',
    folded: null,
  },
  {
    code: 'uk',
    path: STOPPED_PATH,
    locale: 'uk-UA',
    title: 'Агент зупинився: A2 відрізняється від story',
    folded: null,
  },
] as const;

/** #230 is an open issue with a deviation and a report, #196 is merged and has questions and changed specs, #229 has risky lines and no story, #231 has the requirements of a story and no risky line. */
export const ITEM_LOOK_LIST = [
  ...prepareLookList('item', LANGUAGE_LIST),
  ...prepareLookList('requirements', REQUIREMENTS_LANGUAGE_LIST),
  ...prepareLookList('merged', MERGED_LANGUAGE_LIST),
  ...prepareLookList('stopped', STOPPED_LANGUAGE_LIST),
];
