interface CountedFile {
  addedCount: number;
  deletedCount: number;
}

const NO_LINES = 0;

export const getLineCount = (fileList: readonly CountedFile[]): number =>
  fileList.reduce((sum, { addedCount, deletedCount }) => sum + addedCount + deletedCount, NO_LINES);
