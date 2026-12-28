const DAY_MS = 86_400_000;

/** The days of the queue. */
export const DAY_COUNT = 7;

const FETCH_WINDOW_MS = (DAY_COUNT + 1) * DAY_MS;

/** One window for every request: a reading deletes the stored merges that are outside of its own. */
export const getMergedSince = (now: Date): Date => new Date(now.getTime() - FETCH_WINDOW_MS);
