import type { LiveApp } from './live-app';
import type { LocalGitHub, LocalPull } from './local-github';

import { prepareRiskyPull } from './live-queue';

export const PULL_NUMBER = 5;

export const NEW_HEAD = '9af65c453c1fc78398359d525e5137d1abd23091';

export const PUSHED_AT = '2026-12-24T09:30:00Z';

/** Set before the push of the head, so it does not count. */
export const OLD_LABEL = {
  labelNameList: ['approved'],
  labelEventList: [{ labelName: 'approved', createdAt: '2026-12-24T09:00:00Z' }],
};

/** `owner/demo` #5 needs approval, unless `pull` says something else. */
export const setApprovablePull = (github: LocalGitHub, pull: Partial<LocalPull> = {}): void => {
  github.repositoryByName.set('owner/demo', {
    pullList: [prepareRiskyPull({ pushedAt: PUSHED_AT, ...pull })],
  });
};

export const pushNewHead = (github: LocalGitHub, pushedAt = '2026-12-24T13:00:00Z'): void => {
  github.push(PULL_NUMBER, { headSha: NEW_HEAD, pushedAt });
};

/** Its number and its reason, or an empty text when it does not wait. */
export const fetchWaiting = async (app: LiveApp): Promise<string> => {
  const { waitingList } = await app.fetchQueue();

  return waitingList.map(({ number, reason }) => `${number} ${reason.code}`).join(', ');
};
