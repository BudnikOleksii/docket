import type { FocusEvent, RefCallback } from 'react';

import { useCallback, useLayoutEffect, useRef } from 'react';

interface HeadingFocus {
  headingRef: RefCallback<HTMLElement>;
  handleFocus: (event: FocusEvent<HTMLElement>) => void;
  handleBlur: (event: FocusEvent<HTMLElement>) => void;
}

/**
 * Moves the focus to the heading when the element that has it, or the one around it that fits the
 * selector, leaves the page.
 */
export const useHeadingFocus = (selector: string): HeadingFocus => {
  const headingElementRef = useRef<HTMLElement>(null);
  const focusedElementRef = useRef<Element>(null);

  // After every render, because the element can leave with any of them.
  useLayoutEffect(() => {
    if (focusedElementRef.current?.isConnected === false) {
      focusedElementRef.current = null;

      if (document.activeElement === document.body) {
        headingElementRef.current?.focus();
      }
    }
  });

  const headingRef = useCallback<RefCallback<HTMLElement>>((element) => {
    headingElementRef.current = element;
  }, []);

  return {
    headingRef,
    handleFocus: ({ target }) => {
      focusedElementRef.current = target.closest(selector);
    },
    // Not when the window loses the focus, because the element then has it again later.
    handleBlur: ({ target }) => {
      if (target.isConnected && document.activeElement !== target) {
        focusedElementRef.current = null;
      }
    },
  };
};
