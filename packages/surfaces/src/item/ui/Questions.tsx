import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { MergedItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import { GITHUB_LANGUAGE } from '@docket/entities/src/item/ui/github-language';
import { MarkdownLine } from '@docket/ui/src/markdown-line/MarkdownLine';
import { Typography } from '@docket/ui/src/typography/Typography';

import { groupQuestions } from '../lib/group-questions';
import { GithubTextList } from './GithubTextList';

export type QuestionsProps = Pick<MergedItemResponseDto, 'questionList'>;

export const Questions: FC<QuestionsProps> = ({ questionList }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.merged`);

  return groupQuestions(questionList).map(({ startIndex, heading, textList }) => (
    <section key={startIndex}>
      {heading === null ? (
        <Typography variant="section">{translate('noHeading')}</Typography>
      ) : (
        <Typography lang={GITHUB_LANGUAGE} variant="section">
          <MarkdownLine text={heading} />
        </Typography>
      )}
      <GithubTextList
        itemList={textList.map((text, index) => ({
          id: `${index}`,
          content: <MarkdownLine text={text} />,
        }))}
      />
    </section>
  ));
};
