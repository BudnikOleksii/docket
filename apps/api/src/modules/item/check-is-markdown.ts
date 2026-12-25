const MARKDOWN_PATTERN = /\.mdx?$/u;

export const checkIsMarkdown = (path: string): boolean => MARKDOWN_PATTERN.test(path);
