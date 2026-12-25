import { PROOF_KIND } from '@docket/config/src/item/proof-kind';

import type { ProofDto } from './dtos/proof.dto';
import type { RepositoryCommit } from './get-blob-url';

import { checkIsMarkdown } from './check-is-markdown';
import { getBlobUrl } from './get-blob-url';

interface PrepareProofOptions extends RepositoryCommit {
  text: string;
}

interface Place {
  path: string;
  startLine: number;
  endLine: number;
}

/** `path:line` or `path:start-end`, as `scripts/afk/story-review.mjs` accepts it. */
const PLACE_PATTERN = /^(?<path>[^\s:]+):(?<start>[1-9]\d*)(?:-(?<end>[1-9]\d*))?$/u;
/** GitHub shows Markdown rendered, and a line has no anchor there. */
const SOURCE_VIEW = '?plain=1';

/** The evidence without a line. */
export const NAMED_PROOF_KIND_LIST = [PROOF_KIND.Ci, PROOF_KIND.Diff, PROOF_KIND.Report];

const parsePlace = (text: string): Place | undefined => {
  const { path, start, end = start } = PLACE_PATTERN.exec(text)?.groups ?? {};
  const [startLine, endLine] = [Number(start), Number(end)];

  return path === undefined || endLine < startLine ? undefined : { path, startLine, endLine };
};

const getPlaceUrl = (
  { path, startLine, endLine }: Place,
  { repository, sha }: RepositoryCommit,
): string => {
  const view = checkIsMarkdown(path) ? SOURCE_VIEW : '';
  const range = endLine === startLine ? '' : `-L${endLine}`;

  return `${getBlobUrl({ repository, sha, path })}${view}#L${startLine}${range}`;
};

export const prepareProof = ({ text, ...commit }: PrepareProofOptions): ProofDto => {
  const namedKind = NAMED_PROOF_KIND_LIST.find((kind) => kind === text);

  if (namedKind !== undefined) {
    return { kind: namedKind, text, place: null };
  }

  const place = parsePlace(text);

  return place === undefined
    ? { kind: PROOF_KIND.Other, text, place: null }
    : { kind: PROOF_KIND.File, text, place: { ...place, url: getPlaceUrl(place, commit) } };
};
