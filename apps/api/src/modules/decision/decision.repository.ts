import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';

import type { ApprovalRefusalCode } from '@docket/config/src/decision/approval-refusal-code';

import type { Database } from '../../database/database.types';

import { DRIZZLE } from '../../database/database.constants';
import {
  DECISION_KIND,
  DECISION_RESULT,
  decisionTable,
} from '../../database/schemas/decision.schema';

type StartedDecision = Omit<typeof decisionTable.$inferInsert, 'kind' | 'result'>;

@Injectable()
export class DecisionRepository {
  constructor(@Inject(DRIZZLE) private readonly database: Database) {}

  /** Gives the id. The row stays unfinished when the API stops before the end. */
  async startApproval(decision: StartedDecision): Promise<number> {
    const [row] = await this.database
      .insert(decisionTable)
      .values({
        ...decision,
        kind: DECISION_KIND.Approval,
        result: DECISION_RESULT.Unfinished,
      })
      .returning({ id: decisionTable.id });

    if (row === undefined) {
      throw new Error('The decision was not stored');
    }

    return row.id;
  }

  /** Without the code of a refusal it is approved. */
  async finishApproval(id: number, refusalCode?: ApprovalRefusalCode): Promise<void> {
    await this.database
      .update(decisionTable)
      .set({ result: refusalCode ?? DECISION_RESULT.Approved })
      .where(eq(decisionTable.id, id));
  }
}
