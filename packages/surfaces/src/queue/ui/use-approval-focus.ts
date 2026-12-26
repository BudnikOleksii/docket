import type { Ref, RefCallback } from 'react';

import { useCallback, useEffect, useRef } from 'react';

import type { QueueResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { NextFocus } from '@docket/features/src/item-approve/api/prepare-approve-mutation';
import { NEXT_FOCUS_KIND } from '@docket/features/src/item-approve/api/prepare-approve-mutation';

interface UseApprovalFocusOptions {
  nextFocus: NextFocus | undefined;
  queue: QueueResponseDto | undefined;
  isError: boolean;
}

/** The card whose title takes the focus. */
export interface FocusedCard {
  url: string | undefined;
  ref: Ref<HTMLAnchorElement>;
}

interface ApprovalFocus {
  headingRef: RefCallback<HTMLElement>;
  focusedCard: FocusedCard;
}

const FIRST = 0;

const getCardUrl = (
  nextFocus: NextFocus | undefined,
  queue: QueueResponseDto | undefined,
): string | undefined => {
  if (nextFocus?.kind === NEXT_FOCUS_KIND.Card) {
    return nextFocus.url;
  }

  return nextFocus?.kind === NEXT_FOCUS_KIND.FirstCard
    ? queue?.waitingList.at(FIRST)?.url
    : undefined;
};

/** Moves the focus once, as soon as it is known whether there is a card for it. */
export const useApprovalFocus = ({
  nextFocus,
  queue,
  isError,
}: UseApprovalFocusOptions): ApprovalFocus => {
  const headingElementRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLAnchorElement>(null);
  const isDoneRef = useRef(false);
  const isPlaceKnown = nextFocus !== undefined && (queue !== undefined || isError);

  useEffect(() => {
    if (isPlaceKnown && !isDoneRef.current) {
      isDoneRef.current = true;
      // The queue opens at its top.
      (cardRef.current ?? headingElementRef.current)?.focus({ preventScroll: true });
    }
  }, [isPlaceKnown]);

  const headingRef = useCallback<RefCallback<HTMLElement>>((element) => {
    headingElementRef.current = element;
  }, []);

  return { headingRef, focusedCard: { url: getCardUrl(nextFocus, queue), ref: cardRef } };
};
