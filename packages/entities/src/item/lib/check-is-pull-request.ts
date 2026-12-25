const PULL_REQUEST_URL_PATTERN = /\/pull\/\d+$/u;

/** By its address on GitHub, because an item that waits does not say whether it is an issue. */
export const checkIsPullRequest = (url: string): boolean => PULL_REQUEST_URL_PATTERN.test(url);
