# Story texts

Each file is the body of one GitHub issue: the first line is the title, the rest is the body. An issue of Docket gets the labels `story` and `ready`, or `blocked` and a line `Blocked by #…`.

S1 is merged (#252, 2026-12-24).

**S1, S1b and S2 never get `ready`.** They change the code that runs the team lead, and in supertool that is not work for the team lead (the owner's rule in DEBT-10, 2026-12-21). A worker of an interactive session does them.

| File | Repository | Needs | Risky path |
|---|---|---|---|
| [s1-afk-scripts-project-values.md](s1-afk-scripts-project-values.md) | supertool | | yes |
| [s1b-afk-tests-own-config.md](s1b-afk-tests-own-config.md) | supertool | S1 | yes |
| [s2-project-profile.md](s2-project-profile.md) | supertool | S1 | yes |
| [d1-ui-foundation.md](d1-ui-foundation.md) | docket | the skeleton | no |
| [d2-merged-list-api.md](d2-merged-list-api.md) | docket | the skeleton | yes, the GitHub gateway |
| [d3-queue-screen.md](d3-queue-screen.md) | docket | D1, D2 | no |
| [d4-live-github-reading.md](d4-live-github-reading.md) | docket | D2 | yes, a migration |
| [d5-waiting-items.md](d5-waiting-items.md) | docket | D3, D4 | no |

## Phase 5: decisions

Written on 2026-12-25, after the [first conclusion](../setup-conclusion.md). They are cut smaller than D1 to D5 on purpose, so that the cost can be compared.

D6 still became the largest story so far ([setup log](../setup-log.md#story-d6)). After it D7 and D8 were split into the API and the page (D7b, D8b), D9 into the API, a component (D9b) and the page (D9c), and D17 was added from the findings of its review. D18 comes from the findings of D17, and D19 from those of D18. D20 comes from the findings of D10, and D21 from those of D11. After D12 cost more than 30 USD, D13 was split into the API and the page (D13b). After the page of D13b cost as much, D14 was split into the API and the dialog (D14b), and D15 into the API, the page (D15b) and adding and removing (D15c). D16 was split into the theme and the language, and the state of the connection (D16b).

| File | Needs | Writes to GitHub | Risky path |
|---|---|---|---|
| [d6-pull-request-page.md](d6-pull-request-page.md) | | no | yes, the gateway |
| [d7-story-items.md](d7-story-items.md) | D6 | no | no |
| [d7b-story-items-page.md](d7b-story-items-page.md) | D7 | no | no |
| [d8-merged-page.md](d8-merged-page.md) | D6 | no | yes, the gateway |
| [d8b-merged-page.md](d8b-merged-page.md) | D8 | no | no |
| [d9-stopped-story-api.md](d9-stopped-story-api.md) | D7b, D8b | no | yes, the gateway |
| [d9b-markdown-text.md](d9b-markdown-text.md) | D8b | no | no |
| [d9c-stopped-story-page.md](d9c-stopped-story-page.md) | D9, D9b | no | no |
| [d10-approve-api.md](d10-approve-api.md) | D6 | **yes, the first one** | yes |
| [d11-approve-button.md](d11-approve-button.md) | D7b, D10, D18 | through D10 | no |
| [d12-answer.md](d12-answer.md) | D9c, D11 | yes | yes |
| [d13-seen.md](d13-seen.md) | D8b, D10 | no | yes, a migration |
| [d13b-seen-page.md](d13b-seen-page.md) | D13 | no | no |
| [d14-issue-from-question.md](d14-issue-from-question.md) | D12, D13b | yes | yes |
| [d14b-issue-dialog.md](d14b-issue-dialog.md) | D14 | through D14 | no |
| [d15-settings-repositories.md](d15-settings-repositories.md) | D10 | no | yes, the gateway |
| [d15b-settings-page.md](d15b-settings-page.md) | D15 | no | no |
| [d15c-manage-repositories.md](d15c-manage-repositories.md) | D15b | no | no |
| [d16-settings-preferences.md](d16-settings-preferences.md) | D15, D15b | no | no |
| [d16b-github-connection.md](d16b-github-connection.md) | D16 | no | yes, the gateway |
| [d17-honest-diff.md](d17-honest-diff.md) | D6 | no | no |
| [d18-hidden-characters-in-texts.md](d18-hidden-characters-in-texts.md) | D9c, D17 | no | no |
| [d19-unseen-parts-of-a-report.md](d19-unseen-parts-of-a-report.md) | D18 | no | no |
| [d20-live-stop-time.md](d20-live-stop-time.md) | D12 | no | no |
| [d21-api-errors.md](d21-api-errors.md) | D16b | no | no |

After D9c every page can be read in Docket. After D12 the owner can decide there.

**The owner does two things before the first real decision through Docket**, and no story waits for them: the token gets write access to Issues and Pull requests, and supertool narrows its `curl` permission ([open questions](../open-questions.md#open)).

**Not in these stories:** rows older than seven days that nobody has seen; reviews or summaries by a model.
