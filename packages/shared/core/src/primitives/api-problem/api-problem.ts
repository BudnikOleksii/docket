export const API_PROBLEM_KIND = {
  /** No connection, nothing within the time limit, or an answer that broke off. */
  NoAnswer: 'NO_ANSWER',
  /** An error status without a refusal that Docket knows. */
  ErrorStatus: 'ERROR_STATUS',
  /** A success status with something that is not an answer to the request. */
  NotReadable: 'NOT_READABLE',
} as const;

export type ApiProblem =
  | { kind: typeof API_PROBLEM_KIND.ErrorStatus; status: number }
  | { kind: typeof API_PROBLEM_KIND.NoAnswer }
  | { kind: typeof API_PROBLEM_KIND.NotReadable };

const NO_ANSWER: ApiProblem = { kind: API_PROBLEM_KIND.NoAnswer };

/** It never holds the body of an answer or its address. */
export class ApiProblemError extends Error {
  public readonly problem: ApiProblem;

  public constructor(problem: ApiProblem, options?: ErrorOptions) {
    super(problem.kind, options);
    this.name = 'ApiProblemError';
    this.problem = problem;
  }
}

/** An error of another origin says nothing about an answer. */
export const getApiProblem = (error: unknown): ApiProblem =>
  error instanceof ApiProblemError ? error.problem : NO_ANSWER;
