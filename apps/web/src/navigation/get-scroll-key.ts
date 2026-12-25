import type { ParsedLocation } from '@tanstack/react-router';

const QUEUE_PATH = '/';

/**
 * The queue has one place, whether a link or the back button leads to it. Every other page has one
 * for each entry of the history, so a page that was just opened starts at its top.
 */
export const getScrollKey = ({
  pathname,
  href,
  state: { __TSR_key: entryKey },
}: ParsedLocation): string => (pathname === QUEUE_PATH ? pathname : (entryKey ?? href));
