import type { ParsedLocation } from '@tanstack/react-router';

import { getApprovalCount } from './last-approval';

const QUEUE_PATH = '/';

/**
 * The queue has one place, whether a link or the back button leads to it. Every other page has one
 * for each entry of the history, so a page that was just opened starts at its top.
 * After an approval the queue starts at its top, so from then on its place has another key.
 */
export const getScrollKey = ({
  pathname,
  href,
  state: { __TSR_key: entryKey },
}: ParsedLocation): string =>
  pathname === QUEUE_PATH ? `${pathname}#${getApprovalCount()}` : (entryKey ?? href);
