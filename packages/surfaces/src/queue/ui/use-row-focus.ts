import type { FocusEvent, RefObject } from 'react';

import { useLayoutEffect, useRef } from 'react';

import type { QueueDayDto } from '@docket/core/src/api-contract/types.gen';

import type { NextPlace } from '../lib/get-next-place';

import { getNextPlace } from '../lib/get-next-place';
import { findQuietLine, findTitle, getRowUrl } from './row-place';

interface RowFocus {
  sectionRef: RefObject<HTMLElement | null>;
  handleFocus: (event: FocusEvent<HTMLElement>) => void;
  handleBlur: (event: FocusEvent<HTMLElement>) => void;
}

const HEADING_SELECTOR = 'h2';

const findElement = (section: Element, place: NextPlace | undefined) => {
  if (place === undefined) {
    return undefined;
  }

  return 'url' in place
    ? findTitle(section, place.url)
    : findQuietLine(section, place.quietLineDate);
};

/**
 * Keeps the focus near its row when an answer or a mark takes away what had it. The browser would
 * put it at the start of the page.
 */
export const useRowFocus = (dayList: readonly QueueDayDto[]): RowFocus => {
  const sectionRef = useRef<HTMLElement>(null);
  const focusedUrlRef = useRef<string>(undefined);
  const previousDayListRef = useRef(dayList);

  // After every render, because also a button alone can go away.
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const url = focusedUrlRef.current;
    const previousDayList = previousDayListRef.current;
    previousDayListRef.current = dayList;

    if (section !== null && url !== undefined && document.activeElement === document.body) {
      const element =
        findElement(section, getNextPlace({ url, previousDayList, dayList })) ??
        section.querySelector<HTMLElement>(HEADING_SELECTOR);
      element?.focus({ preventScroll: true });
      element?.scrollIntoView({ block: 'nearest' });
    }
  });

  return {
    sectionRef,
    handleFocus: ({ target }) => {
      focusedUrlRef.current = getRowUrl(target);
    },
    // Not when the window loses the focus, because the element then has it again later.
    handleBlur: ({ target }) => {
      if (target.isConnected && document.activeElement !== target) {
        focusedUrlRef.current = undefined;
      }
    },
  };
};
