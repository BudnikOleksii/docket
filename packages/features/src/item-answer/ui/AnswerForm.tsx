import type { ChangeEventHandler, FC, PropsWithChildren, Ref } from 'react';

import { useTranslations } from 'use-intl';

import {
  COMMENT_PROBLEM,
  MARKER_START,
  MAX_COMMENT_LENGTH,
} from '@docket/config/src/decision/comment-text';
import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Button, BUTTON_VARIANT } from '@docket/ui/src/button/Button';
import { Textarea } from '@docket/ui/src/textarea/Textarea';
import { Typography } from '@docket/ui/src/typography/Typography';

import type { OpenAnswer } from './use-answer';

import { ANSWER_MODE, SEND_BUTTON } from '../lib/get-answer-state';
import classes from './ItemAnswer.module.scss';

/** The children stand next to the button. */
export type AnswerFormProps = PropsWithChildren<{
  answer: OpenAnswer;
  fieldRef?: Ref<HTMLTextAreaElement>;
  sendRef: Ref<HTMLButtonElement>;
}>;

const ACTION_KEY_BY_MODE = {
  [ANSWER_MODE.Resume]: 'action.resume',
  [ANSWER_MODE.Answer]: 'action.answer',
  [ANSWER_MODE.Comment]: 'action.comment',
} as const;

const EXPLANATION_KEY_BY_MODE = {
  [ANSWER_MODE.Resume]: 'explanation.resume',
  [ANSWER_MODE.Answer]: 'explanation.answer',
  [ANSWER_MODE.Comment]: 'explanation.comment',
} as const;

export const AnswerForm: FC<AnswerFormProps> = ({ answer, fieldRef, sendRef, children }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemAnswer);
  const { mode, button, textProblem, text, changeText, send } = answer;
  const isComment = mode === ANSWER_MODE.Comment;

  const getButtonText = (): string => {
    if (button === SEND_BUTTON.Running) {
      return translate('running');
    }

    return translate(
      button === SEND_BUTTON.WaitsForGitHub ? 'waitsForGitHub' : ACTION_KEY_BY_MODE[mode],
    );
  };

  const getNote = (): string | undefined => {
    if (textProblem === COMMENT_PROBLEM.Marked) {
      return translate('problem.marked', { marker: MARKER_START });
    }

    return textProblem === COMMENT_PROBLEM.TooLong
      ? translate('problem.tooLong', { limit: MAX_COMMENT_LENGTH })
      : undefined;
  };

  const handleChange: ChangeEventHandler<HTMLTextAreaElement> = (event) => {
    changeText(event.target.value);
  };

  const note = getNote();

  return (
    <div className={classes['form']}>
      <Textarea
        ref={fieldRef}
        aria-invalid={note !== undefined}
        label={translate(isComment ? 'label.comment' : 'label.answer')}
        note={note}
        readOnly={button === SEND_BUTTON.Running}
        value={text}
        onChange={handleChange}
      />
      {children}
      <Button
        ref={sendRef}
        aria-disabled={button !== SEND_BUTTON.Ready}
        variant={isComment ? BUTTON_VARIANT.Outline : BUTTON_VARIANT.Primary}
        onClick={send}
      >
        {getButtonText()}
      </Button>
      <Typography className={classes['muted']} variant="note">
        {translate(EXPLANATION_KEY_BY_MODE[mode])}
      </Typography>
    </div>
  );
};
