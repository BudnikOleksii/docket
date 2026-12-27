import type { FC } from 'react';

import { useRef } from 'react';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Dialog } from '@docket/ui/src/dialog/Dialog';

import type { OpenAnswer } from './use-answer';

import { ANSWER_MODE } from '../lib/get-answer-state';
import { AnswerAlert } from './AnswerAlert';
import { AnswerForm } from './AnswerForm';

export interface AnswerDialogProps {
  answer: OpenAnswer;
  onClose: () => void;
}

export const AnswerDialog: FC<AnswerDialogProps> = ({ answer, onClose }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemAnswer);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);

  const handleTryAgain = (): void => {
    sendRef.current?.focus();
  };

  return (
    <Dialog
      closeLabel={translate('close')}
      focusRef={fieldRef}
      title={translate(answer.mode === ANSWER_MODE.Comment ? 'label.comment' : 'label.answer')}
      onClose={onClose}
    >
      <AnswerForm answer={answer} fieldRef={fieldRef} sendRef={sendRef}>
        <AnswerAlert answer={answer} onTryAgain={handleTryAgain} />
      </AnswerForm>
    </Dialog>
  );
};
