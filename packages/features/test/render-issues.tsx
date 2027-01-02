import type { FC } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { StrictMode, useRef } from 'react';
import { IntlProvider } from 'use-intl';
import { vi } from 'vitest';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { MergedItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi, IssueAnswer } from '@docket/core/src/ports/backend-api';

import type { UseIssuesOptions } from '../src/issue-create/ui/use-issues';

import { IssueControl } from '../src/issue-create/ui/IssueControl';
import { IssueDialog } from '../src/issue-create/ui/IssueDialog';
import { IssueNotice } from '../src/issue-create/ui/IssueNotice';
import { useIssues } from '../src/issue-create/ui/use-issues';
import { prepareMerged } from './prepare-pull-request';
import { readMessages } from './read-messages';
import { waitForCache } from './render-approval';

interface PageProps extends Omit<UseIssuesOptions, 'answer' | 'mainRef'> {
  answer: MergedItemResponseDto;
}

/** What a surface puts together. */
const Page: FC<PageProps> = ({ answer, ...options }) => {
  const mainRef = useRef<HTMLElement>(null);
  const { getIssue, row, dialog } = useIssues({ ...options, answer, mainRef });

  return (
    <main ref={mainRef} tabIndex={-1}>
      {answer.questionList.map(({ key, text }) => {
        const issue = getIssue(key);

        return (
          <div key={key}>
            <span id={key}>{text}</span>
            {issue && <IssueControl issue={issue} questionId={key} />}
            {issue && <IssueNotice issue={issue} />}
          </div>
        );
      })}
      {row && <IssueNotice issue={row} />}
      {row && <IssueControl issue={row} />}
      {dialog && <IssueDialog issue={dialog} />}
    </main>
  );
};

export const prepareQuestion = (
  text: string,
  question: Partial<MergedItemResponseDto['questionList'][number]> = {},
): MergedItemResponseDto['questionList'][number] => ({
  text,
  key: text,
  heading: null,
  isTicked: false,
  issueNumber: null,
  ...question,
});

/** A row with a reason. */
export const prepareRow = (item: Partial<MergedItemResponseDto> = {}): MergedItemResponseDto => ({
  ...prepareMerged(),
  reasonList: [{ code: 'MERGED_PAST_REVIEW' }],
  ...item,
});

interface OpenIssuesOptions {
  answer: MergedItemResponseDto;
  createIssue?: BackendApi['createIssue'];
  locale?: LocaleCode;
}

/** `show` is a refresh of the page. */
export const openIssues = ({
  answer,
  createIssue = async () => new Promise<IssueAnswer>(() => undefined),
  locale = 'en',
}: OpenIssuesOptions) => {
  const create = vi.fn(createIssue);
  const queryClient = new QueryClient();
  const renderPage = (shownAnswer: MergedItemResponseDto) => (
    <StrictMode>
      <IntlProvider
        locale={locale}
        messages={{
          ...readMessages(locale, I18N_NAMESPACE.item),
          ...readMessages(locale, I18N_NAMESPACE.issueCreate),
        }}
        timeZone="Europe/Kyiv"
      >
        <QueryClientProvider client={queryClient}>
          <Page
            answer={shownAnswer}
            backendApi={{ createIssue: create }}
            number={`${shownAnswer.number}`}
            owner="owner"
            repo="supertool"
          />
        </QueryClientProvider>
      </IntlProvider>
    </StrictMode>
  );
  const { rerender } = render(renderPage(answer));

  return {
    create,
    show: (nextAnswer: MergedItemResponseDto): void => {
      rerender(renderPage(nextAnswer));
    },
  };
};

/** "Issue" is the same word in both languages. */
export const openDialog = (name: RegExp | string = /^Issue/u) => {
  fireEvent.click(screen.getByRole('button', { name }));

  return within(screen.getByRole('dialog'));
};

export const getField = (name: string): HTMLElement => screen.getByRole('textbox', { name });

export const typeIn = (name: string, value: string): void => {
  fireEvent.change(getField(name), { target: { value } });
};

export const press = async (name: string): Promise<void> => {
  const button = screen.getByRole('button', { name });
  button.focus();
  fireEvent.click(button);
  await waitForCache();
};
