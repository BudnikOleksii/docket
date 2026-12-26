interface GetComparisonUrlOptions {
  /** The address on GitHub. */
  pullRequestUrl: string;
  readSha: string;
  newSha: string;
}

/** Two dots compare the commits themselves. Three would show the wrong lines after a force-push. */
export const getComparisonUrl = ({
  pullRequestUrl,
  readSha,
  newSha,
}: GetComparisonUrlOptions): string =>
  new URL(`../compare/${readSha}..${newSha}`, pullRequestUrl).href;
