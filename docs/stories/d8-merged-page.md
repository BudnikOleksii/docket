# The API returns a merged pull request with its questions

Blocked by D6 (put the issue numbers here)

## What

`GET /api/items/:owner/:repo/:number` answers for a merged pull request too: why it has a row in the queue, every question that nobody answered, and the specs that changed. No screen: the page is D8b.

## Scope

In: the answer for a merged pull request, the generated client, the living spec `item`.

Out: every screen, a ticked question, "Seen", creating an issue, the diff, any new request to GitHub, merges that are older than what Docket keeps today.

It changes the GitHub gateway, a risky path, so its PR waits for the owner's `approved`: Docket does not keep the line counts of merged files yet.

## Behaviour

1. The answer says whether the pull request is open or merged. For an open one nothing else changes. A merged one has its repository with its state, number, title, address, the merged commit, the time of the merge, and the number of files and changed lines. Data that was stored before this story has no line counts: the answer never says 0 for them.
2. It has the reasons of the queue, all of them, in the same order and by the same rules. A quiet pull request has none and is an answer, not a 404.
3. It has every question that the reason "question not answered" counts, in the order of the body, each with the nearest heading above it in the pull request, or none. The texts are raw Markdown.
4. It has each spec that the reason "a user can notice it" names, with the address of its diff on GitHub.
5. It has the latest review of the merged commit and the items of that review, in the same form as for an open pull request, so also the text and the note of a deviated item and the address of the review.
6. A merged pull request that Docket does not keep, one that was closed without a merge, and an issue stay a 404.

## Acceptance criteria

- [ ] Behaviours 1 to 6 have tests.
- [ ] On the recorded files #196 has 10 questions, all under "What a user can notice", and the specs `categories` and `settings`; #219 or another quiet one has no reason.
- [ ] A test compares the reasons and the number of questions with the row of the queue, for every recorded merge.
- [ ] A test holds a deviated item, because no recorded merge has one, and questions under two headings.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- The rules exist in `apps/api/src/modules/queue`: `merge-reasons.ts`, `question-list.ts` (it knows the headings, but returns only the texts), `changed-capability-list.ts`, `story-review.ts`.
- Until D8b the page of a merged pull request may go on to say that Docket does not know it. It must not break: test data and types in `packages/` may change for this.
