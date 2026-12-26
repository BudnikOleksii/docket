import { GitHubError } from './github-error';

/** For an answer whose failure means something else at this place. */
export const replaceFailure = async <T>(
  answer: Promise<T>,
  replace: (failure: GitHubError) => GitHubError,
): Promise<T> => {
  try {
    return await answer;
  } catch (error) {
    throw error instanceof GitHubError ? replace(error) : error;
  }
};
