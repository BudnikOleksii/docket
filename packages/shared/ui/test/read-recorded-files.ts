import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ITEM_DIRECTORY = join(
  import.meta.dirname,
  '../../../../apps/api/fixtures/github/supertool/items',
);

export interface RecordedFile {
  filename: string;
  additions: number;
  deletions: number;
  patch: string;
}

/** The files of a pull request as GitHub gave them. */
export const readRecordedFiles = (number: number): RecordedFile[] =>
  JSON.parse(readFileSync(join(ITEM_DIRECTORY, `${number}`, 'files.json'), 'utf8'));
