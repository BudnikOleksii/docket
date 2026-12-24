import { z } from 'zod';

import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

const DATA_VERSION = 1;
const REVIEW_KIND = 'review';
const MARKER_LINE_PATTERN = /^<!-- afk:(?<entries>[^\n]*?) -->(?:\r?\n|$)/u;
const LINE_BREAK_PATTERN = /\r?\n/u;
const DATA_PREFIX = '<!-- afk-data:';
const DATA_SUFFIX = ' -->';

export const REVIEW_VERDICT = {
  Pass: 'pass',
  Changes: 'changes',
} as const;

type ReviewVerdict = ObjectValuesUnion<typeof REVIEW_VERDICT>;

export const REVIEW_ITEM_STATUS = {
  Done: 'done',
  Partial: 'partial',
  Missing: 'missing',
  Unclear: 'unclear',
  Deviated: 'deviated',
  NotARequirement: 'not-a-requirement',
} as const;

const markerSchema = z.object({
  role: z.string(),
  agent: z.string(),
  kind: z.literal(REVIEW_KIND),
  sha: z.string(),
  verdict: z.string().optional(),
  story: z.string().optional(),
});

export const reviewItemSchema = z.object({
  id: z.string(),
  status: z.enum(REVIEW_ITEM_STATUS),
  evidenceList: z.array(z.string()),
  testList: z.array(z.string()),
  text: z.string(),
  note: z.string().optional(),
  amendedBy: z.string().optional(),
});

export const reviewMustFixSchema = z.object({
  title: z.string(),
  detail: z.string(),
  location: z.string().optional(),
});

export const reviewDataSchema = z.object({
  version: z.literal(DATA_VERSION),
  story: z.number(),
  requirementVersion: z.string(),
  itemList: z.array(reviewItemSchema),
  mustFixList: z.array(reviewMustFixSchema),
});

type ReviewData = z.infer<typeof reviewDataSchema>;

interface ReviewMarker {
  sha: string;
  verdict: string | undefined;
  story: string | undefined;
}

export interface Review {
  sha: string;
  verdict: ReviewVerdict | undefined;
  isReadable: boolean;
  deviatedItemIdList: string[];
}

const parseMarkerEntry = (token: string): [string, string] => {
  const [key = '', ...valuePartList] = token.split('=');

  return [key, valuePartList.join('=')];
};

export const parseReviewMarker = (body: string): ReviewMarker | undefined => {
  const entryText = MARKER_LINE_PATTERN.exec(body)?.groups?.['entries'];

  if (entryText === undefined) {
    return undefined;
  }

  const entryList = entryText
    .split(/\s+/u)
    .map((token) => parseMarkerEntry(token))
    .filter(([, value]) => value !== '');
  const { data } = markerSchema.safeParse(Object.fromEntries(entryList));

  return data === undefined
    ? undefined
    : { sha: data.sha, verdict: data.verdict, story: data.story };
};

const parseVerdict = (value: string | undefined): ReviewVerdict | undefined =>
  Object.values(REVIEW_VERDICT).find((verdict) => verdict === value);

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

const parseReviewData = (line: string): ReviewData | undefined => {
  const text = line.trimEnd();

  return text.endsWith(DATA_SUFFIX)
    ? reviewDataSchema.safeParse(
        parseJson(text.slice(DATA_PREFIX.length, text.length - DATA_SUFFIX.length)),
      ).data
    : undefined;
};

const getDeviatedItemIdList = ({ itemList }: ReviewData): string[] =>
  itemList.filter(({ status }) => status === REVIEW_ITEM_STATUS.Deviated).map(({ id }) => id);

export const parseReview = (body: string): Review | undefined => {
  const marker = parseReviewMarker(body);

  if (marker === undefined) {
    return undefined;
  }

  const { sha, story } = marker;
  const verdict = parseVerdict(marker.verdict);
  const dataLine = body.split(LINE_BREAK_PATTERN).findLast((line) => line.startsWith(DATA_PREFIX));
  const data = dataLine === undefined ? undefined : parseReviewData(dataLine);
  const isDataReadable = dataLine === undefined ? story === undefined : data !== undefined;
  const isReadable = isDataReadable && verdict !== undefined;

  return {
    sha,
    verdict,
    isReadable,
    deviatedItemIdList: isReadable && data !== undefined ? getDeviatedItemIdList(data) : [],
  };
};
