import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

import { ITEM_ERROR_CODE } from '../item/item-error-code';

export const SEEN_REFUSAL_CODE = {
  ...ITEM_ERROR_CODE,
  NotMerged: 'NOT_MERGED',
  NotARow: 'NOT_A_ROW',
  KeyNotKnown: 'KEY_NOT_KNOWN',
  HasQuestions: 'HAS_QUESTIONS',
} as const;

export type SeenRefusalCode = ObjectValuesUnion<typeof SEEN_REFUSAL_CODE>;
