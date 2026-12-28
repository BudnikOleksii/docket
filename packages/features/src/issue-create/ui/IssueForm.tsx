import type { ChangeEvent, FC, Ref } from 'react';

import { useTranslations } from 'use-intl';

import {
  COMMENT_PROBLEM,
  MARKER_START,
  MAX_COMMENT_LENGTH,
} from '@docket/config/src/decision/comment-text';
import {
  ISSUE_TITLE_PROBLEM,
  MAX_ISSUE_TITLE_LENGTH,
} from '@docket/config/src/decision/issue-title';
import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { TextInput } from '@docket/ui/src/text-input/TextInput';
import { Textarea } from '@docket/ui/src/textarea/Textarea';

import type { OpenIssue } from './use-issues';

import { CREATE_BUTTON } from '../lib/get-form-state';

export interface IssueFormProps {
  issue: OpenIssue;
  titleRef: Ref<HTMLInputElement>;
}

/** The title and the text, each with what is wrong with it. */
export const IssueForm: FC<IssueFormProps> = ({ issue, titleRef }) => {
  const translate = useTranslations(I18N_NAMESPACE.issueCreate);
  const { button, title, titleProblem, body, textProblem, changeTitle, changeBody } = issue;
  const isRunning = button === CREATE_BUTTON.Running;

  const getTextNote = (): string | undefined => {
    if (textProblem === COMMENT_PROBLEM.Marked) {
      return translate('problem.marked', { marker: MARKER_START });
    }

    return textProblem === COMMENT_PROBLEM.TooLong
      ? translate('problem.tooLong', { limit: MAX_COMMENT_LENGTH })
      : undefined;
  };

  const handleTitleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    changeTitle(event.target.value);
  };

  const handleBodyChange = (event: ChangeEvent<HTMLTextAreaElement>): void => {
    changeBody(event.target.value);
  };

  const titleNote =
    titleProblem === ISSUE_TITLE_PROBLEM.TooLong
      ? translate('problem.titleTooLong', { limit: MAX_ISSUE_TITLE_LENGTH })
      : undefined;
  const textNote = getTextNote();

  return (
    <>
      <TextInput
        ref={titleRef}
        aria-invalid={titleNote !== undefined}
        autoComplete="off"
        label={translate('label.title')}
        note={titleNote}
        readOnly={isRunning}
        value={title}
        onChange={handleTitleChange}
      />
      <Textarea
        aria-invalid={textNote !== undefined}
        label={translate('label.text')}
        note={textNote}
        readOnly={isRunning}
        value={body}
        onChange={handleBodyChange}
      />
    </>
  );
};
