# Design

## Two kinds of change

| | Shown | Why |
|---|---|---|
| A tick on the page | at once | behaviour 4 |
| "Seen", "Bring back" | after the API confirmed | a row that leaves and returns would move the queue and the focus twice; the API answers in milliseconds, because it does not ask GitHub |

## A tick is an overlay, not a changed answer

The stored answers of the API change only after a confirmation. What the page shows is the stored answer with the marks that are still pending in the mutation cache laid over it, the newest one of each question on top. So a failure needs no rollback, a refresh cannot undo a pending tick, and one failure does not touch another tick. Keeping a snapshot of the old answer in `onMutate` would break in the third case.

- One mutation for one mark: key with the address (lower case) and the item key, `scope` with the same id so that changes of one question run in order and different questions in parallel, `networkMode: 'always'`, no retry.
- After a confirmation, also when the page is gone, in this order: cancel the running requests of the queue and of the item, change the stored answers, invalidate them. Nothing may be awaited between the change and the invalidation: a cancelled request puts back the state from before it began.
- After a failure only invalidate.
- The failed changes are state of the open page, per question, with the wanted value. The alert is derived: a failure counts only when no newer change of the same question was made, and then while its question is gone from the answer or differs from the wanted value. Without the first condition a failed `PUT` would leave an alert after a `DELETE` that succeeded. No "Try again": the checkbox is that.

## Where the message of a mark is kept

A refusal is followed by a new answer, which can take away the button, the row or the reason for the panel. So no button and no row keeps its own message.

| Screen | Kept in | Shown in |
|---|---|---|
| Page | `ItemDecision`, which stays while the address is the same | the panel, before the progress or the button |
| Queue | `QueueScreen`, by the address in lower case | a slot for the message in `QueueRow` and `QuietPullRequest`, apart from the slot for the button |

- `HAS_QUESTIONS`: the panel changes from "Seen" to the progress, the row from the button to "0 / n"; the message stays in both.
- `NOT_A_ROW`: the pull request is quiet now. The panel stands for the message alone, and the entry of the quiet line has it. `Disclosure` keeps its state to itself today, so it needs a way to be opened from outside; `openDays` has to learn it too.
- `KEY_NOT_KNOWN` can do the same to the page: the question is gone, perhaps with the last reason.
- `ITEM_NOT_KNOWN`, and the new answer does not know the pull request either: the page is the one of an unknown item, and the panel stands for the message alone, as with `NOT_A_ROW`. `ItemDecision` is still there, so nothing more is needed. The queue has no place left for a message and shows none.
- A refused mark of a whole row keeps its message until the button is pressed again or the screen goes. For "Bring back" with `NOT_A_ROW` the new answer looks as wanted (`isSeen: false`), so comparing would hide the refusal. After no answer the comparison is right: the mark can have been saved.
- The focus moves only when the new answer is there, the control is gone and nothing has the focus. On the page it goes to the message (`tabindex="-1"`), because the panel is always in view and the heading may not be.

## Changing the stored answers

In the `api` segment of `item` in `@docket/entities`, next to `leave-queue.ts`; the rules that need no cache are pure functions in `lib`.

- **Item:** `isTicked` of the question; `isSeen` when each question is ticked, or the mark of a row without questions. "Bring back" clears all. Find the stored items by address without regard to case: the queue has the names of the API, the page those of the address.
- **Queue, every time zone:** `tickedCount` of the row from the changed item. A seen row goes from `rowList` to `quietList` of the same day, without its reasons, with `isSeen: true`, by number as the API sorts. `mergedCount` stays.
- **A row that comes back** is not built in the browser: the quiet entry has no reasons, and the order of the rows is a rule of the API. Invalidate the queue with `refetchType: 'all'`, so that it is also asked for from the page of the item, and keep "Bring back" running until this answer is there. When the data is older than a minute the API may read GitHub first and take up to 8 seconds.

## Focus and place

One hook in `surfaces/queue/ui` for every way in which a row can go: it remembers by the focus events which row or quiet entry has the focus, and after a change of the days, when that place is gone and nothing has the focus, it moves it. When the row or the entry is still there and only its button is gone, the place is its own title. A blur of an element that is still in the page clears the memory. `use-decision-focus.ts` stays for the cards.

- `focus({ preventScroll: true })`, then `scrollIntoView({ block: 'nearest' })`, which does nothing when the place is in view. The top bar is sticky, so the titles and the quiet line need a `scroll-margin-top` for it.
- Keep rows and quiet entries keyed by their address, so that nothing above is drawn anew. Do not set the scroll position by hand.
- **Double click:** the second click of a double click must not mark a row and must not bring one back (owner comment C2, which replaces the rule of C1). It could, because the API confirms within milliseconds: in the queue "Seen" of the next row moves under the pointer, and on the page "Bring back" takes the place of "Seen" and the other way round. After "Bring back" in the quiet line the content moves too; what is then under the pointer depends on the heights. So `SeenButton` ignores a click with `event.detail > 1` in both directions, on both screens; a click from the keyboard has 0. This guard is enough: there is no handler around the list, and anything else that the second click hits reacts as to any click, so the quiet line may open or close and a title may open its page. The checkbox has no such guard: nothing takes its place, and two clicks are a tick and its way back.
- **Proof of it:** `dblclick()` alone can be green without the guard, because its second click can come before the API has answered and hit the disabled button. So the tests also send the second click after the confirmation: `fireEvent.click(button, { detail: 2 })` in jsdom, and in e2e `mouse.click()`, wait for the result, then `mouse.down({ clickCount: 2 })` and `mouse.up({ clickCount: 2 })` at the same place. In e2e this proves the guard for "Seen" in the queue and for both buttons on the page. After "Bring back" of #226 the same place is not the button of #228, so for the quiet line the proof is the `QueueScreen` test, which clicks that button directly.

## Parts

| Part | Place |
|---|---|
| `markSeen`, `unmarkSeen` with `{ owner, repo, number, itemKey }`; nothing or a refusal | port `BackendApi`, adapter; `{}` as the body, the writing header, 10 seconds |
| Mutation, overlay, `SeenButton` for both directions, the panel of the page | new slice `item-mark-seen` in `@docket/features`, namespace `itemMarkSeen` |
| Progress "2 / 10", the word "Seen", a slot for the button and one for the message | `QueueRow`, `QuietPullRequest` in `@docket/entities`; the surface puts the button in |
| `Checkbox` | `@docket/ui`: a native `input`, name through `aria-labelledby` |

- The panel of a merged pull request is the `otherAction` of the `DecisionPanel` that already stands around the page: progress or button, the message, and from 1024 px on the explanation, one text for progress and one for "Seen", none for "Bring back". Without a reason and without a message there is no panel.
- The name of a checkbox is its question, not "Line 1 is fine" as in the mockup. The question is no `label`, because it can have links and its text should stay selectable.
- The panel hides what gets the focus behind the bar unless it has a scroll margin: `.content :where(a, button, [tabindex])` in `DecisionPanel.module.scss` needs `input` too.

## e2e: a database for each test that marks

A mark is in the database, and `own-api.ts` gives a test its own API but the database of all. During the test every other one, the pictures included, would see its marks, and a cleanup at the end would not help. So the fixture also creates a database for the test on the same PostgreSQL (`docket_e2e_<parallelIndex>`, dropped with `FORCE` before and after) and gives its address to its API, which applies the migrations at its start. It needs `pg` and `@types/pg` from the catalog in `apps/e2e`; both are in the repository already.
