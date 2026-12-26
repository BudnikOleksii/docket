import type { FC } from 'react';

import { useFormatter, useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { AgentCommentDto } from '@docket/core/src/api-contract/types.gen';
import { DATA_TIME_FORMAT } from '@docket/entities/src/item/ui/data-time-format';
import { GITHUB_LANGUAGE } from '@docket/entities/src/item/ui/github-language';
import { MarkdownText } from '@docket/ui/src/markdown-text/MarkdownText';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './AgentComment.module.scss';
import { SECTION_TEXT_LEVEL } from './section-text-level';

export interface AgentCommentProps {
  comment: AgentCommentDto | null;
}

/** The report or the question that the owner has to answer. */
export const AgentComment: FC<AgentCommentProps> = ({ comment }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.agentComment`);
  const format = useFormatter();

  if (comment === null) {
    return null;
  }

  const { text, createdAt, url } = comment;

  return (
    <section className={classes['section']}>
      <div className={classes['line']}>
        <Typography variant="section">{translate('title')}</Typography>
        <span>{format.dateTime(new Date(createdAt), DATA_TIME_FORMAT)}</span>
        <a href={url}>{translate('onGitHub')}</a>
      </div>
      <div className={classes['text']} lang={GITHUB_LANGUAGE}>
        <MarkdownText startHeadingLevel={SECTION_TEXT_LEVEL} text={text} />
      </div>
    </section>
  );
};
