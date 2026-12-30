import type { RepositoryEntry } from './github.repository';
import type { LimitMemory } from './limit-memory';

import { checkIsPaused } from './check-is-paused';

interface CheckIsLimitedOptions {
  limitMemory: LimitMemory;
  entryList: readonly RepositoryEntry[];
  now: Date;
}

/** A limit belongs to the token, so the one of any repository counts. */
export const checkIsLimited = ({ limitMemory, entryList, now }: CheckIsLimitedOptions): boolean =>
  limitMemory.checkIsLimited(now) || entryList.some((entry) => checkIsPaused(entry, now));
