import type { QueryClient } from '@tanstack/react-query';

import { MutationObserver, mutationOptions } from '@tanstack/react-query';

import type {
  BackendApi,
  CreateIssueOptions,
  IssueAnswer,
} from '@docket/core/src/ports/backend-api';
import { applyMark, askAgainAfterMark } from '@docket/entities/src/item/api/apply-mark';
import type { ItemAddress } from '@docket/entities/src/item/api/prepare-item-query';

export type IssueApi = Pick<BackendApi, 'createIssue'>;

interface SendIssueOptions {
  backendApi: IssueApi;
  queryClient: QueryClient;
  request: CreateIssueOptions;
}

const ISSUE_KEY = 'issue';
const SEPARATOR = '/';
const NOTHING = 0;

/** The API finds a repository in any case, so the key is the same for each. */
const prepareItemIssueKey = ({ owner, repo, number }: ItemAddress): string[] => [
  ISSUE_KEY,
  [owner, repo, number].join(SEPARATOR).toLowerCase(),
];

/** The attempts of this tab for one pull request, also those of a page that is gone. */
export const prepareIssueFilters = (address: ItemAddress) => ({
  mutationKey: prepareItemIssueKey(address),
});

const prepareIssueMutation = ({ backendApi, queryClient, request }: SendIssueOptions) =>
  mutationOptions({
    mutationKey: [...prepareItemIssueKey(request), request.itemKey],
    networkMode: 'always',
    retry: false,
    // The page reads the attempts from here for as long as the tab is open.
    gcTime: Number.POSITIVE_INFINITY,
    mutationFn: async (options: CreateIssueOptions): Promise<IssueAnswer> => {
      const answer = await backendApi.createIssue(options);

      if (typeof answer !== 'number') {
        void askAgainAfterMark(queryClient, options);

        return answer;
      }

      const { title: _title, body: _body, ...target } = options;
      await applyMark(queryClient, { ...target, isSeen: true, issueNumber: answer });

      return answer;
    },
    onError: () => {
      void askAgainAfterMark(queryClient, request);
    },
  });

/**
 * Sends one request, or none while one for the same question or row runs. It asks the cache and not
 * the screen, which knows of the first click only after it was drawn. What has to happen also after
 * the page went away is here, and what became of it is read from the cache.
 */
export const createIssue = async (options: SendIssueOptions): Promise<void> => {
  const { queryClient, request } = options;
  const mutation = prepareIssueMutation(options);

  if (queryClient.isMutating({ mutationKey: mutation.mutationKey, exact: true }) !== NOTHING) {
    return;
  }

  const observer = new MutationObserver(queryClient, mutation);
  await observer.mutate(request).catch(() => undefined);
};
