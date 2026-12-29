import { QueryClient } from '@tanstack/react-query';
import { act, cleanup, fireEvent, screen } from '@testing-library/react';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import { prepareAnswerDrafts } from '@docket/features/src/item-answer/lib/answer-drafts';

import type { MarkServer } from './mark-server';

import { ItemScreen } from '../src/item/ui/ItemScreen';
import { prepareOpenDays } from '../src/queue/lib/open-days';
import { QueueScreen } from '../src/queue/ui/QueueScreen';
import { ItemLink } from './ItemLink';
import { neverApprove, neverComment } from './open-item';
import { advanceTime, renderScreen } from './render-screen';
import { QueueLink, SettingsLink } from './screen-links';

interface GoToOptions {
  number?: number;
  locale?: LocaleCode;
}

const SINGLE_CLICK = 1;
export const SECOND_CLICK = 2;

/** The two screens of one tab. A screen that is opened takes the place of the one before it. */
export const prepareTab = ({ backendApi }: MarkServer) => {
  const queryClient = new QueryClient();
  const openDays = prepareOpenDays();

  const openQueue = async ({ locale = 'en' }: GoToOptions = {}): Promise<void> => {
    cleanup();
    await renderScreen({
      locale,
      queryClient,
      screenElement: (
        <QueueScreen
          ItemLink={ItemLink}
          QueueLink={QueueLink}
          SettingsLink={SettingsLink}
          backendApi={backendApi}
          openDays={openDays}
        />
      ),
    });
  };

  const openItem = async ({ number, locale = 'en' }: GoToOptions): Promise<void> => {
    cleanup();
    await renderScreen({
      locale,
      queryClient,
      screenElement: (
        <ItemScreen
          ItemLink={ItemLink}
          QueueLink={QueueLink}
          SettingsLink={SettingsLink}
          backendApi={{ ...backendApi, approveItem: neverApprove, commentOnItem: neverComment }}
          drafts={prepareAnswerDrafts()}
          number={`${number}`}
          owner="owner"
          repo="supertool"
          onAnswered={() => undefined}
          onApproved={() => undefined}
        />
      ),
    });
  };

  return { openQueue, openItem };
};

export const getButton = (name: string): HTMLElement => screen.getByRole('button', { name });

export const getCheckbox = (name: string): HTMLElement => screen.getByRole('checkbox', { name });

/** Focuses it too, as a browser does, and ends when nothing is left to do. */
export const click = async (element: HTMLElement, detail = SINGLE_CLICK): Promise<void> => {
  act(() => {
    element.focus();
  });
  fireEvent.click(element, { detail });
  await advanceTime();
};

/** Before the first press is drawn. */
export const pressTwice = (element: HTMLElement): void => {
  act(() => {
    element.click();
    element.click();
  });
};

/** Runs what the API does. */
export const answer = async (send: (() => void) | undefined): Promise<void> => {
  send?.();
  await advanceTime();
};

/** The numbers of the rows and of the entries of the quiet lines, for each day. */
export const getPlaceList = (): string[] =>
  screen.getAllByText(/^#\d+$/u).map((number) => {
    const isQuiet = number.closest('[data-quiet-line]') !== null;

    return `${isQuiet ? 'quiet ' : ''}${number.textContent}`;
  });

export const getTitle = (number: number): HTMLElement | undefined =>
  screen
    .getAllByRole('link', { hidden: true })
    .find((link) => link.getAttribute('href') === `/owner/supertool/${number}`);
