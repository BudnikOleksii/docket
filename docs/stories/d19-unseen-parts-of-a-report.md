# A report shows the parts that Markdown leaves out

Blocked by D18 (put the issue numbers here)

## What

Three parts of a Markdown text are in the text and not on the page: the title of a link, the words behind the opening of a code block, and the cells that a row of a table has more than its head. The owner decides by the reports of an agent and has to see that something stands there.

## Scope

In: `MarkdownLine` and `MarkdownText` in `@docket/ui`, the living spec `design-system`.

Out: a change of the API, a change of the parser `marked`, the address behind the words of a link, hidden characters (#68).

## Behaviour

1. The title of a link or an image stands in parentheses behind its words, as plain text. This also holds in a line without links and for an image inside a link.
2. All words behind the opening of a code block, for example `ts title="a"`, stand as one line of text above the block.
3. When a row of a table has more cells than the head, the whole table is shown as it is written, without columns. There is no attempt to show the extra cells in a table.
4. A text without any of these parts looks as it does today.

## Acceptance criteria

- [ ] Behaviours 1 to 4 have tests.
- [ ] A test holds a row with an escaped `|` and one with a `|` in code, each with as many cells as the head and with one more.
- [ ] No visual baseline changes, or the PR body names each one and why.
- [ ] Stories in Storybook show the three parts, in both themes. No axe violation.
- [ ] Visual QA in both themes at 1440 and 412 px of a report with the three parts; no sideways scroll of the page.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- Tried with `marked` 18.4.4: a link and an image have `title`, a code block has all the words in `lang`, and the extra cells are in no token but in `raw` of the table. A `|` in code ends a cell too, unless it is escaped.
- The definition of a link (`[a]: https://a.example "title"`) is already shown as it is written.
