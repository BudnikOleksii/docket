# The page of a merged pull request shows its questions

Blocked by D8 (put the issue numbers here)

## What

A merged row opens a page in Docket. It starts with the questions that nobody answered, then the specs that changed. It only reads. The API returns all of it since D8.

## Scope

In: the variant of the page for a merged pull request, the link from the merged rows and the quiet lines, Markdown inside one line, the living specs `item` and `queue`.

Out: a change of the API, ticking a question, "Seen", creating an issue, the diff, Markdown blocks.

## Behaviour

1. The title is the first reason of the row, as in the queue; the other reasons stand below it. The page says when it was merged, whether the merged commit passed the review, and the number of files and lines, or only of files when the API does not know the lines.
2. With the reason "question not answered" the page lists every question in the order of the API, grouped by its heading in the pull request.
3. With "a user can notice it" the page lists each changed spec with a link to its diff on GitHub.
4. With "differs from the story" it lists the deviated items with text and note. With "merged past the review" and "the review cannot be read" it says which one and links to the review, if there is one.
5. A quiet pull request has a page too. It says that there was no reason for a row.
6. Bold, italic and code inside a question are shown as such, on the page and in the queue. HTML is shown as text. A link opens only an `http` or `https` address, and an image is a link.

## Acceptance criteria

- [ ] Behaviours 1 to 6 have tests.
- [ ] On the recorded files #196 shows 10 questions and the specs of `categories` and `settings`; #219 or another quiet one shows the sentence of behaviour 5.
- [ ] A test holds a deviated item, because no recorded merge has one.
- [ ] A test holds a `javascript:` link and a `<script>` tag in a question.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- Mockup: `docs/design/mockups/merged.html`, without the ticks, the buttons and the panel.
- The queue shows `**View by category:**` with its asterisks today (#195).
