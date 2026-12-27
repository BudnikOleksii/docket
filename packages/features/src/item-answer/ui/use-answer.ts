import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

import { ITEM_STATE } from '@docket/config/src/item/item-state';
import type {
  ItemResponseDto,
  OpenIssueResponseDto,
} from '@docket/core/src/api-contract/types.gen';
import type { BackendApi, ItemAnswer } from '@docket/core/src/ports/backend-api';
import type { NextFocus } from '@docket/entities/src/item/api/leave-queue';
import type { ItemAddress } from '@docket/entities/src/item/api/prepare-item-query';

import type { AnswerRequest } from '../api/prepare-answer-mutation';
import type { AnswerDrafts } from '../lib/answer-drafts';
import type { AnswerMessage } from '../lib/get-answer-message';
import type { AnswerMode, AnswerState, OpenItem } from '../lib/get-answer-state';

import { prepareAnswerMutation, sendAnswer } from '../api/prepare-answer-mutation';
import { checkIsPosted } from '../lib/get-answer-message';
import { ANSWER_MODE, getAnswerState, SEND_BUTTON } from '../lib/get-answer-state';
import { useAnswerAttempts } from './use-answer-attempts';

/** What was posted, and where the focus goes in the queue. */
export interface PostedAnswer {
  repositoryName: string;
  number: string;
  /** The label that stopped the agent is gone. */
  isResumed: boolean;
  nextFocus: NextFocus;
}

export interface UseAnswerOptions extends ItemAddress {
  backendApi: Pick<BackendApi, 'commentOnItem'>;
  /** What the API says about the item. */
  answer: ItemAnswer | undefined;
  drafts: AnswerDrafts;
  onAnswered: (postedAnswer: PostedAnswer) => void;
}

export interface OpenAnswer extends AnswerState {
  text: string;
  message: AnswerMessage | undefined;
  /** For an attempt that runs, or for GitHub. */
  isWaiting: boolean;
  /** The address on GitHub. */
  itemUrl: string;
  changeText: (text: string) => void;
  send: () => void;
  /** Asks only for the removal of the label. */
  removeLabel: () => void;
}

const getOpenItem = (
  answer: ItemAnswer | undefined,
): ItemResponseDto | OpenIssueResponseDto | undefined =>
  answer !== undefined && 'state' in answer && answer.state !== ITEM_STATE.Merged
    ? answer
    : undefined;

const convertItem = (item: ItemResponseDto | OpenIssueResponseDto): OpenItem => ({
  isPullRequest: item.state === ITEM_STATE.Open,
  reasonCode: item.reason?.code ?? null,
  hasFailure: item.repository.failure !== null,
});

/** A label that is left matters only for as long as the issue is stopped. */
const checkIsShown = (message: AnswerMessage, mode: AnswerMode): boolean =>
  !checkIsPosted(message) || !message.isResuming || mode === ANSWER_MODE.Resume;

/** Undefined when there is nothing to answer. */
export const useAnswer = ({
  backendApi,
  answer,
  drafts,
  onAnswered,
  ...address
}: UseAnswerOptions): OpenAnswer | undefined => {
  const queryClient = useQueryClient();
  const { mutateAsync } = useMutation(
    prepareAnswerMutation({ backendApi, queryClient, drafts, ...address }),
  );
  const text = useSyncExternalStore(drafts.subscribe, () => drafts.get(address));
  const item = getOpenItem(answer);
  const { isRunning, message } = useAnswerAttempts({
    address,
    onAnswered: ({ isResumed, nextFocus }) => {
      onAnswered({
        repositoryName: answer?.repository?.name ?? address.repo,
        number: address.number,
        isResumed,
        nextFocus,
      });
    },
  });
  const state = getAnswerState({ item: item && convertItem(item), text, isRunning });

  if (item === undefined || state === undefined) {
    return undefined;
  }

  const sendRequest = (request: AnswerRequest): void => {
    void sendAnswer({
      queryClient,
      address,
      // The failure is read from the cache, like everything about an attempt.
      send: async () => mutateAsync(request).catch(() => undefined),
    });
  };

  return {
    ...state,
    text,
    message: message && checkIsShown(message, state.mode) ? message : undefined,
    isWaiting: state.button === SEND_BUTTON.Running || state.button === SEND_BUTTON.WaitsForGitHub,
    itemUrl: item.url,
    changeText: (nextText) => {
      drafts.set(address, nextText);
    },
    send: () => {
      sendRequest({ body: text, resume: state.mode === ANSWER_MODE.Resume });
    },
    removeLabel: () => {
      sendRequest({ body: null, resume: true });
    },
  };
};
