import type { FC } from 'react';

import { Fragment } from 'react';

import { REASON_CODE } from '@docket/config/src/queue/reason-code';
import type { QueueRowDto } from '@docket/core/src/api-contract/types.gen';
import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';
import { MarkdownLine } from '@docket/ui/src/markdown-line/MarkdownLine';
import { Typography } from '@docket/ui/src/typography/Typography';

import type { ItemLinkProps } from './item-link-props';

import { GITHUB_LANGUAGE } from './github-language';
import { PullRequestLine } from './PullRequestLine';
import classes from './QueueRow.module.scss';
import { ReasonText } from './ReasonText';

export interface QueueRowProps {
  row: QueueRowDto;
  isRepositoryShown: boolean;
  ItemLink: FC<ItemLinkProps>;
}

const PART_SEPARATOR = ' · ';

export const QueueRow: FC<QueueRowProps> = ({ row, isRepositoryShown, ItemLink }) => {
  const [firstReason, ...otherReasonList] = row.reasonList;

  return (
    <PullRequestLine isRepositoryShown={isRepositoryShown} pullRequest={row}>
      <ItemLink className={classes['title']} number={row.number} repository={row.repository}>
        {firstReason !== undefined && <ReasonText reason={firstReason} />}
      </ItemLink>
      <Typography className={classes['detail']} variant="text">
        <span lang={GITHUB_LANGUAGE}>
          {firstReason?.code === REASON_CODE.QuestionNotAnswered ? (
            <>
              “<MarkdownLine text={firstReason.firstQuestion} />”
            </>
          ) : (
            <MarkedText text={row.title} />
          )}
        </span>
        {otherReasonList.map((reason) => (
          <Fragment key={reason.code}>
            {PART_SEPARATOR}
            <ReasonText reason={reason} />
          </Fragment>
        ))}
      </Typography>
    </PullRequestLine>
  );
};
