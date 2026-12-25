// @vitest-environment node
import { compile } from 'sass';
import { describe, expect, it } from 'vitest';

const THEME_LIST = ['light', 'dark'] as const;
const TEXT_CONTRAST = 4.5;
const CONTROL_BORDER_CONTRAST = 3;

const PAGE_BACKGROUND_LIST = [
  'background',
  'surface',
  'surface-container',
  'surface-container-high',
];
const PAGE_TEXT_LIST = ['on-surface', 'on-surface-variant', 'primary', 'error'];
const FILL_LIST = [
  'primary',
  'primary-container',
  'error-container',
  'success-container',
  'warning-container',
];
const DIFF_BACKGROUND_LIST = ['diff-add', 'diff-add-gutter', 'diff-del', 'diff-del-gutter'];
const DIFF_TEXT_LIST = ['on-surface', 'on-surface-variant'];
const CONTROL_BACKGROUND_LIST = ['background', 'surface', 'surface-container'];
const TOKEN_WITHOUT_LIMIT_LIST = ['outline-variant'];

const PAIR_LIST = [
  ...PAGE_TEXT_LIST.flatMap((foreground) =>
    PAGE_BACKGROUND_LIST.map((background) => ({ foreground, background, minimum: TEXT_CONTRAST })),
  ),
  ...FILL_LIST.map((background) => ({
    foreground: `on-${background}`,
    background,
    minimum: TEXT_CONTRAST,
  })),
  ...DIFF_TEXT_LIST.flatMap((foreground) =>
    DIFF_BACKGROUND_LIST.map((background) => ({ foreground, background, minimum: TEXT_CONTRAST })),
  ),
  ...CONTROL_BACKGROUND_LIST.map((background) => ({
    foreground: 'outline',
    background,
    minimum: CONTROL_BORDER_CONTRAST,
  })),
];

const CUSTOM_PROPERTY_PATTERN = /--(?<name>[\w-]+):\s*(?<value>[^;}]+)/gu;
const COLOR_PATTERN =
  /#[\da-f]{3,8}\b|\b(?:rgb|hsl|hwb|lab|lch|oklab|oklch|color|light-dark)a?\(/iu;
const THEMED_COLOR_PATTERN = /^light-dark\((?<light>#[\da-f]{6}),\s*(?<dark>#[\da-f]{6})\)$/u;
const HEX_CHANNEL_PATTERN = /[\da-f]{2}/gu;
const HEX_RADIX = 16;

const WCAG = {
  channelMaximum: 255,
  linearLimit: 0.04045,
  linearDivisor: 12.92,
  curveOffset: 0.055,
  curveDivisor: 1.055,
  curveExponent: 2.4,
  redWeight: 0.2126,
  greenWeight: 0.7152,
  blueWeight: 0.0722,
  flare: 0.05,
};
const CHANNEL_WEIGHT_LIST = [WCAG.redWeight, WCAG.greenWeight, WCAG.blueWeight];

const KNOWN_CONTRAST_LIST = [
  { first: '#000000', second: '#ffffff', contrast: 21 },
  { first: '#767676', second: '#ffffff', contrast: 4.54 },
];

const colorDeclarationList = [
  ...compile(`${import.meta.dirname}/index.scss`).css.matchAll(CUSTOM_PROPERTY_PATTERN),
]
  .map(({ groups }) => ({ name: groups?.['name'] ?? '', value: groups?.['value'] ?? '' }))
  .filter(({ value }) => COLOR_PATTERN.test(value));

const getColor = (name: string, theme: (typeof THEME_LIST)[number]): string => {
  const declaration = colorDeclarationList.find((candidate) => candidate.name === name);
  const color = declaration?.value.match(THEMED_COLOR_PATTERN)?.groups?.[theme];

  if (color === undefined) {
    throw new Error(`--${name} has no ${theme} value`);
  }

  return color;
};

const getLinearChannel = (channel: string): number => {
  const value = Number.parseInt(channel, HEX_RADIX) / WCAG.channelMaximum;

  return value <= WCAG.linearLimit
    ? value / WCAG.linearDivisor
    : ((value + WCAG.curveOffset) / WCAG.curveDivisor) ** WCAG.curveExponent;
};

const getLuminance = (color: string): number => {
  const channelList = (color.match(HEX_CHANNEL_PATTERN) ?? []).map(getLinearChannel);
  let luminance = 0;

  CHANNEL_WEIGHT_LIST.forEach((weight, index) => {
    luminance += weight * (channelList[index] ?? Number.NaN);
  });

  return luminance;
};

const getContrast = (first: string, second: string): number => {
  const luminanceList = [getLuminance(first), getLuminance(second)];

  return (Math.max(...luminanceList) + WCAG.flare) / (Math.min(...luminanceList) + WCAG.flare);
};

describe('the colour tokens', () => {
  it.each(KNOWN_CONTRAST_LIST)(
    'computes $contrast:1 for $first on $second, as WCAG does',
    ({ first, second, contrast }) => {
      expect(getContrast(first, second)).toBeCloseTo(contrast);
    },
  );

  it('has every colour once, and in the contrast table or in the exceptions', () => {
    const knownNameSet = new Set([
      ...PAIR_LIST.flatMap(({ foreground, background }) => [foreground, background]),
      ...TOKEN_WITHOUT_LIMIT_LIST,
    ]);

    const nameList = colorDeclarationList.map(({ name }) => name);

    expect(nameList).toHaveLength(knownNameSet.size);
    expect(new Set(nameList)).toEqual(knownNameSet);
  });

  describe.each(THEME_LIST)('in the %s theme', (theme) => {
    it.each(PAIR_LIST)(
      '$foreground on $background has at least $minimum:1',
      ({ foreground, background, minimum }) => {
        expect(
          getContrast(getColor(foreground, theme), getColor(background, theme)),
        ).toBeGreaterThanOrEqual(minimum);
      },
    );
  });
});
