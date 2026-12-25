export const GITHUB_OPTIONS = Symbol('GITHUB_OPTIONS');

export interface GitHubOptions {
  baseUrl: string;
  requestTimeoutMs: number;
  maxWaitMs: number;
}

/** Constants and no environment variables: a variable could send the token to any address. */
export const DEFAULT_GITHUB_OPTIONS: GitHubOptions = {
  baseUrl: 'https://api.github.com',
  requestTimeoutMs: 5000,
  maxWaitMs: 8000,
};
