interface DraftAddress {
  owner: string;
  repo: string;
  number: string;
}

/** The texts that the user has typed and not posted yet, one for each item. */
export interface AnswerDrafts {
  get: (address: DraftAddress) => string;
  set: (address: DraftAddress, text: string) => void;
  remove: (address: DraftAddress) => void;
  /** Returns how to stop it. */
  subscribe: (onChange: () => void) => () => void;
}

const NO_TEXT = '';

/** The API finds a repository in any case, so the key is the same for each. */
const getKey = ({ owner, repo, number }: DraftAddress): string =>
  `${owner}/${repo}/${number}`.toLowerCase();

export const prepareAnswerDrafts = (): AnswerDrafts => {
  const textByKey = new Map<string, string>();
  const listenerSet = new Set<() => void>();
  const reportChange = (): void => {
    for (const listener of listenerSet) {
      listener();
    }
  };

  return {
    get: (address) => textByKey.get(getKey(address)) ?? NO_TEXT,
    set: (address, text) => {
      textByKey.set(getKey(address), text);
      reportChange();
    },
    remove: (address) => {
      textByKey.delete(getKey(address));
      reportChange();
    },
    subscribe: (onChange) => {
      listenerSet.add(onChange);

      return () => {
        listenerSet.delete(onChange);
      };
    },
  };
};
