import type { StoredRepository } from './github.repository';

/** GitHub is not asked before the end of a limit. */
export const checkIsPaused = ({ failure }: Pick<StoredRepository, 'failure'>, now: Date): boolean =>
  failure !== null && failure.limitEndsAt !== null && failure.limitEndsAt > now;
