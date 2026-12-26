export const HEADING_LIST = [
  { level: 1, element: 'h1' },
  { level: 2, element: 'h2' },
  { level: 3, element: 'h3' },
  { level: 4, element: 'h4' },
  { level: 5, element: 'h5' },
  { level: 6, element: 'h6' },
] as const;

export type HeadingLevel = (typeof HEADING_LIST)[number]['level'];
