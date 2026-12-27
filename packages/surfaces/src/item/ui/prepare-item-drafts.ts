import type { AnswerDrafts } from '@docket/features/src/item-answer/lib/answer-drafts';
import { prepareAnswerDrafts } from '@docket/features/src/item-answer/lib/answer-drafts';

/** What the user types on the pages of items. The route keeps it for as long as the tab is open. */
export const prepareItemDrafts = (): AnswerDrafts => prepareAnswerDrafts();
