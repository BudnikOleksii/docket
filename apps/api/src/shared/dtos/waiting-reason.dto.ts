import { ApiProperty, getSchemaPath } from '@nestjs/swagger';

import type { RiskyKind } from '@docket/config/src/queue/risky-kind';
import { RISKY_KIND } from '@docket/config/src/queue/risky-kind';
import { WAITING_REASON_CODE } from '@docket/config/src/queue/waiting-reason-code';

export class ApprovalNeededReasonDto {
  @ApiProperty({ type: String, enum: [WAITING_REASON_CODE.ApprovalNeeded] })
  code!: typeof WAITING_REASON_CODE.ApprovalNeeded;

  @ApiProperty({ type: 'integer', description: 'Added and deleted lines of the risky files' })
  riskyLineCount!: number;

  @ApiProperty({ enum: Object.values(RISKY_KIND), isArray: true })
  riskyKindList!: RiskyKind[];

  @ApiProperty({
    type: [String],
    description: 'Directories of the risky files without a kind; a file in the root is its name',
  })
  riskyDirectoryList!: string[];
}

export class DeviationToAcceptReasonDto {
  @ApiProperty({ type: String, enum: [WAITING_REASON_CODE.DeviationToAccept] })
  code!: typeof WAITING_REASON_CODE.DeviationToAccept;

  @ApiProperty({ type: [String], description: 'Empty when the review cannot be read' })
  itemIdList!: string[];
}

export class AgentStoppedReasonDto {
  @ApiProperty({ type: String, enum: [WAITING_REASON_CODE.AgentStopped] })
  code!: typeof WAITING_REASON_CODE.AgentStopped;

  @ApiProperty({ type: [String], description: 'Story items with an open deviation' })
  itemIdList!: string[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The first sentence of the last report, raw Markdown',
  })
  reportSentence!: string | null;
}

export class QuestionToAnswerReasonDto {
  @ApiProperty({ type: String, enum: [WAITING_REASON_CODE.QuestionToAnswer] })
  code!: typeof WAITING_REASON_CODE.QuestionToAnswer;
}

export type WaitingReasonDto =
  | ApprovalNeededReasonDto
  | DeviationToAcceptReasonDto
  | AgentStoppedReasonDto
  | QuestionToAnswerReasonDto;

const REASON_SCHEMA_PATH_BY_CODE = {
  [WAITING_REASON_CODE.ApprovalNeeded]: getSchemaPath(ApprovalNeededReasonDto),
  [WAITING_REASON_CODE.DeviationToAccept]: getSchemaPath(DeviationToAcceptReasonDto),
  [WAITING_REASON_CODE.AgentStopped]: getSchemaPath(AgentStoppedReasonDto),
  [WAITING_REASON_CODE.QuestionToAnswer]: getSchemaPath(QuestionToAnswerReasonDto),
};

export const WAITING_REASON_DTO_LIST = [
  ApprovalNeededReasonDto,
  DeviationToAcceptReasonDto,
  AgentStoppedReasonDto,
  QuestionToAnswerReasonDto,
];

export const WAITING_REASON_SCHEMA = {
  oneOf: Object.values(REASON_SCHEMA_PATH_BY_CODE).map(($ref) => ({ $ref })),
  discriminator: { propertyName: 'code', mapping: REASON_SCHEMA_PATH_BY_CODE },
};

export const OPTIONAL_WAITING_REASON_SCHEMA = {
  // With a discriminator the generated type would lose the null.
  oneOf: WAITING_REASON_SCHEMA.oneOf,
  nullable: true,
  description: 'The one of the queue; null when it does not wait',
};
