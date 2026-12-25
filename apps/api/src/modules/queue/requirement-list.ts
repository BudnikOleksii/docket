import { createHash } from 'node:crypto';

interface Requirement {
  id: string;
  text: string;
}

const HEADING_PATTERN = /^(?<marks>#{1,6})\s+(?<title>.+?)\s*#*\s*$/u;
const FENCE_PATTERN = /^\s*(?:```|~~~)/u;
const TOP_LEVEL_ITEM_PATTERN = /^(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(?<text>.*)$/u;
const TRAILING_SPACE_PATTERN = /[^\S\n]+$/gmu;
const INDENT_PATTERN = /^\s/u;
const SECTION_LEVEL = 2;
const HASH_LENGTH = 12;
const SECTION_LIST = [
  { kind: 'B', titlePattern: /^behaviou?rs?\b/iu },
  { kind: 'A', titlePattern: /^acceptance criteria\b/iu },
];

const getUnfencedLineList = (body: string): string[] => {
  let isInFence = false;

  return body
    .replaceAll('\r\n', '\n')
    .replaceAll(TRAILING_SPACE_PATTERN, '')
    .trim()
    .split('\n')
    .filter((line) => {
      const isFence = FENCE_PATTERN.test(line);
      isInFence = isFence ? !isInFence : isInFence;

      return !isFence && !isInFence;
    });
};

/** Reads one section line by line; indented lines and lines right below an item belong to it. */
class SectionReader {
  readonly textList: string[] = [];

  private isInSection = false;

  private isItemOpen = false;

  private isAfterBlank = false;

  constructor(private readonly titlePattern: RegExp) {}

  readLine(line: string): void {
    const { marks, title = '' } = HEADING_PATTERN.exec(line)?.groups ?? {};

    if (marks !== undefined) {
      this.readHeading(marks.length, title);
    } else if (this.isInSection) {
      if (line !== '') {
        this.readText(line);
      }

      this.isAfterBlank = line === '';
    }
  }

  private readHeading(level: number, title: string): void {
    this.isItemOpen = false;

    if (level <= SECTION_LEVEL) {
      this.isInSection = level === SECTION_LEVEL && this.titlePattern.test(title);
    }
  }

  private readText(line: string): void {
    const text = TOP_LEVEL_ITEM_PATTERN.exec(line)?.groups?.['text'];

    if (text !== undefined) {
      this.textList.push(text.trim());
      this.isItemOpen = true;
    } else if (this.isItemOpen && (!this.isAfterBlank || INDENT_PATTERN.test(line))) {
      this.textList.push(`${this.textList.pop() ?? ''} ${line.trim()}`);
    } else {
      this.isItemOpen = false;
    }
  }
}

/** The rule of `parseStoryItemList` in `scripts/afk/requirements.mjs`, which a contract test compares. */
export const getRequirementList = (body: string | null): Requirement[] => {
  const lineList = getUnfencedLineList(body ?? '');

  return SECTION_LIST.flatMap(({ kind, titlePattern }) => {
    const reader = new SectionReader(titlePattern);

    for (const line of lineList) {
      reader.readLine(line);
    }

    return reader.textList
      .filter((text) => text !== '')
      .map((text, index) => ({ id: `${kind}${index + 1}`, text }));
  });
};

/** What `of` in the marker of a deviation holds. */
export const getRequirementHash = (text: string): string =>
  createHash('sha256').update(text).digest('hex').slice(0, HASH_LENGTH);
