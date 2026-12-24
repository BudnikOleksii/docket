# The queue shows what waits for the owner

Blocked by D3 and D4 (put the issue numbers here)

## What

The upper part of the queue: "2 wait for you". It lists the open pull requests and issues where agents cannot go on without the owner, the oldest first, each with its reason. It only reads.

## Scope

In: the rules for waiting items, their part of `GET /api/queue`, the cards on the queue screen, recorded files for them, the living spec `queue`.

Out: approving, answering, the page of an item. The link of a card goes to GitHub for now.

## Behaviour

1. **Approval needed:** an open pull request, not a draft, by a login in `humans` and not from a fork, whose diff touches `riskyPaths`, whose latest review passed the head commit, and which has no valid `approved`. The reason carries the number of changed lines on risky paths and their kind: agent rules and scripts, database migration, or the directory when the kind is not known.
2. `approved` is valid when its last label event is by a login in `humans` and newer than the push of the head commit. When the time of the push is unknown it is not valid.
3. **Deviation to accept:** the latest review of the head commit says `wait=human`. The reason carries the item ids.
4. **Agent stopped:** the label `needs human` is on an open issue, or on an open pull request that has none of the reasons above. The reason carries the ids of the story items with an open deviation, if there are any, and the first sentence of the agent's last report.
5. **Question to answer:** the label `needs input` on an open issue or pull request, and no unmarked comment by a login in `humans` after the last question.
6. An issue and its pull request are one card, with the reason that comes first in the order 1, 3, 4, 5.
7. The waiting time counts from the moment the reason began: the review for 1 and 3, the label for 4 and 5. The oldest card is first.
8. The names of labels and the risky paths come from `afk.config.json` of the repository, so a renamed label still works.
9. With nothing waiting the screen says "Nothing waits for you", when it checked and in which repositories. If one of them could not be read, it does not say that nothing waits.

## Acceptance criteria

- [ ] Behaviours 1 to 9 have tests.
- [ ] A contract test gives the same diff and the same `riskyPaths` to `listRiskyFileList` of `scripts/afk/gates.mjs` and to the rule of behaviour 1 and gets the same files.
- [ ] On the recorded files the answer is #229 "approval needed" and #230 "agent stopped", in this order.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockups; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta for `queue` is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- `afk` decides what may be merged. This list only shows what waits; when both disagree, the gates are right and the rule here has a defect.
