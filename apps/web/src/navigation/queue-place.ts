import type { HistoryState } from '@tanstack/react-router';

declare module '@tanstack/react-router' {
  interface HistoryState {
    /** Names the stored scroll position of the queue; none before the first approval. */
    queuePlace?: string | undefined;
  }
}

let queuePlace: string | undefined = undefined;

export const getQueuePlace = (): string | undefined => queuePlace;

/** After a load of the page, from the entry of the history that it shows. */
export const setQueuePlace = (place: string | undefined): void => {
  queuePlace = place;
};

/**
 * The router keeps the scroll positions of a tab over a reload, so a name must never come again: a
 * count would start anew and find the position of an earlier approval.
 */
export const startNewQueuePlace = (): void => {
  queuePlace = crypto.randomUUID();
};

/** For every navigation, because only the history keeps the name over a reload. */
export const prepareHistoryState = (): HistoryState => ({ queuePlace });
