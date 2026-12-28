import { integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

import type { ApprovalRefusalCode } from '@docket/config/src/decision/approval-refusal-code';
import type { CommentRefusalCode } from '@docket/config/src/decision/comment-refusal-code';
import type { IssueRefusalCode } from '@docket/config/src/decision/issue-refusal-code';
import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

export const DECISION_KIND = {
  Approval: 'APPROVAL',
  Comment: 'COMMENT',
  Issue: 'ISSUE',
} as const;

/** The code of a refusal is the third form of a result. */
export const DECISION_RESULT = {
  /** Until the end is known: what stays so was interrupted. */
  Unfinished: 'UNFINISHED',
  Approved: 'APPROVED',
  Posted: 'POSTED',
  /** Only the label was removed, for a comment of an earlier attempt. */
  Resumed: 'RESUMED',
  /** The issue exists, and Docket has its number. */
  Created: 'CREATED',
} as const;

export type DecisionResult =
  | ApprovalRefusalCode
  | CommentRefusalCode
  | IssueRefusalCode
  | ObjectValuesUnion<typeof DECISION_RESULT>;

/** No reference to `repository`: recorded data has no row there. */
export const decisionTable = pgTable('decision', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  kind: text('kind').$type<ObjectValuesUnion<typeof DECISION_KIND>>().notNull(),
  owner: text('owner').notNull(),
  name: text('name').notNull(),
  number: integer('number').notNull(),
  /** The commit of the request, which is not always the head. Null for a comment and an issue. */
  headSha: text('head_sha'),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
  result: text('result').$type<DecisionResult>().notNull(),
});
