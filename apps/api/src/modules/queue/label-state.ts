import type { LabelEvent, OpenIssue } from './queue-input.types';

const LAST_INDEX = -1;

const checkIsSameLabel = (left: string, right: string): boolean =>
  left.toLowerCase() === right.toLowerCase();

export const checkHasLabel = (
  { labelNameList }: Pick<OpenIssue, 'labelNameList'>,
  labelName: string,
): boolean => labelNameList.some((name) => checkIsSameLabel(name, labelName));

export const getLastLabelEvent = (
  { labelEventList }: Pick<OpenIssue, 'labelEventList'>,
  labelName: string,
): LabelEvent | undefined =>
  labelEventList
    .filter((event) => checkIsSameLabel(event.labelName, labelName))
    .toSorted((left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt))
    .at(LAST_INDEX);
