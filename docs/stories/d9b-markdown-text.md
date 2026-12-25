# A report of an agent can be read as Markdown

Blocked by D8b (put the issue numbers here)

## What

`@docket/ui` gets a component that shows a whole Markdown text: paragraphs, lists, headings and code. Today it has only `MarkdownLine`, for one line. The page of a stopped story (D9c) uses it. It is on no page yet, only in Storybook.

## Scope

In: the component `MarkdownText`, its stories, the living spec `design-system`.

Out: every page, a change of the API, syntax colours, ticking a box, loading an image.

## Behaviour

1. Paragraphs, bullet and numbered lists, nested lists, quotes, code blocks, tables, dividing lines and headings are shown as such. Inside a line the rules of `MarkdownLine` hold: bold, italic, code and links.
2. HTML is shown as text. A link opens only an `http` or `https` address, and an image is a link.
3. The caller says which heading level the text may start with. The highest heading of the text gets this level, deeper ones follow it, and no level is skipped or goes beyond 6.
4. A box of a task list is shown as ticked or not, also for a screen reader, and cannot be used.
5. A long word or address wraps. A code block and a table scroll inside themselves, can be scrolled with the keyboard, and never make the page wider.
6. A text that is empty or has only spaces shows nothing.

## Acceptance criteria

- [ ] Behaviours 1 to 6 have tests.
- [ ] A test holds a `javascript:` link, a `<script>` tag and an `<img onerror>` in a paragraph, in a list and in a table.
- [ ] A test holds a text whose headings start at level 3 and skip one.
- [ ] A story shows the recorded report of #230, and one shows every element of behaviour 1.
- [ ] Visual QA of the stories in both themes at 1440 and 412 px. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- `packages/shared/ui/src/markdown-line` uses the lexer of `marked` and renders React elements. No new dependency is needed.
