import type { FC } from 'react';

import type { QueuePullRequestDto } from '@docket/core/src/api-contract/types.gen';
import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';

import type { ItemLinkProps } from './item-link-props';

import { GITHUB_LANGUAGE } from './github-language';
import { PullRequestLine } from './PullRequestLine';
import classes from './QuietPullRequest.module.scss';

export interface QuietPullRequestProps {
  pullRequest: QueuePullRequestDto;
  isRepositoryShown: boolean;
  ItemLink: FC<ItemLinkProps>;
}

export const QuietPullRequest: FC<QuietPullRequestProps> = ({
  pullRequest,
  isRepositoryShown,
  ItemLink,
}) => (
  <PullRequestLine isRepositoryShown={isRepositoryShown} pullRequest={pullRequest}>
    <ItemLink
      className={classes['title']}
      number={pullRequest.number}
      repository={pullRequest.repository}
    >
      <span lang={GITHUB_LANGUAGE}>
        <MarkedText text={pullRequest.title} />
      </span>
    </ItemLink>
  </PullRequestLine>
);
