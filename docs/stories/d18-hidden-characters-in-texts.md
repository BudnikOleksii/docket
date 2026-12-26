# The texts around the diff hide nothing either

Blocked by D9c and D17 (put the issue numbers here)

## What

Since D17 a diff shows each hidden character as a mark with its code. The other texts of GitHub do not: titles, the texts of the review, questions, and the comments of an agent. The owner decides by these texts too, so they get the same marks. It comes before the button that approves (D11).

## Scope

In: every text from GitHub on the queue and on the three pages of an item, `MarkdownLine`, `MarkdownText`, the shared mark in `@docket/ui`, the living specs `item`, `queue` and `design-system`.

Out: a change of the API, a change of what a diff shows, a count or a warning for these texts, letters that only look alike, texts that Docket writes itself.

## Behaviour

1. In a text that comes from GitHub each hidden character is shown as the mark of a diff, with its code. Hidden are the same characters as there. This holds for titles, paths and names in a reason, questions, the texts of the review with their proofs, deviations, and the reports and questions of an agent.
2. In a Markdown text the marks also stand in bold, italic, code, code blocks, tables, headings and the words of a link. A refused address that is shown as text has them too. The address that a link opens does not change. When reading a text as Markdown would lose a hidden character that behaviour 1 marks, the whole text is shown as it is written, without Markdown, with its line breaks and with the marks; the parser is not corrected.
3. A line break and a tab are not hidden, also when the line break is stored as U+000D and U+000A.
4. Outside a diff, a character that is a part of a whole emoji is not marked: U+FE0F in "⚠️", U+200D in "👩‍💻". The same character anywhere else is.
5. A character that controls the direction changes nothing on the page: the text around it stays in the order in which it is stored.
6. Where the page can only have plain text, as in a label for a screen reader, the code stands in the place of the character.
7. A text without a hidden character looks as it does today.

## Acceptance criteria

- [ ] Behaviours 1 to 7 have tests.
- [ ] A test holds U+202E in the title of a waiting card, of a merged row and of each of the three pages, and U+200B in a requirement, a question and a report.
- [ ] A test holds a report with U+000D and U+000A, with "⚠️" and "👩‍💻", and with a U+200D that is in no emoji.
- [ ] The rule for what is hidden stands in one place; a diff and the other texts use it.
- [ ] No visual baseline changes.
- [ ] Stories in Storybook show a Markdown text and a line with marks, in both themes. No axe violation.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px of the queue and one page with marks; no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- The last sentence of behaviour 2 is a comment of the owner on #68, after two rounds of the spec had tried to correct the parser of `marked`.
- Found by the implementer of #40. The mark and the rule are in `packages/shared/ui/src/diff-file/`: `MarkedText.tsx` and `hidden-characters.ts`.
- Places that show a text of GitHub use `GITHUB_LANGUAGE`, `MarkdownLine` or `MarkdownText` today.
