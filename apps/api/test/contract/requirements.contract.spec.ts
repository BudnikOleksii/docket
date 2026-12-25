import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

import { getRequirementHash, getRequirementList } from '../../src/modules/queue/requirement-list';

interface Requirement {
  id: string;
  text: string;
}

interface RequirementScripts {
  parseStoryItemList: (body: string) => Requirement[];
  buildDeviationMarker: (options: { marker: { item: string }; itemList: Requirement[] }) => {
    of: string;
  };
}

const SCRIPT_PATH = resolve(process.cwd(), '../../scripts/afk/requirements.mjs');
const RECORDED_PATH = resolve(process.cwd(), 'fixtures/github/supertool/items/230/issue.json');
const RECORDED_COUNT = 12;

const WRITTEN_BODY = [
  '## Behaviour of the page',
  '',
  'An introduction.',
  '',
  '1. One with **bold**  ',
  '   - nested',
  '     1. deeper',
  '',
  '   A paragraph of it.',
  '2) Two',
  'on the next line',
  '',
  '```md',
  '3. An example',
  '## Acceptance criteria',
  '```',
  '',
  'Not a part of it.',
  '',
  '### A smaller heading ###',
  '',
  '* Three',
  '  ~~~',
  '  - code',
  '  ~~~',
  '  after the code',
  '- ',
  '',
  '## Acceptance criteria',
  '- [ ] open',
  '- [x] ticked',
  '+ [X]  ticked too\t',
  '- [ ]',
  '  only below',
  '',
  '## Behaviour',
  '',
  '1. A second section',
  '# Another part',
  '- not one',
];
const WRITTEN_COUNT = 8;

describe('the requirements of a story', () => {
  let scripts: RequirementScripts = {
    parseStoryItemList: () => [],
    buildDeviationMarker: () => ({ of: '' }),
  };
  let recordedBody = '';

  beforeAll(async () => {
    scripts = await import(pathToFileURL(SCRIPT_PATH).href);
    ({ body: recordedBody } = JSON.parse(await readFile(RECORDED_PATH, 'utf8')));
  });

  it.each([
    { name: 'the recorded #230', getBody: () => recordedBody, count: RECORDED_COUNT },
    {
      name: 'a list with nested lines and code blocks',
      getBody: () => WRITTEN_BODY.join('\n'),
      count: WRITTEN_COUNT,
    },
    {
      name: 'the same list with line breaks of Windows',
      getBody: () => WRITTEN_BODY.join('\r\n'),
      count: WRITTEN_COUNT,
    },
  ])('have the ids, texts and hashes of afk for $name', ({ getBody, count }) => {
    const body = getBody();
    const requirementList = getRequirementList(body);
    const itemList = scripts.parseStoryItemList(body);

    expect(requirementList).toHaveLength(count);
    expect(requirementList).toEqual(itemList);
    expect(requirementList.map(({ text }) => getRequirementHash(text))).toEqual(
      itemList.map(({ id }) => scripts.buildDeviationMarker({ marker: { item: id }, itemList }).of),
    );
  });
});
