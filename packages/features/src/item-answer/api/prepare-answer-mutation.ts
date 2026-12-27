import type { QueryClient } from '@tanstack/react-query';

import { mutationOptions } from '@tanstack/react-query';

import { COMMENT_STATE } from '@docket/config/src/decision/comment-state';
import type { CommentRefusalDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import type { NextFocus } from '@docket/entities/src/item/api/leave-queue';
import { leaveQueue } from '@docket/entities/src/item/api/leave-queue';
import type { ItemAddress } from '@docket/entities/src/item/api/prepare-item-query';
import { prepareItemKey } from '@docket/entities/src/item/api/prepare-item-query';

import type { AnswerDrafts } from '../lib/answer-drafts';

export interface AnswerRequest {
  /** Null only removes the label, for a comment that is posted already. */
  body: string | null;
  resume: boolean;
}

export type AnswerResult =
  | { isDone: true; isResumed: boolean; nextFocus: NextFocus }
  | { isDone: false; refusal: CommentRefusalDto };

interface PrepareAnswerMutationOptions extends ItemAddress {
  backendApi: Pick<BackendApi, 'commentOnItem'>;
  queryClient: QueryClient;
  drafts: AnswerDrafts;
}

interface SendAnswerOptions {
  queryClient: QueryClient;
  address: ItemAddress;
  send: () => Promise<unknown>;
}

const ANSWER_KEY = 'answer';
const NOTHING = 0;

/** The API finds a repository in any case, so the key is the same for each. */
export const prepareAnswerKey = ({ owner, repo, number }: ItemAddress): string[] => [
  ANSWER_KEY,
  owner.toLowerCase(),
  repo.toLowerCase(),
  number,
];

/** Asks the cache and not the screen, which knows of the first click only after it was drawn. */
export const sendAnswer = async ({
  queryClient,
  address,
  send,
}: SendAnswerOptions): Promise<void> => {
  const runningCount = queryClient.isMutating({
    mutationKey: prepareAnswerKey(address),
    exact: true,
  });

  if (runningCount === NOTHING) {
    await send();
  }
};

/** What has to happen also after the page went away is here and not in the page. */
export const prepareAnswerMutation = ({
  backendApi,
  queryClient,
  drafts,
  ...address
}: PrepareAnswerMutationOptions) => {
  const askForItemAgain = (): void => {
    void queryClient.invalidateQueries({ queryKey: prepareItemKey(address), exact: true });
  };

  return mutationOptions({
    mutationKey: prepareAnswerKey(address),
    networkMode: 'always',
    retry: false,
    // The page reads the attempts from here for as long as the tab is open.
    gcTime: Number.POSITIVE_INFINITY,
    mutationFn: async ({ body, resume }: AnswerRequest): Promise<AnswerResult> => {
      const answer = await backendApi.commentOnItem({ ...address, body, resume });
      const isRefused = 'code' in answer;

      // The text of a request without one is not posted, it is a new one.
      if (body !== null && (!isRefused || answer.commentState === COMMENT_STATE.Posted)) {
        drafts.remove(address);
      }

      if (isRefused) {
        return { isDone: false, refusal: answer };
      }

      return {
        isDone: true,
        isResumed: answer.isResumed,
        nextFocus: await leaveQueue(queryClient, address),
      };
    },
    onSuccess: ({ isDone }) => {
      if (!isDone) {
        askForItemAgain();
      }
    },
    onError: askForItemAgain,
  });
};
