# The API returns what a stopped story asks

Blocked by D7b and D8b (put the issue numbers here)

## What

`GET /api/items/:owner/:repo/:number` answers for an open issue too: why it waits, which requirement is not met, and the last report of the agent. An open pull request gets the same report. No screen: the page is D9c.

## Scope

In: the answer for an open issue, the report in the answer for an open pull request, the generated client, the living spec `item`.

Out: every screen, answering, the text of the whole issue, closed issues, any new request to GitHub.

It changes the GitHub gateway, a risky path, so its PR waits for the owner's `approved`: Docket does not keep the text of an issue yet.

## Behaviour

1. The answer tells an open issue from an open and a merged pull request. For a merged one nothing changes, for an open one only behaviour 6. An open issue has its repository with its state, number, title, address, the reason of the queue or none, since when it waits, and the number and title of its open pull request, if there is one.
2. It has each open deviation: the id, the text of the requirement and the reason the agent gave. The ids are the ones of the card, in the same order.
3. The text of a requirement is the one the deviation was written for. When it is not known, because the owner changed the wording since or the data was stored before this story, the answer says that instead of another text.
4. With the reason "Agent stopped" it has the last report of the agent in full, the one whose first sentence the card shows. With "Question to answer" it has the last comment of an agent before the label. Each comes with its time and its address on GitHub, as raw Markdown without the marker line. When there is none, the answer says so.
5. Comments that are not by a login in `humans` never count.
6. The answer for an open pull request has the same report or comment. For "Agent stopped" it may come from the issue of the story, as on the card. For "Question to answer" it is the last comment of an agent on the pull request before the label, and when there is none, the last one on the issue of the story before the label.
7. An issue that is closed or that Docket does not keep stays a 404.

## Acceptance criteria

- [ ] Behaviours 1 to 7 have tests.
- [ ] On the recorded files #230 has `A2` with its text and reason, the whole report of 12:41, and #231 as its pull request.
- [ ] A contract test compares the ids and texts of the requirements with `scripts/afk/requirements.mjs`, also for a list with nested lines and a code block.
- [ ] A test holds an issue and a pull request with `needs input`, because no recorded item has it, and for the pull request both sources of behaviour 6. The same two sources are tested for a stopped pull request.
- [ ] A test holds a requirement that was reworded after the deviation.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- `scripts/afk/requirements.mjs` numbers the items of a story, and the marker of a deviation holds a hash of its item (`of=`). The rule has to be written again, as for the risky files.
- The rules of the card are in `apps/api/src/modules/queue/agent-comments.ts` and `waiting-reasons.ts`.
- Until D9c the page may go on to say that Docket does not know an issue. It must not break: test data and types in `packages/` may change for this.
