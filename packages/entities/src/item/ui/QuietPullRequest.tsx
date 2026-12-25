import type { FC } from 'react';

import type { QueuePullRequestDto } from '@docket/core/src/api-contract/types.gen';

import { GITHUB_LANGUAGE } from './github-language';
import { PullRequestLine } from './PullRequestLine';
import classes from './QuietPullRequest.module.scss';

export interface QuietPullRequestProps {
  pullRequest: QueuePullRequestDto;
  isRepositoryShown: boolean;
}

export const QuietPullRequest: FC<QuietPullRequestProps> = ({ pullRequest, isRepositoryShown }) => (
  <PullRequestLine isRepositoryShown={isRepositoryShown} pullRequest={pullRequest}>
    <a className={classes['title']} href={pullRequest.url} lang={GITHUB_LANGUAGE}>
      {pullRequest.title}
    </a>
  </PullRequestLine>
);
