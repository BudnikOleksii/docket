import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

import { GitHubError } from './github-error';

export interface LabelTarget {
  owner: string;
  name: string;
  number: number;
  labelName: string;
}

// No name gives the address that removes all labels, and the dots change the path.
const UNSAFE_NAME_SET = new Set(['', '.', '..']);
const LONE_SURROGATE_PATTERN = /\p{Surrogate}/u;

/** Throws for a name of the config that cannot be a part of an address. */
export const checkLabelName = (labelName: string): void => {
  if (UNSAFE_NAME_SET.has(labelName) || LONE_SURROGATE_PATTERN.test(labelName)) {
    throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.ConfigNotReadable });
  }
};

export const getLabelListPath = ({ owner, name, number }: Omit<LabelTarget, 'labelName'>): string =>
  `/repos/${owner}/${name}/issues/${number}/labels`;

export const getLabelPath = ({ labelName, ...target }: LabelTarget): string =>
  `${getLabelListPath(target)}/${encodeURIComponent(labelName)}`;
