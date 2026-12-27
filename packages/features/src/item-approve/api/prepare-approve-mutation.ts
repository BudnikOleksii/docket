import type { QueryClient } from '@tanstack/react-query';

import { mutationOptions } from '@tanstack/react-query';

import type { ApprovalRefusalDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import type { NextFocus } from '@docket/entities/src/item/api/leave-queue';
import { leaveQueue } from '@docket/entities/src/item/api/leave-queue';
import type { ItemAddress } from '@docket/entities/src/item/api/prepare-item-query';
import { prepareItemKey } from '@docket/entities/src/item/api/prepare-item-query';

export type ApproveResult =
  | { isApproved: true; headSha: string; nextFocus: NextFocus }
  | { isApproved: false; refusal: ApprovalRefusalDto };

interface PrepareApproveMutationOptions extends ItemAddress {
  backendApi: Pick<BackendApi, 'approveItem'>;
  queryClient: QueryClient;
}

interface SendApprovalOptions {
  queryClient: QueryClient;
  address: ItemAddress;
  send: () => Promise<unknown>;
}

const APPROVE_KEY = 'approve';
const NOTHING = 0;

/** The API finds a repository in any case, so the key is the same for each. */
export const prepareApproveKey = ({ owner, repo, number }: ItemAddress): string[] => [
  APPROVE_KEY,
  owner.toLowerCase(),
  repo.toLowerCase(),
  number,
];

/** Asks the cache and not the screen, which knows of the first click only after it was drawn. */
export const sendApproval = async ({
  queryClient,
  address,
  send,
}: SendApprovalOptions): Promise<void> => {
  const runningCount = queryClient.isMutating({
    mutationKey: prepareApproveKey(address),
    exact: true,
  });

  if (runningCount === NOTHING) {
    await send();
  }
};

/** What has to happen also after the page went away is here and not in the page. */
export const prepareApproveMutation = ({
  backendApi,
  queryClient,
  ...address
}: PrepareApproveMutationOptions) => {
  const askForItemAgain = (): void => {
    void queryClient.invalidateQueries({ queryKey: prepareItemKey(address), exact: true });
  };

  return mutationOptions({
    mutationKey: prepareApproveKey(address),
    networkMode: 'always',
    retry: false,
    // The page reads the last attempt from here for as long as the tab is open.
    gcTime: Number.POSITIVE_INFINITY,
    mutationFn: async (headSha: string): Promise<ApproveResult> => {
      const answer = await backendApi.approveItem({ ...address, headSha });

      if ('code' in answer) {
        return { isApproved: false, refusal: answer };
      }

      const nextFocus = await leaveQueue(queryClient, address);

      return { isApproved: true, headSha: answer.headSha, nextFocus };
    },
    onSuccess: ({ isApproved }) => {
      if (!isApproved) {
        askForItemAgain();
      }
    },
    onError: askForItemAgain,
  });
};
