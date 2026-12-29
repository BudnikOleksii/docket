import { cleanup, screen } from '@testing-library/react';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { BackendApi, ItemAnswer } from '@docket/core/src/ports/backend-api';
import { prepareAnswerDrafts } from '@docket/features/src/item-answer/lib/answer-drafts';

import { ItemScreen } from '../src/item/ui/ItemScreen';
import { ItemLink } from './ItemLink';
import { renderScreen } from './render-screen';
import { QueueLink, SettingsLink } from './screen-links';

/** For a page on which nobody approves. */
export const neverApprove: BackendApi['approveItem'] = async () => {
  throw new Error('nobody approves here');
};

/** The same for an answer or a comment. */
export const neverComment: BackendApi['commentOnItem'] = async () => {
  throw new Error('nobody comments here');
};

/** The same for a mark, in the queue too. */
export const NEVER_MARK: Pick<BackendApi, 'markSeen' | 'unmarkSeen'> = {
  markSeen: async () => {
    throw new Error('nobody marks here');
  },
  unmarkSeen: async () => {
    throw new Error('nobody marks here');
  },
};

/** The same for an issue. */
export const neverCreateIssue: BackendApi['createIssue'] = async () => {
  throw new Error('nobody creates an issue here');
};

/** Shows the page of this answer instead of the one that was shown before. */
export const openItem = async (answer: ItemAnswer, locale: LocaleCode = 'en'): Promise<void> => {
  cleanup();
  await renderScreen({
    locale,
    screenElement: (
      <ItemScreen
        ItemLink={ItemLink}
        QueueLink={QueueLink}
        SettingsLink={SettingsLink}
        backendApi={{
          fetchItem: async () => answer,
          approveItem: neverApprove,
          commentOnItem: neverComment,
          createIssue: neverCreateIssue,
          ...NEVER_MARK,
        }}
        drafts={prepareAnswerDrafts()}
        number="230"
        owner="owner"
        repo="supertool"
        onAnswered={() => undefined}
        onApproved={() => undefined}
      />
    ),
  });
};

/** Without the narrow space that some versions of ICU put before AM. */
export const getMainText = (): string =>
  screen.getByRole('main').textContent.replaceAll(/\s/gu, ' ');

export const getMainHeading = (): string => screen.getByRole('heading', { level: 1 }).textContent;

export const getSectionHeadingList = (): string[] =>
  screen.queryAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent);
