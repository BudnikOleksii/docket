import { PROOF_KIND } from '@docket/config/src/item/proof-kind';
import type { ReviewItemGroup } from '@docket/config/src/item/review-item-group';
import { REVIEW_ITEM_GROUP } from '@docket/config/src/item/review-item-group';
import type { ReviewItemStatus } from '@docket/config/src/item/review-item-status';
import { REVIEW_ITEM_STATUS } from '@docket/config/src/item/review-item-status';

import type { ProofDto } from './dtos/proof.dto';
import type { ReviewItemDto } from './dtos/review-item.dto';
import type { RepositoryCommit } from './get-blob-url';

import { prepareProof } from './prepare-proof';

interface ReviewedItem {
  id: string;
  text: string;
  status: ReviewItemStatus;
  note?: string | undefined;
  evidenceList: string[];
  testList: string[];
}

interface PrepareReviewItemListOptions extends RepositoryCommit {
  itemList: readonly ReviewedItem[];
}

/** The status decides first; a claim matters only where it leaves the group open. */
const GROUP_BY_STATUS: Record<ReviewItemStatus, ReviewItemGroup | undefined> = {
  [REVIEW_ITEM_STATUS.Deviated]: REVIEW_ITEM_GROUP.Deviated,
  [REVIEW_ITEM_STATUS.Partial]: REVIEW_ITEM_GROUP.Open,
  [REVIEW_ITEM_STATUS.Missing]: REVIEW_ITEM_GROUP.Open,
  [REVIEW_ITEM_STATUS.Unclear]: REVIEW_ITEM_GROUP.Open,
  [REVIEW_ITEM_STATUS.Done]: undefined,
  [REVIEW_ITEM_STATUS.NotARequirement]: undefined,
};

/** Nobody verified a report, so alone it proves nothing. */
const checkIsClaim = (proofList: readonly ProofDto[]): boolean =>
  proofList.length > 0 && proofList.every(({ kind }) => kind === PROOF_KIND.Report);

const prepareReviewItem = (
  { id, text, status, note, evidenceList, testList }: ReviewedItem,
  commit: RepositoryCommit,
): ReviewItemDto => {
  const proofList = [...evidenceList, ...testList].map((proof) =>
    prepareProof({ ...commit, text: proof }),
  );
  const isClaim = checkIsClaim(proofList);

  return {
    id,
    text,
    status,
    note: note ?? null,
    group: GROUP_BY_STATUS[status] ?? (isClaim ? REVIEW_ITEM_GROUP.Claim : REVIEW_ITEM_GROUP.Rest),
    isClaim,
    proofList,
  };
};

/** Group by group; inside a group the order of the review stays. */
export const prepareReviewItemList = ({
  itemList,
  ...commit
}: PrepareReviewItemListOptions): ReviewItemDto[] => {
  const preparedList = itemList.map((item) => prepareReviewItem(item, commit));

  return Object.values(REVIEW_ITEM_GROUP).flatMap((group) =>
    preparedList.filter((item) => item.group === group),
  );
};
