import {
  API_PROBLEM_KIND,
  ApiProblemError,
} from '@docket/core/src/primitives/api-problem/api-problem';

/** What the port rejects with after a complete answer that is an error. */
export const ERROR_500 = new ApiProblemError({ kind: API_PROBLEM_KIND.ErrorStatus, status: 500 });

export const NOT_READABLE = new ApiProblemError({ kind: API_PROBLEM_KIND.NotReadable });
