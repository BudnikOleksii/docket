# Design

## Where the title is set

The home page (`apps/web/src/routes/index.tsx`) renders `<title>{translate('documentTitle')}</title>`. React 19 puts a `<title>` rendered anywhere in the tree into `<head>`. The page therefore owns its title, and a later page brings its own without a central list.

## The static title stays

`<title>Docket</title>` in `apps/web/index.html` stays: it is the text while the script loads and on an address without a page. The head then has two `<title>` elements while the home page is shown. React 19.3.1 inserts its own before an existing `head > title` (`mountHoistable` in `react-dom`), and the browser takes the first one as the title of the document. The React documentation does not promise this order, so the e2e tests, which read the title of the document, are the guard after an update of React.

## Rejected

- `document.title = …` in `main.tsx`, next to `documentElement.lang`: one title for every page, to be undone by the second route.
- Removing the static title: an unknown address would show the bare URL in the tab.
