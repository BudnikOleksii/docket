# Design

## Parts

| Part | Place |
|---|---|
| `createIssue({ owner, repo, number, itemKey, title, body })`: a number or an `IssueRefusalDto` | port `BackendApi`, adapter; the writing header, 60 seconds like an approval. A success without a number and a refusal without a known `code` or `issueState` reject |
| Text of a new issue, state of the form, message of an attempt, address of an issue | `issue-create/lib` |
| The request, by the example of `item-mark-seen/api/send-mark.ts` | `issue-create/api` |
| Button or link with its alert, dialog, hook `useIssues` for the page | `issue-create/ui`, namespace `issueCreate` |
| `TextInput` (one line; label, note and `readOnly` as in `Textarea`) | `@docket/ui` |
| The number in the stored answers | `applyMark` and `markItem` of `@docket/entities` |

- `ItemDecision` calls `useIssues` and renders the dialog. It does not stand in the question, because a refusal is followed by a new answer that can take the question away, and the dialog has to stay. What the dialog needs (item key, address of the pull request, first text) is taken when it opens.
- `Questions` puts the button after the text; for the whole pull request it stands in the panel after `ItemMarkPanel`. A slice may not import another one, so the surface puts them together. The panel is there when there is a mark, a message, "Issue" or the link.
- The button of a question takes its name through `aria-labelledby` from itself and the text of the question, so a hidden character is a mark there too.
- Addresses come from the one of the pull request: `new URL('../issues/232', url)` and `../issues`.

## The first text

`Pull request #196, merge commit <full SHA>`, then for a question an empty line and `> ` with its raw Markdown. GitHub makes links of both, so the SHA has no backticks. The text is no message: it is content for a repository in English, not a part of the interface, and stands once in `lib`. The API gives a question as one line. The line before it also keeps a question from standing at the start, where a marker would be refused.

## Attempts

- An attempt lives in the mutation cache, not in the page: key with the address in lower case and the item key, `networkMode: 'always'`, no retry, `gcTime` without an end. So a page that was opened again knows a running attempt and what became of it. That matters here, because after a lost "not known" the owner would create a second issue. Before sending, ask the cache for a running one, as `getPendingMark` does.
- Title and text of the dialog: what was typed on this page, else what the last attempt without a success sent, else the first text. Typed texts are state of the page; no store in the route.
- After a confirmation, also when the page is gone: `applyMark` with `isSeen: true` and the new number. `issueNumber` goes to the question, or with the key `row` to the item. No overlay as for a tick: nothing is shown before the confirmation.
- After everything else `askAgainAfterMark`.
- The dialog is open while it was opened and its last attempt is not a success. This is derived. Closing it in an effect would show "There is an issue already." for a moment, because the stored answer has the number first.

## What the dialog says

The first that fits; nothing while an attempt runs:

| When | Text | "Create issue" |
|---|---|---|
| the stored answer has a number for this key, or `ISSUE_EXISTS` | there is one already, link to it | gone |
| `NOT_STORED` | created, number not kept, link to it | gone, because the next request would create a second one |
| `NOT_CREATED` | the reason, not created | there |
| anything else | the reason, not known, link to the issues | there: after looking it is a new decision of the owner |

The reason is the sentence for `gitHubFailureCode`, "The pull request has changed." for the five refusals of a mark, and "The API does not answer." without a readable answer.

## Focus

The native dialog gives the focus back only to an element that is still there. As in `useAlertFocus` of `use-item-marks.ts`, an effect after each render looks whether the dialog is closed, its button is gone and `body` has the focus. Then the link of the same key gets it, else `main` (`tabindex="-1"`, no ring, because it is no control).
