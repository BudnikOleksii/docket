import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { OpenIssueResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { ItemLinkProps } from '@docket/entities/src/item/ui/item-link-props';

import { AgentComment } from './AgentComment';
import { Deviations } from './Deviations';
import { IssueNote } from './IssueNote';
import classes from './OpenIssueContent.module.scss';
import { OpenIssueHead } from './OpenIssueHead';

export interface OpenIssueContentProps {
  issue: OpenIssueResponseDto;
  ItemLink: FC<ItemLinkProps>;
}

const EMPTY_LENGTH = 0;

export const OpenIssueContent: FC<OpenIssueContentProps> = ({ issue, ItemLink }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.openIssue`);
  const { url, deviationList, agentComment } = issue;
  const hasDeviation = deviationList.length > EMPTY_LENGTH;

  return (
    <>
      <OpenIssueHead ItemLink={ItemLink} issue={issue} />
      {hasDeviation && <Deviations deviationList={deviationList} issueUrl={url} />}
      <AgentComment comment={agentComment} />
      {!hasDeviation && agentComment === null && (
        <div className={classes['nothing']}>
          <IssueNote url={url}>{translate('nothingFound')}</IssueNote>
        </div>
      )}
    </>
  );
};
