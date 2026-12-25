import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

export const ITEM_STATE = {
  Open: 'OPEN',
  Merged: 'MERGED',
} as const;

export type ItemState = ObjectValuesUnion<typeof ITEM_STATE>;
