# Design

## Where the parts are

| Part | Place |
|---|---|
| `approveItem({ owner, repo, number, headSha })` | port `BackendApi`, adapter `backend-api` |
| Mutation and what it does to the stored answers | new package `@docket/features`, slice `item-approve`, segment `api` |
| Which state the button has | the same slice, `lib`: a pure function with plain inputs (strings, booleans, codes of `@docket/config`), because `lib` may import only `@docket/core/src/primitives` and `@docket/config`; `ui` takes them out of the answer |
| Button, notice and alert, with the texts | the same slice, `ui`; namespace `itemApprove` |
| `DecisionPanel`: column or bar, no text | `@docket/ui` |
| Message after a success: `ApprovedMessage`, with its text | the same slice, `ui`; namespace `itemApprove`. Storybook may not import a surface, so its story needs it here |
| Place of the message and the focus in the queue | `surfaces/queue`: `QueueScreen` renders `ApprovedMessage` below the heading |
| Opening the queue | the route in `apps/web`, through a callback prop, because a surface may not use the router |

A refusal is an answer of the port, like `ITEM_NOT_KNOWN` of `fetchItem`: `approveItem` returns `ApprovalResponseDto | ApprovalRefusalDto` and rejects only when there is no readable answer. Each rejection means "not known whether the label is set", also a 500 or 403: a wrong "nothing happened" is the worse mistake.

## Time limit

60 seconds for this call only; the others keep 10. A normal approval is about fifteen requests to GitHub, each far below its limit of 5 seconds, and the first one that reaches the limit ends it. The limit stops only the waiting of the browser, never the approval in the API. A second attempt is safe: the API runs approvals of one pull request one after the other.

## The mutation

- It has a key with owner, name and number, and the state is read from the mutation cache (`useMutationState`), not from the hook that sent it. So a page that was opened again knows the running attempt. A second click in the same tick is stopped by asking the cache before sending, not by the rendered state.
- `networkMode: 'always'` as in `refresh-options.ts`, otherwise it would wait for a network that the local API does not need. No retry.
- What must happen even after the page went away belongs to the options of `useMutation`; callbacks of `mutate` do not run after an unmount. A page opens the queue when the attempt ends while it is mounted, not when it finds an old success.

After a success, before the queue opens:

1. note the card that follows the approved one in the stored queue, if there is one;
2. cancel running requests for the queue, take the card out of the stored answers, and mark them as old, so that the queue asks again. This is no optimistic update: GitHub has confirmed, and the API guarantees that its next answer has no such card;
3. remove the stored answer of the item once its page is gone, so that "back" does not show the old button.

After anything else: mark the item as old, so that the page asks again.

The message and the noted card are for one opening of the queue. `apps/web` holds them in memory like `openDays`; in the history of the browser they would come back with "back" and a reload. The effect that consumes them has to survive the double run of `StrictMode`. The scroll restoration would lead to the old place of the queue; after an approval the queue starts at its top. So each approval gives its place a new random name. The router keeps the places over a reload, so the name must not come again as a count in memory would, and it has to outlive the reload: it is in the state of each entry of the history, because web storage has no port (`adapter-boundaries/web-storage`).

## Two commits

The page refreshes once a minute, so its head can change under the reader without any click. Two things are kept apart:

- **the read commit**: the SHA of the last attempt refused with `HEAD_MOVED`, else the first head that this page showed with "approval needed". Only a SHA is kept as state, never an answer. It starts new for another item, so the screen gets a key of the address;
- **the newest commit**: the head of the answer when it differs from the read one, else the SHA of the refusal.

The API may answer with its stored reading for up to a minute after `HEAD_MOVED`. Until its answer has the new head, the page shows the lines of the old one, so the button stays disabled whatever the review says.

| First that fits | Button |
|---|---|
| an attempt runs | disabled, "Approving commit …" |
| the answer is not an open pull request (merged, or `ITEM_NOT_KNOWN`) | none, and no notice or alert either |
| the answer has no "approval needed", and the head has not moved or its review has passed | none |
| the repository has a failure | disabled, "Approving waits for GitHub" |
| the head moved, and the answer does not have the new one or does not need approval | disabled, new commit, "Wait for the review" |
| otherwise | "Approve commit …" with the head of the answer |

The first row is before the second one on purpose: a running attempt keeps its button until it ends, also when a refresh brings the merged pull request in between. The page that then follows has none. The other rows are only for an open pull request.

A push that puts the old commit back after `HEAD_MOVED` keeps the button disabled until the page is loaded again. This is rare and safe.

The comparison is `<repository>/compare/<read>..<new>` with **two** dots: three dots would compare the new commit with the common ancestor, which is not the difference after a force-push.

## Texts

The name of the label comes from the config of each repository and the API does not send it, so the texts say "approval label" and not `approved`.

Every failure of the repository disables the button, not only `GITHUB_NOT_ANSWERING`: the data is old then and the approval needs the same requests. The notice above the page says which failure it is.

## Disabled with the focus

A native `disabled` takes the focus from the button that was just pressed, and a keyboard user starts at the top again. So these states use `aria-disabled`, and the component `Button` ignores the click.

## Focus in the queue

Nothing in the queue can take the focus from outside today. React passes `ref` as a normal prop, so:

- `ItemLinkProps` (`packages/entities/src/item/ui/item-link-props.ts`) gets an optional `ref` to the anchor, and `ItemLink` of `apps/web/src/navigation` hands it to the `Link` of the router;
- `WaitingCard` gets an optional `titleRef` and hands it to its `ItemLink`; `QueueContent` and `WaitingList` pass it to the one card;
- `Typography` accepts `ref`, and the `h1` of `WaitingHeading` gets it with `tabIndex={-1}`.

## e2e with an approval

An approval on recorded data stays in the memory of the API until it ends. In the shared API of the suite it would break every spec that counts on #229, and it works only once. So each approving test gets its own API process (the same build, the same database, another port) and sends the requests of `/api` of its page there. The process ends with the test.

- **Port:** `4300 + testInfo.parallelIndex`. The suite is `fullyParallel`, and two workers that run at the same time never have the same index. This stays clear of 4000, 4001, 4100, 4200 and 5443. The fixture waits for `/api/health` of the process, and for its end before the next test takes the port.
- **Origin:** the forwarded request keeps the method, the body and the headers of the page, `Origin: http://localhost:4000` included. The API answers a write without it with 403, and with recorded data it accepts this origin on every port.

No route or variable for tests is added to the API.
