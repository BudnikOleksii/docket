# The page of a pull request shows the lines that need approval

## What

A card "Approval needed" opens a page in Docket instead of GitHub. The page starts with the lines on risky paths, not with the whole diff. It only reads.

## Scope

In: `GET /api/items/:owner/:repo/:number` for an open pull request, the page `/:owner/:repo/:number`, the component `DiffFile`, the link from the card, the new living spec `item`.

Out: approving and commenting, the items of the story and their proofs, merged pull requests, issues, a full diff viewer. Cards with another reason and merged rows still link to GitHub.

It changes the GitHub gateway, a risky path, so its PR waits for the owner's `approved`.

## Behaviour

1. The page names the repository, the number, the title, the reason with its numbers as the card does, the short head commit, the state of its latest review with its age, and the number of files and changed lines. The browser title names the number.
2. **The lines on risky paths come first**, in three groups: rules (Markdown files), code, tests. Tests are folded and say how many files and lines they hold. The other files are one line with their number and a link to the diff on GitHub.
3. The files and lines of behaviour 2 are the ones that the reason counts: the page and the card never give two different numbers for the same commit.
4. A file shows its path, its added and deleted line counts, and its hunks with line numbers and a sign column. Long lines wrap. A renamed file shows both paths. A line of the diff is plain text, also when it holds HTML.
5. A file for which GitHub sends no diff shows its counts, one sentence and a link to the file on GitHub.
6. The answer carries the full head SHA, and every line on the page belongs to that commit. After a push the next answer holds the new commit and its lines together, never a mix.
7. When the repository cannot be read now, the page shows the last known data with its time and what is wrong. An item Docket does not know gets a page that says so, with a link back.
8. From 1024 px the page has the width of the mockup, below it one column. Back returns to the queue at the same place.

## Acceptance criteria

- [ ] Behaviours 1 to 8 have tests.
- [ ] On the recorded files #229 shows 325 lines in 12 files: rules 22 lines in 3 files, code 82 in 4, tests 221 in 5.
- [ ] A test holds a file without `patch`, a renamed file and a file with an HTML tag in a changed line.
- [ ] The e2e suite opens #229 from the queue and goes back; it has a visual baseline of the page.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- Mockup: `docs/design/mockups/approve.html`. It says 104 lines, because it leaves the tests out; 325 is right. The section with claims and the decision panel belong to later stories.
- The recorded files keep `patch` only for #229 and #231.
- The gateway does not read `patch` yet, so an answer stored before this story does not have it.
