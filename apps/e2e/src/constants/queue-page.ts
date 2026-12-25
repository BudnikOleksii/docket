import { prepareLookList } from './looks';

export const RECORDED_NOW = '2026-12-24T13:02:00Z';
export const RECORDED_TIME_ZONE = 'Europe/Kyiv';
export const QUEUE_API_PATTERN = '**/api/queue?*';

const LANGUAGE_LIST = [
  { code: 'en', locale: 'en-US', title: '2 wait for you', quietLine: '2 quiet merges' },
  { code: 'uk', locale: 'uk-UA', title: '2 чекають на тебе', quietLine: '2 тихі мерджі' },
] as const;

export const LOOK_LIST = prepareLookList('queue', LANGUAGE_LIST);
