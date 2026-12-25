import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

export const PROOF_KIND = {
  /** A place in a file. */
  File: 'FILE',
  Ci: 'CI',
  Diff: 'DIFF',
  /** What an agent reported and nobody verified. */
  Report: 'REPORT',
  /** Evidence that has none of the forms above. */
  Other: 'OTHER',
} as const;

export type ProofKind = ObjectValuesUnion<typeof PROOF_KIND>;
