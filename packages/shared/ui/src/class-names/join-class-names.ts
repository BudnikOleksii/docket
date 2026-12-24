export const joinClassNames = (...classNameList: (string | undefined)[]): string =>
  classNameList.filter(Boolean).join(' ');
