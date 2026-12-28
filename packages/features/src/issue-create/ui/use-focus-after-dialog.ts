import type { RefCallback, RefObject } from 'react';

import { useEffect, useRef } from 'react';

interface UseFocusAfterDialogOptions {
  isOpen: boolean;
  mainRef: RefObject<HTMLElement | null>;
}

interface Opener {
  itemKey: string;
  element: HTMLElement;
}

interface FocusAfterDialog {
  rememberOpener: (opener: Opener) => void;
  /** For the link that takes the place of the button. */
  prepareLinkRef: (itemKey: string) => RefCallback<HTMLAnchorElement>;
}

/** The dialog gives the focus back itself, but only to a button that is still there. */
export const useFocusAfterDialog = ({
  isOpen,
  mainRef,
}: UseFocusAfterDialogOptions): FocusAfterDialog => {
  const openerRef = useRef<Opener>(null);
  const linkByKeyRef = useRef(new Map<string, HTMLAnchorElement>());

  // After every render, because the answer that takes the button away can come at any time.
  useEffect(() => {
    const opener = openerRef.current;

    if (isOpen || opener === null || opener.element.isConnected) {
      return;
    }

    openerRef.current = null;

    if (document.activeElement === document.body) {
      const target = linkByKeyRef.current.get(opener.itemKey) ?? mainRef.current;
      target?.focus({ preventScroll: true });
    }
  });

  return {
    rememberOpener: (opener) => {
      openerRef.current = opener;
    },
    prepareLinkRef: (itemKey) => (link) => {
      if (link === null) {
        linkByKeyRef.current.delete(itemKey);
      } else {
        linkByKeyRef.current.set(itemKey, link);
      }
    },
  };
};
