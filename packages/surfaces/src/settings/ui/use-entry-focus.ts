import type { FocusEvent, RefCallback } from 'react';

import { useCallback, useLayoutEffect, useRef } from 'react';

interface EntryFocus {
  headingRef: RefCallback<HTMLElement>;
  handleFocus: (event: FocusEvent<HTMLElement>) => void;
  handleBlur: (event: FocusEvent<HTMLElement>) => void;
}

/** Moves the focus to the heading when the entry that has it leaves the list. */
export const useEntryFocus = (): EntryFocus => {
  const headingElementRef = useRef<HTMLElement>(null);
  const focusedEntryRef = useRef<Element>(null);

  // After every render, because the list can change with any of them.
  useLayoutEffect(() => {
    if (focusedEntryRef.current?.isConnected === false) {
      focusedEntryRef.current = null;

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
      focusedEntryRef.current = target.closest('li');
    },
    // Not when the window loses the focus, because the element then has it again later.
    handleBlur: ({ target }) => {
      if (target.isConnected && document.activeElement !== target) {
        focusedEntryRef.current = null;
      }
    },
  };
};
