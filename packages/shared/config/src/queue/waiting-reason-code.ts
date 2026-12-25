import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

export const WAITING_REASON_CODE = {
  ApprovalNeeded: 'APPROVAL_NEEDED',
  DeviationToAccept: 'DEVIATION_TO_ACCEPT',
  AgentStopped: 'AGENT_STOPPED',
  QuestionToAnswer: 'QUESTION_TO_ANSWER',
} as const;

export type WaitingReasonCode = ObjectValuesUnion<typeof WAITING_REASON_CODE>;
