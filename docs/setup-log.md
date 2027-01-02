# Setup log

One row for each intervention: anything a person or an orchestrator session did because the setup could not go on alone or did something wrong. The form and the categories are in [bootstrap-plan.md](bootstrap-plan.md#what-to-record).

**Dates:** first commit of the skeleton 2026-12-24; first story merged: 2026-12-24 (#10, the trial story, in #11); first screen the owner has seen: 2026-12-25 (#5, the queue on recorded data).

## Interventions

| Date | Story | What happened | Who acted | Category | Minutes | What changed in the setup |
|---|---|---|---|---|---|---|
| 2026-12-24 | D2 (#4) | The pull request #15 was merged with `approved`, but after the verdict `changes`. One must-fix finding (`A3`) stayed in `main`. | owner | product decision | not measured | Nothing yet |
| 2026-12-25 | D2 (#4) | The must-fix `A3` was fixed outside afk, in #16: the contract test now takes the marker from the scripts of afk. | orchestrator session | product decision, it follows from the row above | about 10 | Nothing |
| 2026-12-25 | D4 (#6) | The spec review stopped with `needs human`: the story allows only `127.0.0.1`, and a process in a container has to listen on `0.0.0.0` inside it. The owner accepted it, because the port is published on `127.0.0.1` only. | owner; an orchestrator session posted the answer | product decision | 94, all waiting | Nothing |
| 2026-12-26 | D18 (#68) | The spec review asked for changes in its last round: the spec corrected the parser of `marked`, and a correction dropped visible text. The owner replaced it by a rule: a text that would lose a hidden character is shown as written. | owner; an orchestrator session proposed the text and restarted the runner | product decision | 2, all waiting | Nothing |
| 2026-12-26 | D18 (#68) | The story stopped for a deviation from `B4`: a mark on a part of an emoji that Markdown itself splits. The owner accepted it, and rare cases of the same kind. | the same | product decision | 22, all waiting | Nothing |
| 2026-12-26 | D18 (#68) | The spec review reached its limit again: the check whether something is lost had one more gap. The session set `.afk/STOP`. The owner dropped the check: a text with a hidden character is always shown as written. | the same | product decision; the rule of the first row was too complicated | 2, all waiting | Nothing |
| 2026-12-27 | D12 (#32) | The story stopped for a deviation from `B7`: the card comes back when the issue got `needs human` after the page was loaded, because the agent is still stopped. The owner accepted it. | owner; an orchestrator session proposed the text | product decision | 5, all waiting: the answer took 1 | Nothing |
| 2026-12-27 | D12 (#32) | CI on `main` was red after the merge: `own-api.ts` stopped the API of an e2e test while its page still waited for an answer. Fixed outside afk in #80, and the failed job was run again before that. | orchestrator session, with the consent of the owner | environment | about 20 | The fixture waits for the open requests first |
| 2026-12-28 | D13b (#84) | The spec review reached its limit: the second click of a double click on "Seen" can hit "Bring back" and take the mark away. The owner answered that the second click does nothing. | owner; an orchestrator session proposed the text and restarted the runner | product decision | 4, all waiting | Nothing |
| 2026-12-28 | D13b (#84) | The spec review reached its limit again: the second click can also open or close the quiet line. The session set `.afk/STOP`. The owner narrowed the rule: the second click must not mark a row or bring one back, and anything else may react. | the same | product decision; the text of the row above was too wide | 4, all waiting | Nothing |
| 2026-12-29 | D16 (#36) | The session stopped the runner after `implement`: the story could only be built with a lint rule that is edited in Docket alone. The owner decided that the browser storage is used through a general wrapper and that the architecture rules are the same files as in supertool. The rule was changed there first and carried over in #105, and the text of #36 was changed. | owner; an orchestrator session stopped the runner, wrote the texts and carried the files | product decision | 74 between two ticks, most of it waiting for supertool | [D-07](decisions.md) and the rule `adapter-boundaries/web-storage` |
| 2026-12-30 | D16b (#104) | The story stopped after `spec` for a deviation from `B2`: the page cannot show a sentence for a missing token, because the live mode does not start without one. The owner accepted it, and also decided that `permissions` of a repository is not used, because nobody knows whose rights it shows. | owner; an orchestrator session proposed the text and restarted the runner | product decision | 18, all waiting | [D-08](decisions.md) |

None in the trial story #10, in D1 (#3), in D3 (#5), in D5 (#7), in D6 (#26), in D7 (#27), in D7b (#39), in D8 (#28), in D8b (#46), in D9 (#29), in D9b (#52), in D9c (#53), in D17 (#40), in D10 (#30), in D11 (#31), in D20 (#81), in D13 (#33), in D19 (#72), in D14 (#34), in D14b (#89), in D15 (#35), in D15b (#90), in D15c (#91) and in D21 (#112).

## Trial story

#10, merged by the runner in #11 on 2026-12-24. It does not count in the numbers of D1 to D5.

| What | Value |
|---|---|
| Cost | 6.38 USD: team lead 5.47, code reviewer 0.91 |
| Time | 39 minutes from the start of the runners to the merge; 23 minutes of model ticks, 21 of them by the team lead |
| Ticks | 18, 7 of them with a model; none broken, none stopped for a person |
| Review rounds | one each: spec review, local review, code review. No must-fix finding, no fix round |
| Interventions | 0. Counted separately: an orchestrator session started and stopped the loop with the owner's permission |

What it showed. The first finding is fixed, and since #21 the one on `playwright-cli`:

| Category | Finding |
|---|---|
| permission | `docs/ai/project-profile.md` tells a role to stop the servers it started, and `guard-bash.mjs` refuses `kill` in an unattended run. Refused twice, in `implement` and in `review`; no result was lost. Fixed: `pnpm servers:stop` stops only the servers of its own worktree, and the guard stays as it is. A finding for supertool. |
| environment | `docs/ai/knowledge/visual-qa.md` names `playwright-cli`, which is not installed on the machine. Both roles found another way to take the screenshots. |
| environment | The local reviewer reported Node 24.19.0, not the 26.15.1 of `.nvmrc`. The version was not checked before the runners started, so the cause may be the shell that started them. |
| role | The implementer did not see the new e2e tests fail before the change. |
| script | The code reviewer was in its backoff when the pull request came: it started 13 minutes after the pull request was opened, 11 minutes after CI was green. |
| script | The runner cannot stop after one story. The merge tick makes the next stories `ready`, and the next tick starts at once, so a watch script created `.afk/STOP` one second after the merge. |

## Stories D1 and D2

D1 is #3, merged by the runner in #14. D2 is #4, merged by the owner in #15. Both on 2026-12-24.

| What | D1 (#3) | D2 (#4) |
|---|---|---|
| Cost of the team lead, USD | 12.08 | 8.67 |
| Cost of the code reviewer, USD | 2.91 | 1.36 |
| Cost together, USD | 14.99 | 10.04 |
| Minutes from the claim to the merge | 77 | 35 |
| Minutes of model ticks, team lead | 41.5 | 20.2 |
| Rounds: spec review / local review / code review / fix | 1 / 1 / 2 / 1 | 1 / 1 / 1 / 0 |
| Interventions | 0 | 2 |

The team lead by phase, USD:

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D1 (#3) | 0.26 | 1.76 | 1.78 | 4.36 | 2.25 | 0.32 | 1.34 |
| D2 (#4) | 0.27 | 2.16 | 1.61 | 2.76 | 1.57 | 0.30 | – |

What they showed. Nothing of it is fixed yet:

| Category | Finding |
|---|---|
| script | The tick that finishes #4 after the owner's merge crashed with `#6 does not carry "blocked"`. It had made #5 and #6 `ready`, but left the claim, the label `in progress` and the worktree. A second tick on 2026-12-25 finished the story, without a model. Probable cause, not proven: the tick runs unblock twice, and the second run got an old list from GitHub. A finding for supertool. |
| script | The code reviewer was in its backoff again: it started 26 minutes after #14 was opened and 11 minutes after #15. |
| permission | `guard-bash.mjs` refused one command in `fix` of D1 and one in `implement` of D2: a temporary edit of a file, taken back with `git checkout -- <path>`. In D1 it is therefore not proven that the checks of `:disabled` and `:focus-visible` fail without the styles. |
| environment | A lost connection to GitHub broke two ticks, one of each runner. Both runners went on by themselves. Another one stopped the subagent of D1 in `implement`; it went on in the same attempt. |
| environment | The default shell gives Node 24.19.0. After `nvm use 26.15.1` in the command that starts the runner, its child shells had 26.15.1. |
| environment | The comments of #3 and #4 do not mention `pnpm servers:stop`, so it is not known whether a role used it. |

Candidates for a story:

- A Button that is a link of the router. An internal link reloads the page now; D3 may meet it.
- The heading "Definition of Done" in the template of pull requests: its unticked boxes count as questions.
- One sentence in `docs/specs/queue/spec.md`: for a pull request of a bot, the rule "always quiet" is stronger than "The review cannot be read".

## Story D3

#5, the first screen, merged by the runner in #18 on 2026-12-25.

| What | D3 (#5) |
|---|---|
| Cost of the team lead, USD | 17.00 |
| Cost of the code reviewer, USD | 3.83 |
| Cost together, USD | 20.83 |
| Minutes from the claim to the merge | 118 |
| Minutes of model ticks, team lead | 51.0 |
| Rounds: spec review / local review / code review / fix | 1 / 2 / 2 / 1 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D3 (#5) | 0.27 | 2.74 | 1.80 | 5.88 | 4.34 | 0.38 | 1.60 |

Counted separately: the owner's `approved` on a risky path; behaviour 8, which the session added to #5 before the start, after the owner's answer; one restart of the runner by the session, to merge right after `approved`.

What it showed. Nothing of it is fixed yet:

| Category | Finding |
|---|---|
| script | The code reviewer was in its backoff for the fourth story in a row, the trial story included: it started 24 minutes after #18 was opened and 15 minutes after the fix was pushed. A finding for supertool. |
| role | The local review found a real defect that no test covered: an API that takes the request and never answers. The code review then found two behaviours without a test and a forbidden comment. |
| environment | `playwright-cli` is still not installed. The roles took the screenshots with the Playwright of the repository in its pinned container. |
| permission | No command was refused. `pnpm servers:stop` was used three times and stopped both servers each time. |
| stack | With `pnpm dev` the page is served before the API listens. A tab that is open then shows "The API does not answer" until "Try again" or the next refresh, a minute later. |

## Story D4

#6, real repositories from GitHub, merged by the runner in #20 on 2026-12-25.

| What | D4 (#6) |
|---|---|
| Cost of the team lead, USD | 15.33 |
| Cost of the code reviewer, USD | 2.11 |
| Cost together, USD | 17.44 |
| Minutes from the claim to the merge | 191, 94 of them waiting for the owner |
| Minutes of model ticks, team lead | 42.3 |
| Rounds: spec review / local review / code review / fix | 2 / 1 / 1 / 0 |
| Interventions | 1 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D4 (#6) | 0.53 | 3.34 | 2.91 | 5.95 | 2.26 | 0.34 | 0 |

What it showed. Nothing of it is fixed yet:

| Category | Finding |
|---|---|
| script | The code reviewer was in its backoff for the fifth story in a row, the trial story included: it started 29 minutes after #20 was opened. A finding for supertool. |
| permission | The guard refused `docker run`, `docker stop` and `docker rm` in `implement`. The role then did the same check through `docker compose`, which the settings allow: another route after a refusal. |
| stack | A token that GitHub refuses shows only as "Not read yet" or as old data. |

Candidates for a story: show the cause of a failed read on the screen; the variables of the live mode in `apps/api/.env.example` (only the owner can write it, and afk redacts by the names in it); a narrower `Bash(docker compose *)`; the Docker image built in CI; a quick retry after a failed first load.

## Story D5

#7, what waits for the owner, merged by the runner in #22 on 2026-12-25. The first story after the afk update (#21), so also the trial of the isolated ticks.

| What | D5 (#7) |
|---|---|
| Cost of the team lead, USD | 13.66 |
| Cost of the code reviewer, USD | 4.44 |
| Cost together, USD | 18.10 |
| Minutes from the claim to the merge | 48 |
| Minutes of model ticks, team lead | 36.4 |
| Rounds: spec review / local review / code review / fix | 1 / 1 / 2 / 1 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D5 (#7) | 0.18 | 2.41 | 1.63 | 5.90 | 2.43 | 0.24 | 0.88 |

Counted separately: the owner's `approved` on a risky path, two minutes after the verdict `pass`.

What it showed:

| Category | Finding |
|---|---|
| environment | The isolated ticks worked: nine ticks with a model, none broken, none stopped for something that is missing. The only stops were the two waits of the gate on the risky paths. |
| permission | No refused command was found in the sessions of the roles. |
| environment | `pnpm playwright-cli` was used in `implement` and in `review`, `pnpm servers:stop` once in each. The finding of the trial story is closed. |
| role | The code review found that no test reads a draft or a fork from an answer of GitHub. The local review had passed the same code. |
| script | The code reviewer started one minute after #22 was opened and about one minute after the fix. That was the luck of its pause (5 to 20 minutes here), not a repair: the finding of the stories before stays. |
| script | The review of the afk update itself (#21, about 100 files) cost 4.64 USD, close to the tick budget of 5 USD. A larger pull request may not fit. |
| stack | Reading open items from the real GitHub is not checked; the tests use the local one. |

Candidates for a story: a risky pull request without a review can show as "Agent stopped"; no card when `approved` is needed for a changed CI script or a `PRD` pull request; "Could not be read" next to "Checked … in" with the same repository; a loading skeleton in the shape of cards; the three rules of `api-boundaries` that the update left out.

The median cost of the team lead over D1 to D5 is 13.66 USD. The [bootstrap plan](bootstrap-plan.md) expected at most 12. Its first conclusion is in [setup-conclusion.md](setup-conclusion.md).

## Story D6

#26, the page of a pull request, merged by the runner in #37 on 2026-12-25. The first story of phase 5, which was meant to be smaller.

| What | D6 (#26) |
|---|---|
| Cost of the team lead, USD | 16.84 |
| Cost of the code reviewer, USD | 2.40 |
| Cost together, USD | 19.24 |
| Minutes from the claim to the merge | 98, 35 of them between the question to the owner and the next tick |
| Minutes of model ticks, team lead | 44.6 |
| Rounds: spec review / local review / code review / fix | 2 / 1 / 1 / 0 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D6 (#26) | 0.32 | 3.66 | 3.34 | 6.68 | 2.59 | 0.25 | 0 |

Counted separately: the owner's answer on behaviour 5 (a deleted file without a diff links to the diff of the pull request); the owner's `approved` on a risky path, about three minutes after the verdict `pass`; one restart of the code reviewer by the session, at the owner's request, about five minutes before its pause would have ended.

**It was not cheaper, and it was not smaller.** New lines without documents, JSON, images and generated files, counted in the same way for each pull request:

| | D1 | D2 | D3 | D4 | D5 | D6 |
|---|---|---|---|---|---|---|
| Files, all kinds | 44 | 50 | 128 | 74 | 104 | 167 |
| New lines, code and tests | 1,122 | 2,012 | 2,321 | 3,144 | 3,954 | 4,207 |
| Cost of the team lead, USD | 12.08 | 8.67 | 17.00 | 15.33 | 13.66 | 16.84 |

So D6 does not answer whether a small story costs less. It held an endpoint, a change of the gateway, a new shared component and a new page. The cost does not simply follow the lines either: D3 has about half the lines of D6 and cost more.

What it showed. Nothing of it is fixed yet:

| Category | Finding |
|---|---|
| unclear story | Behaviour 5 asked for a link that cannot work for a deleted file. The first spec review noticed it before any code. The question, the second round of the spec and the second review cost 2.70 USD with the new claim, but the same round also fixed a must-fix finding. |
| script | The team lead was in its backoff when the owner answered: it went on 14 minutes later. The backoff of the code reviewer is known; this is the same one in the other runner. |
| script | The code reviewer was in its backoff again. After the restart it started 8 minutes after #37 was opened, 2 minutes after CI was green. Fixed in supertool #291, not pulled yet. |
| environment | The watch of the session had a mistake in its filter and stayed silent for 30 minutes. The owner heard of the question 17 minutes late. A part of the 35 minutes above is therefore not the setup. |
| environment | The roles call their compose project `afk-<agent-id>`, so the team leads of Docket and supertool share the name `afk-team-lead-1` on one machine. `down --volumes` of one can remove the containers of the other. No damage was seen. A finding for supertool: the name needs the project in it. |
| environment | The CI job `storybook` took 5 minutes, not half a minute: the download of system packages for Chromium was slow. The tests took 7 seconds. |
| role | Much of the code was written before its tests ran. The implementer then put 16 deliberate defects into a scratch worktree, and each made the intended test fail. |
| role | The local review looked at 104 captures as contact sheets and compared the mockup by its source, not by a rendering. |
| permission | No refused command was found in the sessions of the roles. `pnpm playwright-cli` and `pnpm servers:stop` were used in `implement` and in `review`. |

Candidates for a story: hidden and bidirectional characters in a diff, and a `patch` that GitHub cut, before the owner can approve on this page (D11); the limit of 3,000 files, after which risky files are in neither the card nor the page; line numbers of five digits on a phone.

The median cost of the team lead over D1 to D6 is 14.50 USD, with the review 17.77; the median of its ticks is 41.9 minutes. After D5 it was 13.66, 17.44 and 41.5.

## Story D7

#27, the requirements that a review checked, in the answer of the API. Merged by the runner in #42 on 2026-12-25. The first story that was really small: before the start it was split, and its page became D7b (#39).

| What | D7 (#27) |
|---|---|
| Cost of the team lead, USD | 5.89 |
| Cost of the code reviewer, USD | 2.10 |
| Cost together, USD | 7.99 |
| Minutes from the claim to the merge | 29 |
| Minutes of model ticks, team lead | 16.9 |
| Rounds: spec review / local review / code review / fix | 1 / 1 / 2 / 1 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D7 (#27) | 0.17 | 1.31 | 0.89 | 1.68 | 0.96 | 0.21 | 0.66 |

Counted separately: the split of the story by the session before the start, with the owner's agreement. No risky path, so nobody had to approve.

**It was the cheapest story so far**, with 35 files and 872 new lines of code and tests, counted as for D6. Against D6 the text before the code (claim, spec and its review) fell from 7.32 to 2.37 USD, and `implement` from 6.68 to 1.68. That speaks against the guess in the [conclusion](setup-conclusion.md#what-the-cost-says) that a smaller story does not make the text much cheaper. Two limits of this result:

- It is one story, and one without a screen. D2, the other one without a screen, was the second cheapest.
- D7 is a half. Whether the split saved anything shows only the sum of D7 and D7b. The comparison is the stories with a screen: 13.66 to 17.00 USD for D3, D5 and D6.

What it showed:

| Category | Finding |
|---|---|
| script | A script on this machine started the code reviewer when the pull request was open, so that it was not in its backoff. Its first review of #42 began about two minutes after the pull request was opened, although it reviewed #41 before. The cause is still only fixed in supertool #291. |
| role | The code review found a guard that no test covered. The local review had passed the same code. |
| stack | `pnpm generate:client` fails in a worktree without an environment file. The role used the two commands behind it. |
| permission | No refused command was found in the sessions of the roles. |

Candidates for a story: `amendedBy` in the answer, so that the page can show that a comment of the owner changed an item; `pnpm generate:client` without an environment file, or its two commands in `docs/ai/project-profile.md`.

The median cost of the team lead over D1 to D7 is 13.66 USD, with the review 17.44; the median of its ticks is 41.5 minutes.

## Story D7b

#39, the same requirements on the page of a pull request. Merged by the runner in #44 on 2026-12-25. The second half of the split story.

| What | D7b (#39) |
|---|---|
| Cost of the team lead, USD | 7.67 |
| Cost of the code reviewer, USD | 2.46 |
| Cost together, USD | 10.14 |
| Minutes from the claim to the merge | 29 |
| Minutes of model ticks, team lead | 21.0 |
| Rounds: spec review / local review / code review / fix | 1 / 1 / 2 / 1 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D7b (#39) | 0.16 | 1.50 | 1.13 | 2.60 | 1.44 | 0.22 | 0.63 |

Counted separately: the session took `ready` from #28 and #30 for the time of this story, so that the runner took #39, and gave it back after the merge. No risky path.

**Is a split cheaper?** Each half is far below the limit of 12 USD, and this is the cheapest story with a screen. The sum is not cheaper:

| | D7 | D7b | Together | D6 | Median D1 to D5 |
|---|---|---|---|---|---|
| Cost of the team lead, USD | 5.89 | 7.67 | 13.56 | 16.84 | 13.66 |
| Cost with the review, USD | 7.99 | 10.14 | 18.12 | 19.24 | 17.44 |
| New lines, code and tests | 872 | 1,123 | 1,995 | 4,207 | 2,321 |

Together the halves cost as much as one story of D1 to D5, for about as many lines. So nothing here proves that a split saves money, and nobody built the undivided story to compare with. What it did bring: both halves went from the claim to the merge in half an hour, without a question, a second round of the spec or an approval. What it costs is a second claim, spec, spec review and pull request, 3.00 USD in D7b.

What it showed:

| Category | Finding |
|---|---|
| role | The one must-fix finding was the name of an array in a test, `proofs` and not `proofList`. The fix and the second review cost 1.72 USD. A lint rule for this name would find it before the pull request. |
| role | The review measured all 48 captures, but did not look at each of them. The PR body says which. |
| script | The code reviewer began while the pull request was new, started by the script of this machine as in D7. |
| permission | No refused command was found in the sessions of the roles. |

Candidates for a story: the report of a stopped pull request on its page, because the card "Agent stopped" now leads to a page that does not say why the agent stopped, and D9 covers only issues; a lint rule for the suffix `List`.

The median cost of the team lead over the eight stories D1 to D7b is 12.87 USD, with the review 16.22; the median of its ticks is 39.0 minutes.

## Story D8

#28, the answer of the API for a merged pull request. Merged by the runner in #48 on 2026-12-25. Split before the start like D7; its page is D8b (#46).

| What | D8 (#28) |
|---|---|
| Cost of the team lead, USD | 9.23 |
| Cost of the code reviewer, USD | 3.17 |
| Cost together, USD | 12.40 |
| Minutes from the claim to the merge | 57 |
| Minutes of model ticks, team lead | 24.4 |
| Rounds: spec review / local review / code review / fix | 1 / 1 / 2 / 1 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D8 (#28) | 0.16 | 2.06 | 1.22 | 2.81 | 1.58 | 0.20 | 1.20 |

Counted separately: the split of the story by the session before the start, as the owner asked; the owner's `approved` on a risky path, about a minute after the owner was told of the verdict `pass`.

It has 45 files and 1,361 new lines of code and tests, counted as for D6. The third small story is the third below the limit of 12 USD for the team lead.

What it showed:

| Category | Finding |
|---|---|
| script | The backoff of the team lead cost about 20 of the 57 minutes. While a pull request waits for a person, the runner looks at it after 5 and then after 10 minutes, also when the next step is its own: it saw the verdict `changes` after 9 minutes and the `approved` after about 10. A finding for supertool. |
| permission | The permission mode of the session, not the guard, refused one command in `fix`, a loop with `gh api markdown`, which would have compared rare headings with GitHub. The role did not work around it and named it in its report. The rare cases follow the rules of Markdown as the role knows them. |
| role | The implementer knew that underlined headings are not read and wrote it down as a candidate for a story, not as a deviation. The code review counted it as an open item of the story, and the fix came with tests. |
| script | A story text that is open as a pull request takes the code reviewer first: #47 was reviewed before #48, and once more after it was changed, 1.26 USD in three ticks. It is not in the numbers above. |

Candidates for a story: a scenario with an underlined heading in the living spec `queue`; `pnpm generate:client` without an environment file (named by D7 too).

The median cost of the team lead over the nine stories D1 to D8 is 12.08 USD, with the review 14.99; the median of its ticks is 36.4 minutes. The three small stories cost 5.89, 7.67 and 9.23 USD.

## Story D8b

#46, the page of a merged pull request, and Markdown inside one line. Merged by the runner in #50 on 2026-12-25. The second half of D8.

| What | D8b (#46) |
|---|---|
| Cost of the team lead, USD | 11.75 |
| Cost of the code reviewer, USD | 1.63 |
| Cost together, USD | 13.38 |
| Minutes from the claim to the merge | 39 |
| Minutes of model ticks, team lead | 34.3 |
| Rounds: spec review / local review / code review / fix | 2 / 1 / 1 / 0 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D8b (#46) | 0.16 | 2.80 | 2.59 | 4.23 | 1.75 | 0.22 | 0 |

Counted separately: the session took `ready` from #30 and #40 for the time of this story and gave it back after the merge. No risky path.

It has 79 files and 1,415 new lines of code and tests, counted as for D6. It is just below the limit of 12 USD for the team lead, and the largest of the four small stories: a page and a new component for Markdown that the queue uses too. The component could have been a story of its own.

| | D8 | D8b | Together |
|---|---|---|---|
| Cost of the team lead, USD | 9.23 | 11.75 | 20.98 |
| Cost with the review, USD | 12.40 | 13.38 | 25.78 |
| New lines, code and tests | 1,361 | 1,415 | 2,776 |

What it showed:

| Category | Finding |
|---|---|
| role | The first spec review found a wrong rule about the baselines of the queue: a right implementation would have looked like a regression. The second round of the spec and of its review cost 2.00 USD, and the code review then found nothing that had to be fixed. |
| role | A task said to look at each new baseline and was ticked, but the PR body says that only some of the 16 files were opened. The session looked at six of them after the merge and saw no defect. |
| permission | The deny rules refused one read command in `spec-review`, because `.npmrc` was in its list of files. The role read the other files and named the refusal in the PR body. |
| stack | `@docket/ui` has a new dependency, `marked`. Only its lexer is used; React draws the elements, so HTML stays text. |

Candidates for a story: Markdown marks in the stop reason on a card (#230 shows its backticks); a character reference in the address of a link; the second link to the same review when a merge has two reasons.

The median cost of the team lead over the ten stories D1 to D8b is 11.91 USD, for the first time below the limit of 12; with the review 14.19. The median of its ticks is 35.4 minutes. The four small stories have a median of 8.45 USD, but each brings about half of what a story of D1 to D6 did.

## Story D9

#29, the API returns what a stopped story asks. Merged by the runner in #55 on 2026-12-25. The first third of the old D9; a component (D9b, #52) and the page (D9c, #53) follow.

| What | D9 (#29) |
|---|---|
| Cost of the team lead, USD | 7.86 |
| Cost of the code reviewer, USD | 1.67 |
| Cost together, USD | 9.53 |
| Minutes from the claim to the merge | 39 |
| Minutes of model ticks, team lead | 21.0 |
| Rounds: spec review / local review / code review / fix | 1 / 1 / 1 / 0 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D9 (#29) | 0.16 | 1.56 | 1.25 | 2.92 | 1.77 | 0.20 | 0 |

Counted separately: the owner set `approved`, because the gateway is a risky path; the merge came 13 minutes after the verdict. The reviewer also read #54, the texts of the split, for 0.74 USD. The session corrected one letter in the text of #52 before it asked the owner, and told them right after. With the owner's word it extended #53, also with the first finding below.

It has 47 files and 1,384 new lines of code and tests, counted as for D6; 814 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| story | The list of deviations is also empty when Docket did not read the comments: an issue with neither a waiting label nor an open pull request. The answer does not tell the two apart. The code review found it; #53 now asks for a text that does not claim more than Docket knows. |
| role | The code reviewer notes that about 20 new comments in the code go against `.claude/rules/javascript.md`, and that `main` has about 90 of the same kind in the API. In D1 to D5 forbidden comments were must-fix findings, here a nit. The owner settled it on 2026-12-26 ([D-06](decisions.md)). |
| environment | One integration test of the live queue failed once under load and passed 8 of 8 runs alone. The role names it in the PR body, and that its first push went out before the rerun. |

Candidates for a story: the integration tests of the API can fail on a loaded machine, probably through the connection timeout of two seconds, and the log hides the cause.

The median cost of the team lead over the eleven stories D1 to D9 is 11.75 USD, with the review 13.38. The median of its ticks is 34.3 minutes. The five small stories have a median of 7.86 USD.

## Story D9b

#52, `@docket/ui` shows a whole Markdown text. Merged by the runner in #62 on 2026-12-26. The second third of the old D9; the page (D9c, #53) follows.

| What | D9b (#52) |
|---|---|
| Cost of the team lead, USD | 7.60 |
| Cost of the code reviewer, USD | 1.17 |
| Cost together, USD | 8.77 |
| Minutes from the claim to the merge | 41 |
| Minutes of model ticks, team lead | 31.3 |
| Rounds: spec review / local review / code review / fix | 2 / 1 / 1 / 0 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D9b (#52) | 0.17 | 1.85 | 1.86 | 2.13 | 1.38 | 0.21 | 0 |

Counted separately: the session took `ready` from #30 and #40 for the time of this story and gave it back after the merge. The reviewer also read #61, the rule about comments, for 0.57 USD. No risky path.

It has 25 files and 1,063 new lines of code and tests, counted as for D6; 528 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| role | The first spec review found that no planned test pressed an arrow key in a wide block, although the story asks that it can be scrolled with the keyboard. The second round of the spec and of its review cost 1.41 USD. |
| permission | `git worktree remove --force .afk/scratch/old` was refused twice. The first call had a `cd` in front of it, and the guard allows the removal only as a call with nothing else in it. The role sent `rm -r .afk/scratch` in the same batch, so the directory went and only the registration stayed. Then the guard refused to remove that one too, because the directory was gone. By the report of the role, only a deliberate wrong value of a test was lost. |
| script | The runner removed the worktree of the story, but the stale registration of the scratch worktree inside it stays. A later `git worktree add` with the same path can fail. |
| story | The test of the arrow keys depends on an internal global of Vitest. When a new version renames it, the step is skipped and the story stays green (a nit of the code review). |

Candidates for supertool: the runner prunes stale registrations when it removes a worktree; the role sends `rm -r .afk/scratch` only after the removal has succeeded.

The median cost of the team lead over the twelve stories D1 to D9b is 10.49 USD, with the review 12.89. The median of its ticks is 32.8 minutes. The six small stories have a median of 7.77 USD.

## Story D9c

#53, the page of a stopped story. Merged by the runner in #64 on 2026-12-26. The last third of the old D9; with it every card of the queue has a page in Docket.

| What | D9c (#53) |
|---|---|
| Cost of the team lead, USD | 8.98 |
| Cost of the code reviewer, USD | 1.38 |
| Cost together, USD | 10.36 |
| Minutes from the claim to the merge | 35 |
| Minutes of model ticks, team lead | 28.5 |
| Rounds: spec review / local review / code review / fix | 1 / 1 / 1 / 0 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D9c (#53) | 0.16 | 1.95 | 1.43 | 3.69 | 1.53 | 0.21 | 0 |

Counted separately: the session took `ready` from #30 and #40 for the time of this story and gave it back after the merge. No risky path, no denied command.

It has 70 files and 1,026 new lines of code and tests, counted as for D6; 640 of them are tests.

| | D9 | D9b | D9c | Together |
|---|---|---|---|---|
| Cost of the team lead, USD | 7.86 | 7.60 | 8.98 | 24.44 |
| Cost with the review, USD | 9.53 | 8.77 | 10.36 | 28.66 |
| New lines, code and tests | 1,384 | 1,063 | 1,026 | 3,473 |

What it showed:

| Category | Finding |
|---|---|
| story | The split keeps each story below the limit, but it does not save money: D9 in three parts cost 24.44 USD of the team lead for 3,473 lines, D6 in one part 16.84 USD for 4,207. The two are different work, so this is a hint and not a proof. |
| role | Stories with one topic pass at once: D9 and D9c had one round of everything, D9b a second one of the spec only. |
| environment | `pnpm generate:client` failed again in a worktree without an environment file, as in D9. The role generated the client from the `openapi.json` of the gates, and `client-drift` confirmed it. |
| role | The code review names two comments that say what the code does. It is the first review with the new rule ([D-06](decisions.md)), and it left the comments with a reason alone. |

The session looked at 4 of the 16 new baselines and saw no defect.

Candidates for a story: one shared part for the heads of the two pages; `pnpm generate:client` without an environment file.

The median cost of the team lead over the thirteen stories D1 to D9c is 9.23 USD, with the review 12.40. The median of its ticks is 31.3 minutes. The seven small stories have a median of 7.86 USD.

## Story D17

#40, the diff hides nothing from the owner. Merged by the runner in #66 on 2026-12-26. It came from the findings of the review of D6 and had to be done before the button that approves (D11).

| What | D17 (#40) |
|---|---|
| Cost of the team lead, USD | 6.77 |
| Cost of the code reviewer, USD | 1.31 |
| Cost together, USD | 8.08 |
| Minutes from the claim to the merge | 31 |
| Minutes of model ticks, team lead | 25.6 |
| Rounds: spec review / local review / code review / fix | 1 / 1 / 1 / 0 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D17 (#40) | 0.16 | 1.46 | 0.93 | 2.49 | 1.52 | 0.20 | 0 |

Counted separately: the session took `ready` from #30 for the time of this story and gave it back after the merge. No risky path, no denied command.

It has 29 files and 895 new lines of code and tests, counted as for D6; 578 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| story | A cut in the middle of the last line of a diff leaves every count right, so Docket cannot find it. The PR body names this limit. |
| role | The stricter parser found test inputs of older stories whose counts did not match their lines. The spec review named one of them before the code was written. |
| stack | `@docket/ui` allows Node modules in `test/**`, for the reader of the recorded files. `entities` and `surfaces` have the same exception. |

Candidates for a story: hidden characters outside the diff, in titles, texts of the review and comments of the agent. The owner decides by these texts too.

The median cost of the team lead over the fourteen stories D1 to D9c and D17 is 9.10 USD, with the review 11.38. The median of its ticks is 29.9 minutes. The eight small stories have a median of 7.77 USD.

## Story D18

#68, the texts around the diff hide nothing either. Merged by the runner in #70 on 2026-12-26. It came from the findings of D17. It is the most expensive story so far and the first since D4 with interventions.

| What | D18 (#68) |
|---|---|
| Cost of the team lead, USD | 20.78 |
| Cost of the code reviewer, USD | 2.02 |
| Cost together, USD | 22.80 |
| Minutes from the claim to the merge | 97, 26 of them waiting for the owner |
| Minutes of model ticks, team lead | 61.0 |
| Rounds: spec review / local review / code review / fix | 7 / 1 / 1 / 0 |
| Interventions | 3 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D18 (#68) | 0.68 | 5.80 | 8.17 | 3.81 | 2.09 | 0.24 | 0 |

Counted separately: the session took `ready` from #30 for the time of this story and gave it back after the merge. No risky path.

It has 67 files and 1,360 new lines of code and tests, counted as for D6; 1,058 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| story | 14.65 USD went before the first line of code. The story asked for marks inside every element of Markdown, and `marked` loses some characters on its way. The session wrote this behaviour without looking at the parser. |
| story | The first answer to the stop, proposed by the session, needed a check whether something is lost, and that check had gaps of its own. The rule without any check passed in the next two rounds. When a spec review finds one more case each time, the rule is too complicated: change the rule, not the case. |
| role | The spec reviewer proved each gap with the installed `marked`, before any code was written. After that the code passed both reviews at once. |
| script | The limit of two rounds stopped the story twice, as it should. Without it the spec would have gone on with corrections of the parser. |
| permission | `git worktree remove --force` with a `cd` in front of it was refused again, as in D9b, and the stale registration of the scratch worktree stayed again. |

Candidates for a story: the API cuts some hidden characters off before the page gets them; the title of a link, the language of a code block and extra cells of a table are not shown at all; a numeric character reference changes a bare `&` in the same text.

The median cost of the team lead over the fifteen stories D1 to D9c, D17 and D18 is 9.23 USD, with the review 12.40. The median of its ticks is 31.3 minutes. The nine small stories have a median of 7.86 USD.

## Story D10

#30, the API approves exactly the commit that was shown. Merged by the runner in #74 on 2026-12-26. It holds the first writes of Docket to GitHub, so the pull request waited for `approved`.

| What | D10 (#30) |
|---|---|
| Cost of the team lead, USD | 14.31 |
| Cost of the code reviewer, USD | 4.12 |
| Cost together, USD | 18.43 |
| Minutes from the claim to the merge | 91, 11 of them waiting for the owner |
| Minutes of model ticks, team lead | 46.7 |
| Rounds: spec review / local review / code review / fix | 1 / 1 / 2 / 1 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D10 (#30) | 0.16 | 2.47 | 1.59 | 7.08 | 1.89 | 0.27 | 0.84 |

Counted separately: the owner set `approved` for the risky paths, and with the consent of the owner the session added one note to #31 about the time limit of the client.

It has 78 files and 4,266 new lines of code and tests, counted as for D6; 2,680 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| role | The code reviewer found a guard without a test: GitHub sets the label, but its answer 200 cannot be read. The code was right, and the local review had passed. The fix changed one test file; with the second review it cost 2.67 USD. |
| script | The runner merged 14 minutes after `approved`, because its pauses grow while it waits for a human. The code reviewer looked at the queue seconds before the fix was pushed and came back ten minutes later. |
| permission | `git worktree remove --force` in one call with other commands was refused again, and the stale registration stayed, as in D9b and D18. The session removed it after the merge. |
| role | Two reports disagreed about who deleted the scratch worktree `old`. The logs of the sessions settle it: the implementer did, and it held only the deliberate breaks for a check of the tests. |

Not proven: nobody has tried the writes with a real token. It needs the right Pull requests: write. With the first one, check that a missing right is not reported as a label that is gone.

Candidates for a story: the service `live` needs a `stop_grace_period` that covers a running approval; a limit of GitHub that cannot be stored has no test.

The median cost of the team lead over the sixteen stories D1 to D9c, D10, D17 and D18 is 10.49 USD, with the review 12.89. The median of its ticks is 32.8 minutes.

## Story D11

#31, the owner approves from the page. Merged by the runner in #76 on 2026-12-26. With D10 it closes the way from the queue to an approval on GitHub.

| What | D11 (#31) |
|---|---|
| Cost of the team lead, USD | 23.12 |
| Cost of the code reviewer, USD | 2.43 |
| Cost together, USD | 25.55 |
| Minutes from the claim to the merge | 86 |
| Minutes of model ticks, team lead | 76.5 |
| Rounds: spec review / local review / code review / fix | 2 / 3 / 1 / 0 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D11 (#31) | 0.16 | 3.33 | 2.78 | 9.10 | 7.48 | 0.27 | 0 |

Counted separately: before the start the session added one note to the story, about the time limit of the client, with the consent of the owner. No risky path.

It has 119 files and 4,105 new lines of code and tests, counted as for D6; 2,689 of them are tests. It is the most expensive story so far.

What it showed:

| Category | Finding |
|---|---|
| role | The first local review found a defect in the browser that no test showed: after a reload between two approvals the queue opened scrolled down, with the message out of view. |
| role | The fix of that defect promised more in the living spec than the code does. The second local review measured it. The tests had passed because they scrolled by 60 px in a low window. The two extra rounds cost 7.63 USD, a third of the team lead. |
| story | The note about the time limit worked: an approval has 60 seconds, and without an answer the page says that nobody knows whether the label is set. |
| permission | `git worktree remove --force` was refused again, in D11 twice, and the stale registration stayed. It is the same finding as in D9b, D18 and D10. |

Not proven: the button was never used with a real token, see D10.

Candidates for a story:

- An answer 400, 403 or 500 of the API is shown as "The API does not answer".
- When the owner leaves the page before the answer, the card goes away without a message. The spec says so on purpose.
- The queue keeps its scroll position over a reload only when the position fits into the skeleton.
- The API can give the old head for up to a minute after the head has moved.
- The compose project `afk-<agent-id>` is not unique between repositories, so two runners on one machine can replace each other's database container.

The median cost of the team lead over the seventeen stories D1 to D9c, D10, D11, D17 and D18 is 11.75 USD, with the review 13.38. The median of its ticks is 34.3 minutes.

## Story D12

#32, the owner answers and the agent goes on. Merged by the runner in #78 on 2026-12-27. It is the first story over 30 USD and the most expensive so far.

| What | D12 (#32) |
|---|---|
| Cost of the team lead, USD | 27.11 |
| Cost of the code reviewer, USD | 5.37 |
| Cost together, USD | 32.48 |
| Minutes from the claim to the merge | 101, 6 of them waiting for the owner |
| Minutes of model ticks, team lead | 84.0 |
| Rounds: spec review / local review / code review / fix | 2 / 2 / 2 / 1 |
| Interventions | 2 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D12 (#32) | 0.32 | 3.55 | 3.48 | 12.19 | 5.99 | 0.27 | 1.30 |

Counted separately: at 29.39 USD the session set `.afk/STOP` while the fix round ran, because 30 USD is the signal to stop. The step ended, the owner allowed the story to go on, and the session started the runners again. The owner set `approved` for the risky paths.

It has 190 files and 7,657 new lines of code and tests, counted as for D6; 4,736 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| story | The first implementation alone cost 11.03 USD and 41 minutes. The story held two writes to GitHub, a migration, a rule of the queue and a new form with a dialog. It has almost twice the new lines of D10 or D11. The two together cost 43.98 USD, so a split is not cheaper by itself, but each part stays under the limit. |
| role | The first spec review found that "Try again" would give a wrong answer when the label is gone already. No code was written yet. |
| role | The first local review found the reason of a failure above the whole form and not next to the button, at 1440 px. |
| role | The code reviewer again found a guard without a test, as in D10: the comments of a story have to stay when its label is gone. The code was right, and the local review had passed twice. The fix and the second review cost 3.09 USD. |
| environment | `pnpm gates` of the local reviewer was red once: a test of `guard-bash` reached its limit of 5 seconds at a load near 98. The second full run was green. The load is the likely cause, not proven. |
| permission | `git worktree remove --force` was refused twice again, once in one call with other commands and once alone, after the directory was gone. The stale registration stayed until the session pruned it. |
| environment | CI on `main` was red after the merge, although the same suite had passed in the pull request. The e2e test "removes only the label with another try" had passed all its checks, but `own-api.ts` stopped the API of the test while the page still waited for the queue. The trace shows that request without an answer. The fixture came with D11, and each test that ends right after an answer or an approval can fail like this. Fixed in #80. |

Not proven: nobody has tried the two writes with a real token. By the documentation of GitHub it needs Issues: write, in addition to the Pull requests: write of D10.

Candidates for a story:

- When "Try again" is refused because the issue is closed, the page says that nobody knows whether the label is gone, although the API knows it.
- A pull request without a story stays out of the queue after a comment of the owner until an agent answers, and that can take long. The rule has no row in `docs/decisions.md`.

The median cost of the team lead over the eighteen stories D1 to D9c, D10, D11, D12, D17 and D18 is 11.92 USD, with the review 14.19. The median of its ticks is 35.3 minutes.

## Story D20

#81, the live instance has time to end an approval or an answer. Merged by the runner in #82 on 2026-12-27. It is the smallest story and the cheapest one. Its text was written from the candidates of D10.

| What | D20 (#81) |
|---|---|
| Cost of the team lead, USD | 3.60 |
| Cost of the code reviewer, USD | 0.84 |
| Cost together, USD | 4.45 |
| Minutes from the claim to the merge | 14 |
| Minutes of model ticks, team lead | 10.6 |
| Rounds: spec review / local review / code review / fix | 1 / 1 / 1 / 0 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D20 (#81) | 0.16 | 1.14 | 0.76 | 0.60 | 0.77 | 0.18 | 0 |

Counted separately: the session took `ready` from #33, #35 and #72 for the time of this story and gave it back after the merge. No risky path.

It has 12 files and 22 new lines of code and tests, counted as for D6; 19 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| story | Before the session wrote the story, it measured that an idle container stops in less than a second. So nobody had to answer a question, and each review passed in its first round. |
| story | About 4 USD is the price of the steps of afk for a change of one line. Such a change is cheaper together with other small ones. |
| role | A note of the session in the story was wrong: the two integration tests it named do not show that the API ends only after a running change. The local reviewer took the waiting out and they still passed. Two tests in `live-github-gateway.spec.ts` show it. |

Not proven: no real container was stopped during an approval. A live container that was created before #82 still has 10 seconds when it is stopped or replaced for the first time.

Candidate for a story: the two integration tests have to stop the API first and let GitHub answer after it.

The median cost of the team lead over the nineteen stories D1 to D9c, D10, D11, D12, D17, D18 and D20 is 11.75 USD, with the review 13.38. The median of its ticks is 34.3 minutes.

## Story D13

#33, the API keeps what the owner has looked at. Merged by the runner in #85 on 2026-12-27. The page and the queue are D13b (#84).

| What | D13 (#33) |
|---|---|
| Cost of the team lead, USD | 9.46 |
| Cost of the code reviewer, USD | 1.72 |
| Cost together, USD | 11.18 |
| Minutes from the claim to the merge | 44, 9 of them waiting for the owner |
| Minutes of model ticks, team lead | 25.8 |
| Rounds: spec review / local review / code review / fix | 1 / 1 / 1 / 0 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D13 (#33) | 0.16 | 1.91 | 1.18 | 4.57 | 1.42 | 0.22 | 0 |

Counted separately: before the start the session split the story into the API and the page with the consent of the owner, and added the page to the line "Blocked by" of #34. The owner set `approved` for the risky paths and asked not to wait for the pause of the runner, so the session ended the runners with `.afk/STOP` and started them again.

It has 72 files and 2,091 new lines of code and tests, counted as for D6; 1,462 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| story | The split helped. The story is like the API half of D12, which was not split and cost 32.48 USD. Each review passed in its first round. How much the page costs is not known yet. |
| story | When the session split the story, it wrote down cases that the first text left open: the same mark twice, a new question on a row that was marked as a whole, and what cannot be marked. The spec raised no question for the owner. |
| script | The code reviewer looked at the queue two seconds after the pull request was opened, found nothing and paused for five minutes. |
| script | After `approved` the team lead was in a pause of up to 20 minutes. The new start took two minutes and the merge followed at once. |
| environment | With recorded data the queue and the page of a merged pull request need PostgreSQL now. Without it the queue answers 500. |

The median cost of the team lead over the twenty stories D1 to D9c, D10 to D13, D17, D18 and D20 is 10.61 USD, with the review 12.89. The median of its ticks is 32.8 minutes.

## Story D13b

#84, the owner ticks questions and marks a row as seen. Merged by the runner in #87 on 2026-12-28. With D13 it lets the owner clear the list of merged pull requests.

| What | D13b (#84) |
|---|---|
| Cost of the team lead, USD | 25.54 |
| Cost of the code reviewer, USD | 6.58 |
| Cost together, USD | 32.12 |
| Minutes from the claim to the merge | 104, 8 of them waiting for the owner |
| Minutes of model ticks, team lead | 85.5 |
| Rounds: spec review / local review / code review / fix | 6 / 1 / 3 / 2 |
| Interventions | 2 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D13b (#84) | 0.45 | 5.08 | 6.90 | 8.51 | 2.30 | 0.28 | 2.03 |

Counted separately: the session took `ready` from #35 and #72 for the time of this story and gave it back after the merge. At 29.06 USD it set `.afk/STOP` while the second fix round ran, and the owner allowed the story to go on. No risky path.

It has 124 files and 4,614 new lines of code and tests, counted as for D6; 3,171 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| story | 12.43 USD went before the first line of code. 6.19 of them came after the two stops for the double click. |
| story | The first answer to the stop, proposed by the session, said that the second click "does nothing". That promised more than the guard in the two buttons can do, and the next review found the quiet line under the pointer. The second answer says only what must not happen: no mark and no way back of one. It passed. It is the lesson of D18 again: a rule for the harm, not for every case. |
| story | The two halves of D13 cost 43.30 USD together, and the page alone 32.12. The split made the first half small and not the second. For a page with focus, messages and a queue that moves, the split should go further, for example into the page and the queue. |
| role | The local reviewer named the missing test for the focus on the heading as a nit, and the code reviewer made it a must-fix. The two do not judge a missing test in the same way. |
| role | The code reviewer found in its second round that the same heading can get the focus behind the top bar. The code had been there in the first round. Each more round cost about 3 USD. |
| permission | `git worktree remove --force` in one call with a `cd` was refused again. This time the role removed the scratch worktree in a later round, and no stale registration stayed. |

The median cost of the team lead over the twenty-one stories D1 to D9c, D10 to D13b, D17, D18 and D20 is 11.75 USD, with the review 13.38. The median of its ticks is 34.3 minutes.

## Story D19

#72, a report shows the parts that Markdown leaves out. Merged by the runner in #92 on 2026-12-28. Its text was written from the findings of D18.

| What | D19 (#72) |
|---|---|
| Cost of the team lead, USD | 7.09 |
| Cost of the code reviewer, USD | 1.00 |
| Cost together, USD | 8.09 |
| Minutes from the claim to the merge | 34 |
| Minutes of model ticks, team lead | 27.6 |
| Rounds: spec review / local review / code review / fix | 2 / 1 / 1 / 0 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D19 (#72) | 0.16 | 2.11 | 1.80 | 1.66 | 1.15 | 0.21 | 0 |

Counted separately: the session took `ready` from #34 and #35 for the time of this story and gave it back after the merge. While it ran, the session split both with the consent of the owner: #34 into the API and the dialog (#89), #35 into the API, the page (#90) and adding and removing (#91). It also changed the line "Blocked by" of #36. No risky path.

It has 18 files and 446 new lines of code and tests, counted as for D6; 350 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| story | D18, about the same two components, needed three answers of the owner. This one needed none: its text says for each part what to show, and gives up on the hard case, a table with extra cells, instead of repairing it. |
| role | The spec review found one must-fix: the spec wanted all existing tests unchanged, and two of them expect that the title of a link is not shown. It cost 1.43 USD before the code and no fix round after it. |
| story | Before the split the session compared #34 and #35 with the code and found three gaps: the API does not know the merge commit that the text of an issue has to name, `DOCKET_REPOSITORIES` is required in the live mode, and the table `repository` keeps repositories that are no longer named. |

Not proven: 10 of the 16 captures of the visual QA had only measurements and nobody looked at them. They were not compared with the mockups.

The median cost of the team lead over the twenty-two stories D1 to D9c, D10 to D13b and D17 to D20 is 10.61 USD, with the review 12.89. The median of its ticks is 32.8 minutes.

## Story D14

#34, the API creates a GitHub issue from a question. Merged by the runner in #94 on 2026-12-28. The dialog on the page is D14b (#89).

| What | D14 (#34) |
|---|---|
| Cost of the team lead, USD | 11.12 |
| Cost of the code reviewer, USD | 2.13 |
| Cost together, USD | 13.24 |
| Minutes from the claim to the merge | 39, about 2 of them waiting for the owner |
| Minutes of model ticks, team lead | 33.3 |
| Rounds: spec review / local review / code review / fix | 1 / 1 / 1 / 0 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D14 (#34) | 0.16 | 2.20 | 1.35 | 5.48 | 1.68 | 0.24 | 0 |

Counted separately: the session split the story while D19 ran, and the owner agreed to the text before the start. The owner set `approved` for the risky paths.

It has 93 files and 3,091 new lines of code and tests, counted as for D6; 2,035 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| story | Like D13, an API half after a split: each review passed in its first round and nobody had to ask the owner. The case that could have stopped it was in the text: the number of an issue stays when the row is brought back. The spec then chose a table of its own instead of a column in `seen_mark`, because bringing a row back deletes the marks. |
| role | The three nits of the spec review did not reach the implementer. The one about behaviour, what a waiting request gets when the first one fails, is in the code and has a test all the same. A nit is only in a comment on the issue, and nobody has to answer it. |
| role | The three new integration specs were written after the code, not before it. The implementer said so and showed with four deliberate defects that they fail. |
| environment | One run of `pnpm test` failed because PostgreSQL containers timed out while they were binding ports; the next run passed. The runners of supertool were idle on the same machine. |

Not proven: whether a real token may create an issue. `docs/architecture.md` has it under "Not verified". The limit of 256 characters for a title is not in the documentation of GitHub.

Candidates for a story, both small: the comment in `change-reader.ts` does not name the creation of an issue; `pnpm generate:client` needs `DATABASE_URL` in a worktree without an environment file.

The median cost of the team lead over the twenty-three stories D1 to D9c, D10 to D14 and D17 to D20 is 11.12 USD, with the review 13.24. The median of its ticks is 33.3 minutes.

## Story D14b

#89, the owner makes an issue from a question on the page. Merged by the runner in #96 on 2026-12-28. With D14 a question of a merged pull request can become a GitHub issue without leaving Docket.

| What | D14b (#89) |
|---|---|
| Cost of the team lead, USD | 15.14 |
| Cost of the code reviewer, USD | 1.98 |
| Cost together, USD | 17.11 |
| Minutes from the claim to the merge | 74 |
| Minutes of model ticks, team lead | 66.8 |
| Rounds: spec review / local review / code review / fix | 1 / 1 / 1 / 0 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D14b (#89) | 0.16 | 2.28 | 1.37 | 8.79 | 2.31 | 0.23 | 0 |

Counted separately: the session took `ready` from #35 for the time of this story and gave it back after the merge, and removed one stale worktree registration. No risky path.

It has 82 files and 3,473 new lines of code and tests, counted as for D6; 2,337 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| story | The two halves of D14 cost 30.35 USD together, those of D13 43.30. The page alone cost 17.11 instead of 32.12, with no stop and no fix round. It changes one screen, not two, and its text says about the second click only what must not happen: a second issue. |
| environment | Four APIs with recorded data stayed on the ports 4300 to 4303 after an aborted visual QA run. They are the ports of `own-api.ts`, so local e2e specs that use it fail until the processes stop. The implementer moved the port for one run and moved it back. The runner removed the worktree under the running processes. |
| environment | The forced `pnpm gates` of the local reviewer was red: 8 timeouts of 5 seconds in the tests of the scripts, at a load average of 126. The same tests passed when they ran again. The pull request says so. |
| permission | `git worktree remove --force` was refused again. An `rm -r` of the scratch directory in the same batch went through, so the registration became stale. |
| role | The tests of the feature and of the screen were written after the code again. Nine deliberate defects each failed at least one test. |

Known and not fixed: on a merged row without questions the sentence "Kept in Docket only. GitHub does not change." stands directly above "Issue", which does change GitHub.

Not proven: no issue was created on the real GitHub.

Candidates for a story:

- The sentence above "Issue" on a row without questions, and the height of the text field in the dialog, which hides the question at 412 px.
- The second click of a double click on "Create issue" can hit a checkbox under the closed dialog; `Checkbox.tsx` has no guard like the one in `SeenButton.tsx`. Read from the code, not tried.
- When issues are switched off in a repository, the page says that an answer of GitHub cannot be read.
- A hidden character of a question goes into the text field without a mark.
- What a role started on a port has to stop before the worktree goes away. `pnpm servers:stop` knows only 4000, 4001 and 4006. This one belongs to supertool first.

The median cost of the team lead over the twenty-four stories D1 to D9c, D10 to D14b and D17 to D20 is 11.43 USD, with the review 13.31. The median of its ticks is 33.8 minutes.

## Story D15

#35, the API keeps the list of repositories. Merged by the runner in #98 on 2026-12-28. The page is D15b (#90), adding and removing on it is D15c (#91).

| What | D15 (#35) |
|---|---|
| Cost of the team lead, USD | 15.48 |
| Cost of the code reviewer, USD | 4.03 |
| Cost together, USD | 19.51 |
| Minutes from the claim to the merge | 185, about 116 of them waiting for the owner |
| Minutes of model ticks, team lead | 55.2 |
| Rounds: spec review / local review / code review / fix | 2 / 1 / 2 / 1 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D15 (#35) | 0.16 | 2.99 | 3.18 | 6.12 | 1.65 | 0.24 | 1.14 |

Counted separately: the owner set `approved` for the risky paths. The session then ended the runners with `.afk/STOP` and started them again, so that nobody waited for their pause. Before the start it stopped the four APIs that D14b had left, with the consent of the owner.

It has 81 files and 3,189 new lines of code and tests, counted as for D6; 1,774 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| role | The spec review found a deadlock before a line of code was written: with the list in the database, two requests for an issue from the same question could wait for each other for ever, and hold up approvals and answers of the same pull request. It read this from the code of D14. |
| role | The code reviewer found what the local review had passed: nothing tested that the real start calls the import of `DOCKET_REPOSITORIES`. Without that line the queue would be empty after the update, with every test green. The implementer had named the gap in its report. The fix and the second review cost 3.06 USD. |
| script | After the fix the code reviewer was in a pause and began six minutes later. |
| environment | The runner of supertool worked on a story at the same time, under the same compose project name `afk-team-lead-1`. The role saw it and did not run `docker compose down`. |

Not proven: the redirect after a rename was tested only against the local GitHub. Nobody looked whether `apps/api/.env.example` still calls `DOCKET_REPOSITORIES` required, because agents do not read it.

Candidates for a story:

- A repository of the list that is renamed on GitHub is still read, but an approval or a comment from Docket fails, because writes refuse redirects.
- When GitHub does not answer for a repository that is only stored, adding another one is refused, and the message names only the new one.
- The compose project name `afk-<agent-id>` is the same in Docket and supertool. This one belongs to supertool first.
- `pnpm generate:client` needs `DATABASE_URL` in a worktree without an environment file. D14 found it too.

The median cost of the team lead over the twenty-five stories D1 to D9c, D10 to D15 and D17 to D20 is 11.75 USD, with the review 13.38. The median of its ticks is 34.3 minutes.

## Story D15b

#90, the page `/settings` with the list of repositories, and the links Queue and Settings in the top bar of every screen. Merged by the runner in #100 on 2026-12-29. Adding and removing is D15c (#91).

| What | D15b (#90) |
|---|---|
| Cost of the team lead, USD | 11.38 |
| Cost of the code reviewer, USD | 1.85 |
| Cost together, USD | 13.23 |
| Minutes from the claim to the merge | 45 |
| Minutes of model ticks, team lead | 39.0 |
| Rounds: spec review / local review / code review / fix | 2 / 1 / 1 / 0 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D15b (#90) | 0.17 | 2.36 | 2.43 | 4.10 | 2.09 | 0.22 | 0 |

No risky path, no label was changed for the start.

It has 122 files, 48 of them pictures, and 1,601 new lines of code and tests, counted as for D6; 1,114 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| role | The first spec review found that the living spec of the queue and one test still said that `/` has no link to the settings. The story would have contradicted both. The second round passed. |
| story | A link in the top bar is on every page, so 40 visual baselines were rewritten and 8 added. The implementer looked at them, most as scaled-down sheets; the local reviewer opened two and the code reviewer three. The pull request asks for a look at them, but without a risky path the runner merged it seven minutes after it was opened. |
| role | The link tests of the queue and item screens and the e2e specs were written after the code. Three tests of `settings.spec.ts` and `settings-look.spec.ts` were not shown to fail on a defect. |
| environment | The runners of supertool started in the same minute, after the check that they were idle. No clash was seen. |

Not proven: nobody compared the settings page with a mockup, because there is none.

Candidates for a story:

- After a reload the scroll position of the queue is not fully restored: 350 px before, 110 px after. It was so before this story. The e2e tests scroll only 60 px and do not see it.
- `RepositoryFailure` prints the name of a repository without a mark for a hidden character, on the settings and on the page of an item.

The median cost of the team lead over the twenty-six stories D1 to D9c, D10 to D15b and D17 to D20 is 11.56 USD, with the review 13.30. The median of its ticks is 35.4 minutes.

## Story D15c

#91, the owner adds and removes repositories on the settings page, and an empty queue leads there. Merged by the runner in #102 on 2026-12-29. With it the three parts of D15 are done.

| What | D15c (#91) |
|---|---|
| Cost of the team lead, USD | 14.25 |
| Cost of the code reviewer, USD | 3.82 |
| Cost together, USD | 18.06 |
| Minutes from the claim to the merge | 59 |
| Minutes of model ticks, team lead | 49.2 |
| Rounds: spec review / local review / code review / fix | 2 / 1 / 2 / 1 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D15c (#91) | 0.16 | 2.98 | 2.67 | 5.55 | 2.01 | 0.23 | 0.65 |

Counted separately: the session took `ready` from #36 for the time of this story and gave it back after the merge. No risky path.

It has 90 files, 8 of them pictures, and 3,665 new lines of code and tests, counted as for D6; 2,560 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| story | The three parts of D15 cost 50.80 USD together: the API 19.51, the page 13.23, adding and removing 18.06. None of them reached the limit of 30 USD. |
| role | The first spec review found a stale queue: when the answer to a change is lost but the change took place, the queue would show the items of a removed repository for up to a minute. The spec now covers that case. |
| role | The code reviewer again found a missing test that the local review had passed: nothing tested that a removal is sent while the browser is offline. The same test existed for adding. The fix and the second review cost 2.36 USD. |
| role | For the feature and the screens the code came before the tests. The implementer tried 16 deliberate defects: 14 were caught, one after a test was added, one is hidden by a second request. |
| permission | The bash guard refused a `kill` of the implementer's own stuck `cat` together with an `rm` of `/tmp/x`. The role reported it and did not work around it. The process ended by itself. |

Not proven: the live mode was answered in the browser with made-up answers. Nobody added or removed a repository on the page against the real GitHub.

Candidates for a story:

- "Add" pressed again with the same wrong text keeps the same alert, so a screen reader probably does not say it again. Read from the code, not tried.
- No test keeps `gcTime: Infinity` of adding and removing. Without it the typed text and the reason are forgotten some minutes after the owner left the settings.
- No test covers a window that loses the focus while a removal runs (`use-entry-focus.ts`).

The median cost of the team lead over the twenty-seven stories D1 to D9c, D10 to D15c and D17 to D20 is 11.75 USD, with the review 13.38. The median of its ticks is 36.4 minutes.

## Story D16

#36, the theme and the language in the settings. Merged by the runner in #106 on 2026-12-29. Before the start the state of the connection to GitHub was split off as D16b (#104).

| What | D16 (#36) |
|---|---|
| Cost of the team lead, USD | 12.78 |
| Cost of the code reviewer, USD | 2.66 |
| Cost together, USD | 15.43 |
| Minutes from the claim to the merge | 138, of them 74 stopped |
| Minutes of model ticks, team lead | 48.5 |
| Rounds: spec review / local review / code review / fix | 1 / 2 / 2 / 1 |
| Interventions | 1 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D16 (#36) | 0.15 | 2.09 | 1.09 | 5.20 | 3.38 | 0.24 | 0.64 |

Counted separately: the work on the rule in supertool, and #105, which carried it over. No risky path was left in the pull request.

It has 70 files, 8 of them pictures, and 1,830 new lines of code and tests, counted as for D6; 1,343 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| story | The first text named an adapter `preferences`, while the lint rule forbade the browser storage everywhere. Nobody had compared the two. The implementer solved it by editing the rule in Docket, which the manifest allows with a reason. |
| role | After the text of the story had changed, the local review compared the branch with it and asked for all of the rework by itself. The second round of `implement` and of the review cost 3.22 USD. The interface and most of the tests stayed. |
| role | The code reviewer found that the new package had no `AGENTS.md`, which the root `AGENTS.md` asks for. The local review had passed it. The fix and the second review cost 1.77 USD. |
| permission | The bash guard refused a `git checkout --force --detach` in a scratch worktree. The role reported it and left the experiment out. |
| environment | The first run of `pnpm gates` for #105 failed in `writing-requests.integration.spec.ts`, "the longest text", with `write ECONNRESET`, on a busy machine. The file then passed 8 times out of 8 alone, and the second full run was green. |

After the merge the owner asked whether the script in `index.html` is needed, and kept it. Measured on the built app in Chromium, with a dark choice on a light system and 20 loads each at full speed and with a processor six times slower: with the script no first paint had the wrong theme, without it 21 of 40 had, for at most 26 ms and only as an empty background. `blocking="render"` on the module also gave none, but Vite drops the attribute in the build.

Not proven: that `index-html.test.ts` fails when the key in `apps/web/index.html` is wrong. The code reviewer concluded it from the code; the refused command above was part of the try.

Candidates for a story:

- `writing-requests.integration.spec.ts` can fail under load. A possible cause, not proven: the server refuses the request while the client still writes the long body.

The median cost of the team lead over the twenty-eight stories D1 to D9c, D10 to D16 and D17 to D20 is 11.92 USD, with the review 14.19. The median of its ticks is 37.7 minutes.

## Story D16b

#104, the settings show the state of the connection to GitHub. Merged by the runner in #108 on 2026-12-30, with the owner's `approved`. With it the settings are complete, and no story is open.

| What | D16b (#104) |
|---|---|
| Cost of the team lead, USD | 13.68 |
| Cost of the code reviewer, USD | 1.79 |
| Cost together, USD | 15.48 |
| Minutes from the claim to the merge | 72 |
| Minutes of model ticks, team lead | 39.1 |
| Rounds: spec review / local review / code review / fix | 2 / 1 / 1 / 0 |
| Interventions | 1 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D16b (#104) | 0.33 | 2.86 | 2.15 | 6.24 | 1.87 | 0.24 | 0 |

The claim was paid twice, because the story was claimed again after the owner's answer. Counted separately: the `approved` of the owner. The risky path is the gateway.

It has 83 files, 8 of them pictures, and 2,277 new lines of code and tests, counted as for D6; 1,545 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| story | The two parts of D16 cost 30.91 USD together: the theme and the language 15.43, the connection 15.48. |
| story | `B2` asked for a sentence on a page that cannot exist: the live mode does not start without a token, and the spec `operations` had said so since D4. The spec writer found it. |
| role | After the owner's answer the runner went to the review of the spec and not back to its writer, although the answer asked for a correction. So the first of two rounds was spent on what the owner had already said. A finding for supertool. |
| role | The first spec review also found that a repository added and removed again within a minute would leave an old state of the connection on the page. The spec now covers it. |
| role | The integration tests came after the code. With seven deliberate defects 15 of the 22 tests of the live connection failed; the others were never seen failing, among them the one that `permissions` decides nothing. |
| permission | A compound read command of the spec reviewer was refused. It read the rest with separate commands and named the two files it had not read. |

Not proven: nobody tried the check with a real fine-grained token, also not that `GET /user` needs no right for it.

Candidates for a story:

- Adding or removing a repository can start two checks of GitHub, each with 13 requests for three repositories: the page asks again for the old list too, and the API goes on with a check whose request was closed.
- A live answer with neither a login nor a failure code would be shown as demo data (`ConnectionDetails.tsx`). The API cannot send it today.

The median cost of the team lead over the twenty-nine stories D1 to D9c, D10 to D16b and D17 to D20 is 12.08 USD, with the review 14.99. The median of its ticks is 39.0 minutes.

## Story D21

#112, a page says that the API answered with an error. Merged by the runner in #113 on 2027-01-02. It comes from the first candidate of D11 and makes the first day with the live mode easier to read.

| What | D21 (#112) |
|---|---|
| Cost of the team lead, USD | 10.65 |
| Cost of the code reviewer, USD | 2.17 |
| Cost together, USD | 12.81 |
| Minutes from the claim to the merge | 44 |
| Minutes of model ticks, team lead | 36.9 |
| Rounds: spec review / local review / code review / fix | 1 / 1 / 1 / 0 |
| Interventions | 0 |

| Story | claim | spec | spec-review | implement | review | pr | fix |
|---|---|---|---|---|---|---|---|
| D21 (#112) | 0.22 | 2.43 | 1.26 | 4.53 | 2.00 | 0.21 | 0 |

No risky path, so no `approved`. It has 97 files and 1,603 new lines of code and tests, counted as for D6; 1,033 of them are tests.

What it showed:

| Category | Finding |
|---|---|
| story | The scope named ten places that show the same sentence. Every review passed in the first round, without a must-fix finding. |
| story | The text asked to tell the cases apart in one place. That is now the adapter, and the sentences are in one component of `entities`. |
| role | The implementer says that in `entities`, `features` and `surfaces` much of the code was written before its tests. Run against the old code the changed tests failed, some of them only because a type or an export had changed. |
| role | The two new browser tests were never seen failing on the old code. |

Not proven: nobody has seen these sentences in the live mode. An error answer that breaks off is shown as "The API does not answer", although its status is known; the spec says so on purpose.

Candidates for a story:

- The adapter checks only the top level of an answer, so a malformed entry in a list could still break a screen.
- `SENTENCE_SEPARATOR` is declared in six components.

The median cost of the team lead over the thirty stories D1 to D9c, D10 to D16b and D17 to D21 is 11.91 USD, with the review 14.19. The median of its ticks is 38.0 minutes.

## Carried over with changes

What had to be edited in a file taken from supertool while the skeleton was built, and why.

| Date | Part | What was changed | Why |
|---|---|---|---|
| 2026-12-24 | All files | The scope `@supertool/` is `@docket/`, `SUPERTOOL_*` variables are `DOCKET_*`, and the names of the lock, the stamp and the containers follow. Taken from commit `63835442`. | Another project on the same machine. |
| 2026-12-24 | Lint contour: Next.js | Removed `next-boundaries/*` and `configs/next.json`; the Next entries left `base.json`. | Docket has no Next.js. |
| 2026-12-24 | Lint contour: router | Added `router-boundaries/allowed-places` with a test and four fixtures: TanStack Router only where the route files and the shell are. | The same border that `next-boundaries` holds in supertool. |
| 2026-12-24 | Lint contour: `segment-imports` | The lists name use-intl and TanStack Query instead of the Next modules. | Another stack. |
| 2026-12-24 | Lint contour: `no-state-no-transport` | A surface may import from an `api` segment. | TanStack Query is the home of server data in Docket, not a server component. |
| 2026-12-24 | Lint contour: `package-map`, `shared-subpaths` | An app may import `@docket/ui`, but only `src/styles`. | The Vite entry loads the global style sheet; in supertool the shell does. |
| 2026-12-24 | Lint contour: lists | `architecture-limits.json` is `{}` and `countPropertyList` is empty. `money-tracker` stays only as an example in fixtures. | Docket starts without exceptions. |
| 2026-12-24 | Lint contour: left as it is | `auth-sdk`, `money-string`, `cookies`, `ui-vendors` and `frontend-location` guard nothing in Docket yet. Some messages still point to documents of supertool (`T-…`, `§…`). | A smaller difference is easier to update. The messages are a finding for supertool. |
| 2026-12-24 | Lint contour: `base-limits.mjs` | A base commit without `packages/lint-config` counts as a base with no limits, and every limit then counts as raised. | The CI of the first pull request failed: the script knew only a base that has the contour. A finding for supertool: any new project meets it. |
| 2026-12-24 | `e2e-run.mjs` | Ports 4000, 4001, 5443, 4200; the build gets only `DATABASE_URL`. | The ports and the environment are written in the script, not in a config. |
| 2026-12-24 | `changed-areas.mjs`, `turbo.json` | Without the path of the theme switcher. | No such file. |
| 2026-12-24 | `check-pinned-versions.mjs` | Without the check of Dockerfiles. | No Dockerfile yet. |
| 2026-12-24 | `run-gates.mjs`, `scripts/ops` tests | One gate more, `setup:check`; the tests of `scripts/setup` run with those of `scripts/ops`. | New here. |
| 2026-12-24 | `check-i18n-parity.mjs` | Compares only the locale list; no labels of a language switcher. | No switcher yet. |
| 2026-12-24 | `check-ai-setup.mjs`, budget | A shorter exception list; its own size budget. | The list names paths of supertool in the code. |
| 2026-12-24 | CI, Dependabot, PR template | One variable in the environment, read-only permissions, no Docker section, a web-stack group, its own template. | Another stack; card numbers of supertool say nothing here. |
| 2026-12-24 | Skills, rules, commands left out | `feature-slice`, `slice-migration`, `vercel-composition-patterns`, `grill-me`, `next-navigation.md`, the command `fix-issue`. | Next.js, a migration that Docket does not have, or not in the transfer table. |
| 2026-12-24 | `packages/shared/lib` | Not created. | No story needs it yet; a package is created by its first story. |
| 2026-12-24 | `scripts/afk` | Nothing, except the own `repository.test.mjs`. Taken from `b447673f` (S1b). | As planned. |
| 2026-12-24 | afk needs a root `.env.example` | `afk:comment` reads this file before every post and fails without it. Docket keeps its variables in `apps/api/.env.example`, so the root file has no variables, only a comment. | The path is fixed in `redact.mjs`. A finding for supertool: the path belongs into the config, or a missing file means no names. |
| 2026-12-24 | The guard against `.env*` | The owner creates the root `.env.example` by hand: `guard-bash.mjs` stops an agent from writing any `.env*` file, examples included. | The rule is right for secrets, but a story that adds a variable (D4) will meet it too. |
| 2026-12-24 | `.claude/settings.json` | `curl` only to ports 4000 and 4001; without Notion and compose; the stamp name. | The live mode on 4100 will be able to approve. The rule matches a prefix, so it stops accidents, not intent. |
| 2026-12-24 | `afk.config.json` | Prefix `DOCKET-` and the risky paths of the bootstrap plan. | D2 builds the gateway, so its pull request waits for `approved`, although the story table said no. |
| 2026-12-24 | Manifest | `setup-manifest.json`, `pnpm setup:check` (a gate and a CI step), `pnpm setup:pull --from <checkout>`. | 630 files are locked, 49 are edited and listed with a reason. |
| 2026-12-24 | All roles | `TOOLS-<n>/` is `DOCKET-<n>/`, `@supertool/` is `@docket/`. `afk-preamble` and `afk-team-lead` have no other change. | Names of the project. |
| 2026-12-24 | `afk-implementer`: knowledge delta | The documents to update are those of `docs/ai/project-profile.md`, "Documents". | It named `target-architecture.md` and `docs/modernization/decisions.md`. |
| 2026-12-24 | `afk-implementer`: merge conflict | The generators and the steps for Drizzle migrations moved to the profile. The command for visual baselines is gone. | Facts of the project; Docket has no baselines. |
| 2026-12-24 | `afk-reviewer`: visual QA | Ports and the start of the app come from the profile. The sign-in as the seeded operator is gone. | It named 3000 and 3001; Docket has no sign-in. |
| 2026-12-24 | `afk-spec-writer`: sources | It reads the documents the story links to, not PRD files or cards. | Neither exists here. |
| 2026-12-24 | `afk-spec-writer`: capability | The list is in `docs/architecture.md`, "Capabilities". | It named `target-architecture.md`. |
| 2026-12-24 | `afk-spec-writer`, `afk-spec-reviewer`: slice migration | The step and its check are gone, "or card" too. | Docket has nothing to migrate and no cards. |
| 2026-12-24 | `afk-code-reviewer`: rules | Reads `docs/architecture.md` as the target; the examples of `[review]` and `[ci]` rules are those of Docket; the heading is "Hard rules". | It repeated the hard rules of supertool: money strings, reference repositories. |
| 2026-12-24 | `afk-code-reviewer`: requirements | The source is the issue only. | It looked for a card first. |
| 2026-12-24 | `afk-code-reviewer`: knowledge delta, not reviewed, example | `docs/architecture.md` and `docs/decisions.md`; without `docs/history/**`; the example of a missing file is `packages/shared/ui/AGENTS.md`. | Files that do not exist here. |
| 2026-12-24 | `phase-rules.md` | `docs/architecture.md` before a new dependency; "Where to look next" instead of "pattern authority". | The file and the section have other names. |
| 2026-12-24 | `create-pr`, `review-comments` | No cards and no CodeRabbit; other examples. | Not used here. |
| 2026-12-24 | `docs/sdd/spec.md` | The place of the decisions and the architecture, port 4000, the example of the risky paths, no capability has a file yet (this sentence is gone since #11). The decisions `T-…` are linked in supertool. | Bound lines. Section 2 still names `docs/product/prds/` and `pnpm afk:inbox`: they are planned parts of afk. |
| 2026-12-24 | `.claude/rules` | `react`, `i18n` and `styles` rewritten, one line of `javascript`. | Next.js, next-intl and the tokens of supertool. |
| 2026-12-25 | afk update: all files | From `b447673f` to `a8e9e07a`: 74 files taken as they are, one removed, 16 edited files merged by hand, two of them without a change. New in the manifest: the tests of `base.json`, of the `commit-msg` hook and of `playwright-cli`, the fixtures of `component-fc-type`. | A tick no longer sees the personal settings, plugins, MCP servers and memory of the machine; the guard has fewer holes; e2e runs in the pull request. |
| 2026-12-25 | afk update: not taken | The rules `openapi-enum-name`, `process-env` and `no-dto-jsdoc` of `api-boundaries`, neither their files nor the registration. Also the tests `ci-workflow` and `job-inputs`, and the jobs that split the API tests and the stories. | The rules change the code of the API: a candidate for a story. The CI of Docket has no such jobs. |
| 2026-12-25 | `changed-areas.mjs` | The path map of Docket stays. New: a change of root scripts that CI does not run starts the code jobs, but not e2e. | The map names the paths of Docket; `pre-push.mjs` and afk need the new functions. |
| 2026-12-25 | `e2e-run.test.mjs` | An own file with the tests that were in `pre-push.test.mjs`. | supertool moved them out of that file, and its new file tests options that Docket does not have. |
| 2026-12-25 | `afk.config.json` | `envExamplePaths` is `apps/api/.env.example`; `.mcp.json` is a risky path. | afk no longer needs the root `.env.example`. The finding of 2026-12-24 is closed. The file stays until the owner removes it. |
| 2026-12-25 | `playwright-cli` | `pnpm playwright-cli` runs the CLI of the pinned Playwright. | Closes the finding of the trial story: the command was not installed. |
| 2026-12-26 | `.claude/rules/javascript.md` | A comment may give a reason, a limit, the meaning of a value or a guarantee; one that says what the code does stays forbidden. | The owner decided it ([D-06](decisions.md)); supertool still forbids every comment. |
| 2026-12-29 | Lint contour: `web-storage` | Nothing: the rule, its test and two new fixtures are those of supertool at `8a3f4d9c`, taken without a `setup:pull`. The `commit` in `setup-manifest.json` stays the one of the last pull. | #36 needs the browser storage, and the old rule forbade it everywhere ([decisions](decisions.md), D-07). |

## Stack notes

- `pnpm-workspace.yaml` lists versions in `minimumReleaseAgeExclude`: they were younger than the age pnpm asks for on the day of the skeleton. Remove an entry when its version is old enough.
- Vite 8 names `sass ^1.70.0` as its peer and the repository uses sass 2: a warning on install, the same as in supertool.
- The API and the client package compile with TypeScript 6, because the NestJS build and the client generator do not run on 7.
