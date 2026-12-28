import type { RefCallback, RefObject } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';
import { ITEM_STATE } from '@docket/config/src/item/item-state';
import type { MergedItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { ItemAnswer } from '@docket/core/src/ports/backend-api';
import type { ItemAddress } from '@docket/entities/src/item/api/prepare-item-query';

import type { IssueApi } from '../api/create-issue';
import type { FormState } from '../lib/get-form-state';
import type { IssueMessage } from '../lib/get-issue-message';

import { createIssue } from '../api/create-issue';
import { getFormState } from '../lib/get-form-state';
import { getIssueMessage } from '../lib/get-issue-message';
import { getIssueText } from '../lib/get-issue-text';
import { useFocusAfterDialog } from './use-focus-after-dialog';
import { useIssueAttempts } from './use-issue-attempts';

export interface UseIssuesOptions extends ItemAddress {
  backendApi: IssueApi;
  /** What the API says about the item. */
  answer: ItemAnswer | undefined;
  /** It gets the focus when neither the button nor the link is there after the dialog. */
  mainRef: RefObject<HTMLElement | null>;
}

/** The issue of a question or a row, or what offers one. */
export interface ItemIssue {
  issueNumber: number | null;
  /** About the last attempt. Undefined while the dialog says it. */
  message: IssueMessage | undefined;
  /** The address on GitHub. */
  pullRequestUrl: string;
  linkRef: RefCallback<HTMLAnchorElement>;
  open: (button: HTMLElement) => void;
}

export interface OpenIssue extends FormState {
  isWholeRow: boolean;
  title: string;
  body: string;
  message: IssueMessage | undefined;
  /** The address on GitHub. */
  pullRequestUrl: string;
  changeTitle: (title: string) => void;
  changeBody: (body: string) => void;
  send: () => void;
  close: () => void;
}

export interface ItemIssues {
  /** Undefined for a key that the pull request does not have. */
  getIssue: (itemKey: string) => ItemIssue | undefined;
  /** For the whole pull request, when it has an issue or can get one. */
  row: ItemIssue | undefined;
  dialog: OpenIssue | undefined;
}

interface Texts {
  title: string;
  body: string;
}

/** What the dialog needs. The next answer can take the question away, and the dialog stays. */
interface OpenedDialog {
  itemKey: string;
  pullRequestUrl: string;
  firstBody: string;
}

const EMPTY_LENGTH = 0;
const NO_TITLE = '';

const getMergedItem = (answer: ItemAnswer | undefined): MergedItemResponseDto | undefined =>
  answer !== undefined && 'state' in answer && answer.state === ITEM_STATE.Merged
    ? answer
    : undefined;

const findSource = (
  item: MergedItemResponseDto | undefined,
  itemKey: string,
): { question?: string; issueNumber: number | null } | undefined => {
  if (itemKey === WHOLE_ROW_KEY) {
    return item && { issueNumber: item.issueNumber };
  }

  const question = item?.questionList.find(({ key }) => key === itemKey);

  return question && { question: question.text, issueNumber: question.issueNumber };
};

const checkHasRowIssue = ({
  issueNumber,
  reasonList,
  questionList,
}: MergedItemResponseDto): boolean =>
  issueNumber !== null ||
  (reasonList.length > EMPTY_LENGTH && questionList.length === EMPTY_LENGTH);

/** Everything that the page of one item needs to make issues from it. */
export const useIssues = ({
  backendApi,
  answer,
  mainRef,
  ...address
}: UseIssuesOptions): ItemIssues => {
  const queryClient = useQueryClient();
  const getAttempt = useIssueAttempts(address);
  const [opened, setOpened] = useState<OpenedDialog>();
  const [typedByKey, setTypedByKey] = useState<Readonly<Record<string, Texts>>>({});
  const item = getMergedItem(answer);
  const isOpen = opened !== undefined && getAttempt(opened.itemKey)?.isCreated !== true;
  const { rememberOpener, prepareLinkRef } = useFocusAfterDialog({ isOpen, mainRef });

  const getIssue = (itemKey: string): ItemIssue | undefined => {
    const source = findSource(item, itemKey);

    if (item === undefined || source === undefined) {
      return undefined;
    }

    const { number, mergeCommitSha, url: pullRequestUrl } = item;
    const { question, issueNumber } = source;
    const isShownInDialog = isOpen && opened.itemKey === itemKey;

    return {
      issueNumber,
      message:
        issueNumber !== null || isShownInDialog
          ? undefined
          : getIssueMessage({ storedNumber: null, attempt: getAttempt(itemKey) }),
      pullRequestUrl,
      linkRef: prepareLinkRef(itemKey),
      open: (button) => {
        rememberOpener({ itemKey, element: button });
        setOpened({
          itemKey,
          pullRequestUrl,
          firstBody: getIssueText({ number, mergeCommitSha, question }),
        });
      },
    };
  };

  const prepareDialog = ({ itemKey, pullRequestUrl, firstBody }: OpenedDialog): OpenIssue => {
    const attempt = getAttempt(itemKey);
    const { title, body } = typedByKey[itemKey] ?? attempt ?? { title: NO_TITLE, body: firstBody };

    const changeTexts = (change: Partial<Texts>): void => {
      setTypedByKey((typed) => ({ ...typed, [itemKey]: { title, body, ...change } }));
    };

    return {
      ...getFormState({
        title,
        body,
        isRunning: attempt?.isRunning === true,
        hasFailure: (answer?.repository?.failure ?? null) !== null,
      }),
      isWholeRow: itemKey === WHOLE_ROW_KEY,
      title,
      body,
      message: getIssueMessage({
        storedNumber: findSource(item, itemKey)?.issueNumber ?? null,
        attempt,
      }),
      pullRequestUrl,
      changeTitle: (nextTitle) => {
        changeTexts({ title: nextTitle });
      },
      changeBody: (nextBody) => {
        changeTexts({ body: nextBody });
      },
      send: () => {
        void createIssue({
          backendApi,
          queryClient,
          request: { ...address, itemKey, title, body },
        });
      },
      close: () => {
        setOpened(undefined);
      },
    };
  };

  return {
    getIssue,
    row: item !== undefined && checkHasRowIssue(item) ? getIssue(WHOLE_ROW_KEY) : undefined,
    dialog: isOpen ? prepareDialog(opened) : undefined,
  };
};
