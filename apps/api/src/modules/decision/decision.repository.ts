import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';

import type { ApprovalRefusalCode } from '@docket/config/src/decision/approval-refusal-code';
import type { CommentRefusalCode } from '@docket/config/src/decision/comment-refusal-code';
import type { IssueRefusalCode } from '@docket/config/src/decision/issue-refusal-code';
import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

import type { Database } from '../../database/database.types';
import type { DecisionResult } from '../../database/schemas/decision.schema';

import { DRIZZLE } from '../../database/database.constants';
import {
  DECISION_KIND,
  DECISION_RESULT,
  decisionTable,
} from '../../database/schemas/decision.schema';

type StartedDecision = Omit<typeof decisionTable.$inferInsert, 'kind' | 'result'>;
type DecisionKind = ObjectValuesUnion<typeof DECISION_KIND>;

interface FinishedComment {
  id: number;
  hasText: boolean;
  refusalCode: CommentRefusalCode | undefined;
}

@Injectable()
export class DecisionRepository {
  constructor(@Inject(DRIZZLE) private readonly database: Database) {}

  /** Gives the id. The row stays unfinished when the API stops before the end. */
  async startApproval(decision: StartedDecision): Promise<number> {
    return this.start(DECISION_KIND.Approval, decision);
  }

  /** Without the code of a refusal it is approved. */
  async finishApproval(id: number, refusalCode?: ApprovalRefusalCode): Promise<void> {
    await this.finish(id, refusalCode ?? DECISION_RESULT.Approved);
  }

  /** The text of the comment is not a part of the row. */
  async startComment(decision: Omit<StartedDecision, 'headSha'>): Promise<number> {
    return this.start(DECISION_KIND.Comment, decision);
  }

  /** Without the code of a refusal it is posted, or, without a text, only the label is removed. */
  async finishComment({ id, hasText, refusalCode }: FinishedComment): Promise<void> {
    await this.finish(
      id,
      refusalCode ?? (hasText ? DECISION_RESULT.Posted : DECISION_RESULT.Resumed),
    );
  }

  /** Neither the title nor the text is a part of the row. */
  async startIssue(decision: Omit<StartedDecision, 'headSha'>): Promise<number> {
    return this.start(DECISION_KIND.Issue, decision);
  }

  /** Without the code of a refusal it is created and its number is stored. */
  async finishIssue(id: number, refusalCode?: IssueRefusalCode): Promise<void> {
    await this.finish(id, refusalCode ?? DECISION_RESULT.Created);
  }

  private async start(kind: DecisionKind, decision: StartedDecision): Promise<number> {
    const [row] = await this.database
      .insert(decisionTable)
      .values({ ...decision, kind, result: DECISION_RESULT.Unfinished })
      .returning({ id: decisionTable.id });

    if (row === undefined) {
      throw new Error('The decision was not stored');
    }

    return row.id;
  }

  private async finish(id: number, result: DecisionResult): Promise<void> {
    await this.database.update(decisionTable).set({ result }).where(eq(decisionTable.id, id));
  }
}
