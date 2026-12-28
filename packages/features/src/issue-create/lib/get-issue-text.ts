interface IssueTextOptions {
  number: number;
  mergeCommitSha: string | null;
  /** One line of Markdown, as the API gives it. Undefined for a whole row. */
  question?: string | undefined;
}

/**
 * What the owner finds in the dialog. It is content for a repository in English and no message of
 * the interface. GitHub makes links of the number and of the SHA, so neither is code.
 */
export const getIssueText = ({ number, mergeCommitSha, question }: IssueTextOptions): string => {
  const mergeCommit = mergeCommitSha === null ? '' : `, merge commit ${mergeCommitSha}`;
  const quote = question === undefined ? '' : `\n\n> ${question}`;

  return `Pull request #${number}${mergeCommit}${quote}`;
};
