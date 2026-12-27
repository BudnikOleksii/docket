import type { FC } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { StrictMode } from 'react';
import { vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { BackendApi, CommentAnswer, ItemAnswer } from '@docket/core/src/ports/backend-api';

import type { UseAnswerOptions } from '../src/item-answer/ui/use-answer';

import { prepareAnswerDrafts } from '../src/item-answer/lib/answer-drafts';
import { ItemAnswer as ItemAnswerParts } from '../src/item-answer/ui/ItemAnswer';
import { useAnswer } from '../src/item-answer/ui/use-answer';
import { prepareIssue } from './prepare-issue';
import { Texts, waitForCache } from './render-approval';

const FIRST = 0;

const Page: FC<UseAnswerOptions> = (options) => {
  const answer = useAnswer(options);

  return answer && <ItemAnswerParts answer={answer} />;
};

interface OpenAnswerPageOptions {
  answer?: ItemAnswer;
  commentOnItem?: BackendApi['commentOnItem'];
  locale?: LocaleCode;
}

/** `show` is a refresh of the page, `leave` is the way to the queue. */
export const openAnswerPage = ({
  answer = prepareIssue(),
  commentOnItem = async () => new Promise<CommentAnswer>(() => undefined),
  locale = 'en',
}: OpenAnswerPageOptions = {}) => {
  const comment = vi.fn(commentOnItem);
  const handleAnswered = vi.fn<UseAnswerOptions['onAnswered']>();
  const queryClient = new QueryClient();
  const drafts = prepareAnswerDrafts();

  const renderPage = (shownAnswer: ItemAnswer | undefined, number = '230') => (
    <StrictMode>
      <Texts locale={locale}>
        <QueryClientProvider client={queryClient}>
          {shownAnswer !== undefined && (
            <Page
              answer={shownAnswer}
              backendApi={{ commentOnItem: comment }}
              drafts={drafts}
              number={number}
              owner="owner"
              repo="supertool"
              onAnswered={handleAnswered}
            />
          )}
        </QueryClientProvider>
      </Texts>
    </StrictMode>
  );
  const { rerender } = render(renderPage(answer));

  return {
    comment,
    handleAnswered,
    show: (nextAnswer: ItemAnswer, number?: string): void => {
      rerender(renderPage(nextAnswer, number));
    },
    leave: (): void => {
      rerender(renderPage(undefined));
    },
  };
};

/** The one of the column. An open dialog has its own. */
export const getField = (): HTMLTextAreaElement => {
  const [field] = screen.getAllByRole<HTMLTextAreaElement>('textbox');

  if (field === undefined) {
    throw new Error('there is no field');
  }

  return field;
};

/** What is said about the last attempt: next to the button of the column, and the same in the bar. */
export const getAlert = (): HTMLElement => {
  const [columnAlert, barAlert] = screen.getAllByRole('alert');

  if (columnAlert === undefined || columnAlert.textContent !== barAlert?.textContent) {
    throw new Error('the column and the bar do not say the same');
  }

  return columnAlert;
};

export const type = (text: string, field = getField()): void => {
  fireEvent.change(field, { target: { value: text } });
};

const SEND_NAME = /^(?:Send|Надісл|Надсил|Comment|Прокоментувати)/u;

/** The first one is in the column, and the one that opens the dialog comes after it. */
export const getSendButton = (): HTMLElement => {
  const button = screen.getAllByRole('button', { name: SEND_NAME }).at(FIRST);

  if (button === undefined) {
    throw new Error('there is no button');
  }

  return button;
};

export const pressSend = async (button = getSendButton()): Promise<void> => {
  button.focus();
  fireEvent.click(button);
  await waitForCache();
};

export const openDialog = (name = 'Answer') => {
  const opener = screen.getByRole('button', { name });
  opener.focus();
  fireEvent.click(opener);

  return within(screen.getByRole('dialog'));
};
