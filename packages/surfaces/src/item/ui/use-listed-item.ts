import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { ProofKind } from '@docket/config/src/item/proof-kind';
import { PROOF_KIND } from '@docket/config/src/item/proof-kind';
import type { ReviewItemStatus } from '@docket/config/src/item/review-item-status';
import { REVIEW_ITEM_STATUS } from '@docket/config/src/item/review-item-status';
import type { ProofDto, ReviewItemDto } from '@docket/core/src/api-contract/types.gen';
import type { BadgeTone } from '@docket/ui/src/badge/Badge';
import { BADGE_TONE } from '@docket/ui/src/badge/Badge';
import type { ListedItem, ListedProof } from '@docket/ui/src/item-list/ItemList';

const MESSAGE_KEY_BY_STATUS = {
  [REVIEW_ITEM_STATUS.Done]: 'done',
  [REVIEW_ITEM_STATUS.Partial]: 'partial',
  [REVIEW_ITEM_STATUS.Missing]: 'missing',
  [REVIEW_ITEM_STATUS.Unclear]: 'unclear',
  [REVIEW_ITEM_STATUS.Deviated]: 'deviated',
  [REVIEW_ITEM_STATUS.NotARequirement]: 'notARequirement',
} as const;

const TONE_BY_STATUS: Record<ReviewItemStatus, BadgeTone> = {
  [REVIEW_ITEM_STATUS.Done]: BADGE_TONE.Good,
  [REVIEW_ITEM_STATUS.Partial]: BADGE_TONE.Bad,
  [REVIEW_ITEM_STATUS.Missing]: BADGE_TONE.Bad,
  [REVIEW_ITEM_STATUS.Unclear]: BADGE_TONE.Waiting,
  [REVIEW_ITEM_STATUS.Deviated]: BADGE_TONE.Waiting,
  [REVIEW_ITEM_STATUS.NotARequirement]: BADGE_TONE.Neutral,
};

/** The other kinds are shown as the review has them. */
const MESSAGE_KEY_BY_PROOF_KIND = {
  [PROOF_KIND.File]: null,
  [PROOF_KIND.Ci]: 'ci',
  [PROOF_KIND.Diff]: 'diff',
  [PROOF_KIND.Report]: 'report',
  [PROOF_KIND.Other]: null,
} as const satisfies Record<ProofKind, string | null>;

// Green next to "Claim" would look like the proof that is missing.
const getTone = ({ status, isClaim }: ReviewItemDto): BadgeTone =>
  isClaim && status === REVIEW_ITEM_STATUS.Done ? BADGE_TONE.Neutral : TONE_BY_STATUS[status];

/** Turns the codes of a requirement into words. */
export const useListedItem = (): ((item: ReviewItemDto) => ListedItem) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.requirements`);

  const getListedProof = ({ kind, text, place }: ProofDto, index: number): ListedProof => {
    const messageKey = MESSAGE_KEY_BY_PROOF_KIND[kind];

    return {
      id: `${index}`,
      text: messageKey === null ? text : translate(`proof.${messageKey}`),
      url: place?.url ?? null,
      isInListLanguage: messageKey === null,
    };
  };

  return (item) => {
    const { id, text, note, status, isClaim, proofList } = item;
    const words = {
      id,
      text,
      note,
      status: {
        label: translate(`status.${MESSAGE_KEY_BY_STATUS[status]}`),
        tone: getTone(item),
      },
    };

    return isClaim
      ? { ...words, claimLabel: translate('claim') }
      : { ...words, proofList: proofList.map(getListedProof) };
  };
};
