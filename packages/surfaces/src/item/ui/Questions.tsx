import type { FC } from 'react';

import { useId } from 'react';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { MergedItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import { GITHUB_LANGUAGE } from '@docket/entities/src/item/ui/github-language';
import type { ItemIssues } from '@docket/features/src/issue-create/ui/use-issues';
import { Checkbox } from '@docket/ui/src/checkbox/Checkbox';
import { MarkdownLine } from '@docket/ui/src/markdown-line/MarkdownLine';
import { Typography } from '@docket/ui/src/typography/Typography';

import { groupQuestions } from '../lib/group-questions';
import { GithubTextList } from './GithubTextList';
import { QuestionIssue } from './QuestionIssue';
import classes from './Questions.module.scss';

export interface QuestionsProps extends Pick<MergedItemResponseDto, 'questionList'> {
  onTick: (questionKey: string, isTicked: boolean) => void;
  getIssue: ItemIssues['getIssue'];
}

export const Questions: FC<QuestionsProps> = ({
  questionList: allQuestionList,
  onTick,
  getIssue,
}) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.merged`);
  const id = useId();

  return groupQuestions(allQuestionList).map(({ id: groupId, heading, questionList }) => (
    <section key={groupId}>
      {heading === null ? (
        <Typography variant="section">{translate('noHeading')}</Typography>
      ) : (
        <Typography lang={GITHUB_LANGUAGE} variant="section">
          <MarkdownLine text={heading} />
        </Typography>
      )}
      <GithubTextList
        itemList={questionList.map(({ key, text, isTicked }) => ({
          id: key,
          content: (
            <div className={classes['question']}>
              <Checkbox
                isChecked={isTicked}
                labelledBy={`${id}${key}`}
                onChange={(isNowTicked) => {
                  onTick(key, isNowTicked);
                }}
              />
              <span className={classes['text']} id={`${id}${key}`}>
                <MarkdownLine text={text} />
              </span>
              <QuestionIssue issue={getIssue(key)} questionId={`${id}${key}`} />
            </div>
          ),
        }))}
      />
    </section>
  ));
};
