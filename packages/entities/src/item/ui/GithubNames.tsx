import type { FC } from 'react';

import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';

import { GITHUB_LANGUAGE } from './github-language';

export interface GithubNamesProps {
  nameList: readonly string[];
}

const NAME_SEPARATOR = ', ';

/** Names or paths from GitHub inside a sentence of Docket. */
export const GithubNames: FC<GithubNamesProps> = ({ nameList }) => (
  <span lang={GITHUB_LANGUAGE}>
    <MarkedText text={nameList.join(NAME_SEPARATOR)} />
  </span>
);
