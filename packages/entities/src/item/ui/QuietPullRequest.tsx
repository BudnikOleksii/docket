import type { FC, ReactNode } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { QuietPullRequestDto } from '@docket/core/src/api-contract/types.gen';
import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';
import { Typography } from '@docket/ui/src/typography/Typography';

import type { ItemLinkProps } from './item-link-props';

import { GITHUB_LANGUAGE } from './github-language';
import { PullRequestLine } from './PullRequestLine';
import classes from './QuietPullRequest.module.scss';

export interface QuietPullRequestProps {
  pullRequest: QuietPullRequestDto;
  isRepositoryShown: boolean;
  ItemLink: FC<ItemLinkProps>;
  /** What the user can do with one that is seen. */
  action?: ReactNode;
  message?: ReactNode;
}

export const QuietPullRequest: FC<QuietPullRequestProps> = ({
  pullRequest,
  isRepositoryShown,
  ItemLink,
  action,
  message,
}) => {
  const translate = useTranslations(`${I18N_NAMESPACE.item}.mark`);

  const renderAside = (): ReactNode =>
    pullRequest.isSeen && (
      <>
        <Typography as="span" variant="text">
          {translate('seen')}
        </Typography>
        {action}
      </>
    );

  return (
    <PullRequestLine
      aside={renderAside()}
      isRepositoryShown={isRepositoryShown}
      message={message}
      pullRequest={pullRequest}
    >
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
};
