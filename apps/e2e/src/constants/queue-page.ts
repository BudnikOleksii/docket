export const RECORDED_NOW = '2026-12-24T13:02:00Z';
export const RECORDED_TIME_ZONE = 'Europe/Kyiv';
export const QUEUE_API_PATTERN = '**/api/queue?*';

const THEME_LIST = ['light', 'dark'] as const;
const LANGUAGE_LIST = [
  { code: 'en', locale: 'en-US', title: 'Merged without you', quietLine: '2 quiet merges' },
  { code: 'uk', locale: 'uk-UA', title: 'Змерджено без тебе', quietLine: '2 тихі мерджі' },
] as const;
const VIEWPORT_LIST = [
  { width: 1440, height: 900 },
  { width: 412, height: 915 },
] as const;

export const LOOK_LIST = THEME_LIST.flatMap((theme) =>
  LANGUAGE_LIST.flatMap((language) =>
    VIEWPORT_LIST.map((viewport) => ({
      theme,
      language,
      viewport,
      name: `queue-${theme}-${language.code}-${viewport.width}`,
    })),
  ),
);
