import type { FC } from 'react';

import { useRef, useState } from 'react';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Button, BUTTON_VARIANT } from '@docket/ui/src/button/Button';

import type { OpenAnswer } from './use-answer';

import { ANSWER_MODE } from '../lib/get-answer-state';
import { AnswerAlert } from './AnswerAlert';
import { AnswerDialog } from './AnswerDialog';
import { AnswerForm } from './AnswerForm';
import classes from './ItemAnswer.module.scss';

export interface ItemAnswerProps {
  answer: OpenAnswer;
}

/**
 * The parts of a `DecisionPanel`: the form for its column, and for its bar a button that opens the
 * same form in a dialog. Only one of the two is visible, so each says what happened to the last
 * attempt next to its button.
 */
export const ItemAnswer: FC<ItemAnswerProps> = ({ answer }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemAnswer);
  const [isOpen, setIsOpen] = useState(false);
  const openRef = useRef<HTMLButtonElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);
  const isComment = answer.mode === ANSWER_MODE.Comment;

  const handleTryAgain = (): void => {
    // The hidden one of the two does not take the focus.
    openRef.current?.focus();
    sendRef.current?.focus();
  };

  const handleOpen = (): void => {
    setIsOpen(true);
  };

  const handleClose = (): void => {
    setIsOpen(false);
  };

  return (
    <>
      <div className={classes['column']}>
        <AnswerForm answer={answer} sendRef={sendRef}>
          <AnswerAlert answer={answer} onTryAgain={handleTryAgain} />
        </AnswerForm>
      </div>
      {answer.message !== undefined && (
        <div className={classes['bar']}>
          <AnswerAlert answer={answer} onTryAgain={handleTryAgain} />
        </div>
      )}
      <Button
        ref={openRef}
        className={classes['bar']}
        variant={isComment ? BUTTON_VARIANT.Outline : BUTTON_VARIANT.Primary}
        onClick={handleOpen}
      >
        {translate(isComment ? 'open.comment' : 'open.answer')}
      </Button>
      {isOpen && <AnswerDialog answer={answer} onClose={handleClose} />}
    </>
  );
};
