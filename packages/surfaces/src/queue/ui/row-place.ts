/** The names of the places in the page that can get the focus after a mark. */
type RowPlace = Record<'data-row-url', string>;
type QuietLinePlace = Record<'data-quiet-line', string>;

const ROW_SELECTOR = '[data-row-url]';
const QUIET_LINE_SELECTOR = '[data-quiet-line]';

/** For a row and for an entry of the quiet line. */
export const prepareRowPlace = (url: string): RowPlace => ({ 'data-row-url': url });

export const prepareQuietLinePlace = (date: string): QuietLinePlace => ({
  'data-quiet-line': date,
});

const findPlace = (container: Element, selector: string): HTMLElement[] => [
  ...container.querySelectorAll<HTMLElement>(selector),
];

export const getRowUrl = (element: Element): string | undefined =>
  element.closest<HTMLElement>(ROW_SELECTOR)?.dataset['rowUrl'];

/** The title is the first link of a row. */
export const findTitle = (container: Element, url: string): HTMLElement | null | undefined =>
  findPlace(container, ROW_SELECTOR)
    .find(({ dataset }) => dataset['rowUrl'] === url)
    ?.querySelector('a');

export const findQuietLine = (container: Element, date: string): HTMLElement | null | undefined =>
  findPlace(container, QUIET_LINE_SELECTOR)
    .find(({ dataset }) => dataset['quietLine'] === date)
    ?.querySelector('button');
