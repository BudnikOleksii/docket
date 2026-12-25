# The diff hides nothing from the owner

Blocked by D6 (put the issue numbers here)

## What

The page of a pull request exists so that the owner can approve risky lines. Two things can make these lines read differently from what they do: characters that cannot be seen or that turn the direction of the text, and a diff that GitHub cut. This story shows both. It comes before the button that approves (D11).

## Scope

In: `DiffFile` and its parser, the texts for it in both languages, the living specs `item` and `design-system`.

Out: a change of the API, titles and other texts outside the diff, letters that only look alike, the limit of 3,000 files of GitHub.

## Behaviour

1. In a line of a diff, in the title of a hunk and in a path, each hidden character is shown as a visible mark with its code, for example `U+202E`. Hidden are: the characters that control the direction of text, those without a width, the soft hyphen, and control characters other than a tab.
2. A character that controls the direction changes nothing on the page: the text around it stays in the order in which it is stored.
3. A file with such a character says so in words, with their number, in its head, so that it can be seen while the file is folded. A folded group that holds such a file says it too.
4. The mark is not only a colour, and a screen reader reads its code.
5. **A part of a diff is never shown as all of it.** When the lines of a hunk do not match the numbers in its head, or all added and deleted lines do not match the counts of the file, the page shows no lines of this file. It shows the counts, one sentence that the diff is not complete, and the link to GitHub.
6. A file without any of this looks as it does today.

## Acceptance criteria

- [ ] Behaviours 1 to 6 have tests.
- [ ] A test holds a line with U+202E, one with U+2066 and U+2069, one with U+200B, and a path with U+200B.
- [ ] A test holds a diff that is cut at a line break inside a hunk, and one that is cut between two hunks.
- [ ] Every recorded diff of #229 and #231 is still shown in full.
- [ ] Stories in Storybook show a file with marks and one with a cut diff.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px; no axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- Found by the implementer and the code review of #37. The parser is `packages/shared/ui/src/diff-file/parse-diff.ts`; it does not read the counts of the head of a hunk completely today.
- An emoji made of several others holds U+200D. It gets marks too; that is accepted.
