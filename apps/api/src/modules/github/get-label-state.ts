import type { LabelState } from '@docket/config/src/decision/label-state';
import { LABEL_STATE } from '@docket/config/src/decision/label-state';

/** GitHub does not tell the names of labels apart by their case. */
export const getLabelState = (labelNameList: readonly string[], labelName: string): LabelState =>
  labelNameList.some((name) => name.toLowerCase() === labelName.toLowerCase())
    ? LABEL_STATE.Set
    : LABEL_STATE.NotSet;
