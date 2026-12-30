export const NEW_REPOSITORY = {
  owner: 'owner',
  name: 'demo',
  readAt: '2026-12-24T13:00:00Z',
  failure: null,
};

export const NO_REPOSITORY_LIST = { isRecorded: false, repositoryList: [] };

/** It names no repository, so the entries of the page are the ones of the list. */
export const CONNECTION = {
  isRecorded: false,
  login: 'owner',
  failureCode: null,
  repositoryList: [],
};

export const EMPTY_QUEUE = { repositoryList: [], waitingList: [], dayList: [] };

export const ANSWER_DELAY_MS = 500;
