export interface IssueTarget {
  owner: string;
  name: string;
  /** Both go to GitHub character by character. */
  title: string;
  body: string;
}

export const getIssueListPath = ({ owner, name }: Pick<IssueTarget, 'name' | 'owner'>): string =>
  `/repos/${owner}/${name}/issues`;
