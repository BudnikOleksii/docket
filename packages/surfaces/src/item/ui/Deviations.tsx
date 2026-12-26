import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { OpenIssueResponseDto } from '@docket/core/src/api-contract/types.gen';
import { GITHUB_LANGUAGE } from '@docket/entities/src/item/ui/github-language';
import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';
import { MarkdownLine } from '@docket/ui/src/markdown-line/MarkdownLine';
import { MarkdownText } from '@docket/ui/src/markdown-text/MarkdownText';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './Deviations.module.scss';
import { IssueNote } from './IssueNote';
import { SECTION_TEXT_LEVEL } from './section-text-level';

export interface DeviationsProps extends Pick<OpenIssueResponseDto, 'deviationList'> {
  issueUrl: string;
}

export const Deviations: FC<DeviationsProps> = ({ deviationList, issueUrl }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.openIssue`);

  return (
    <section className={classes['section']}>
      <Typography variant="section">{translate('deviations')}</Typography>
      <ul className={classes['list']}>
        {deviationList.map(({ id, text, reason }) => (
          <li key={id} className={classes['item']}>
            <Typography as="span" className={classes['id']} variant="code">
              <MarkedText text={id} />
            </Typography>
            <div className={classes['content']}>
              {text === null ? (
                <IssueNote url={issueUrl}>{translate('textNotKnown')}</IssueNote>
              ) : (
                <Typography lang={GITHUB_LANGUAGE} variant="text">
                  <MarkdownLine text={text} />
                </Typography>
              )}
              <Typography className={classes['label']} variant="note">
                {translate('agentReason')}
              </Typography>
              <div lang={GITHUB_LANGUAGE}>
                <MarkdownText startHeadingLevel={SECTION_TEXT_LEVEL} text={reason} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};
