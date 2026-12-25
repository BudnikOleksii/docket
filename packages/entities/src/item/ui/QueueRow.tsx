import type { FC } from 'react';

import { Fragment } from 'react';

import { REASON_CODE } from '@docket/config/src/queue/reason-code';
import type { QueueRowDto } from '@docket/core/src/api-contract/types.gen';
import { Typography } from '@docket/ui/src/typography/Typography';

import { GITHUB_LANGUAGE } from './github-language';
import { PullRequestLine } from './PullRequestLine';
import classes from './QueueRow.module.scss';
import { ReasonText } from './ReasonText';

export interface QueueRowProps {
  row: QueueRowDto;
  isRepositoryShown: boolean;
}

const PART_SEPARATOR = ' · ';

export const QueueRow: FC<QueueRowProps> = ({ row, isRepositoryShown }) => {
  const [firstReason, ...otherReasonList] = row.reasonList;
  const githubText =
    firstReason?.code === REASON_CODE.QuestionNotAnswered
      ? `“${firstReason.firstQuestion}”`
      : row.title;

  return (
    <PullRequestLine isRepositoryShown={isRepositoryShown} pullRequest={row}>
      <a className={classes['title']} href={row.url}>
        {firstReason !== undefined && <ReasonText reason={firstReason} />}
      </a>
      <Typography className={classes['detail']} variant="text">
        <span lang={GITHUB_LANGUAGE}>{githubText}</span>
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
