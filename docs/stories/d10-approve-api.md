# The API approves exactly the commit that was shown

Blocked by D6 (put the issue numbers here)

## What

`POST /api/items/:owner/:repo/:number/approvals` sets `approved` for the commit the owner has read, or says why not. No button yet: this story is about writing safely.

## Scope

In: the route, the module `decision`, the first writes of the live gateway, the same writes on recorded data in memory, the table `decision` with its migration, the checks on writing requests, the living spec `decisions`.

Out: the button, comments, `needs human`, every other write.

This is the first story that writes to GitHub. It changes the gateway, the decision module and the database, all risky paths, so its PR waits for the owner's `approved`.

## Behaviour

1. The request carries the full `headSha`. The API reads the head from GitHub itself. When it is another commit, nothing is written and the answer is `HEAD_MOVED` with the new SHA.
2. It approves only an open pull request that has the reason "approval needed" at that moment. Otherwise the answer names the cause (not reviewed, closed, nothing to approve) and nothing is written.
3. An old `approved` is removed first and then the label is added, so that it always has a new event. After that the head is read again. When it moved, the label is removed and the answer is `HEAD_MOVED`.
4. The answer is a success only after GitHub has confirmed. When a step fails, it says what GitHub refused in a code, and whether the label is set now, not set, or not known.
5. After a success the next `GET /api/queue` no longer has the card, without waiting for the minute of the cache.
6. **The gateway can send only the writes of this story:** adding and removing `approved` on one pull request. Any other method or address is refused before it leaves the API.
7. **A foreign page or a plain call cannot write.** A writing request needs JSON, a header of its own that a page of another origin cannot send, and an `Origin` that is the one of Docket. Without one of them the answer is 403 and nothing is read or written.
8. With recorded data an approval changes only the memory of the running API. It never reaches the network.
9. Each attempt is one row in `decision`: kind, item, SHA, time, result. The token is in no row, answer or log line.

## Acceptance criteria

- [ ] Behaviours 1 to 9 have tests.
- [ ] Behaviours 1 to 6 are tested against the local GitHub, with a push between each two steps.
- [ ] The test helper that fails on anything but `GET` stays for reading, and a second one lists exactly the allowed writes.
- [ ] After an approval `getApprovalState` of `scripts/afk/labels.mjs` calls the label valid (contract test).
- [ ] `apps/api/AGENTS.md` names the additional rights of the token, checked in the GitHub documentation, and says that nobody tried them yet.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- The order of the steps and the dangers: `docs/architecture.md`, "Writing to GitHub" and "Token and safety".
- No agent starts the live mode or asks for a token.
