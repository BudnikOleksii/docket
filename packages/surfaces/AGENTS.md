# packages/surfaces

`@docket/surfaces`: one slice per screen, today `queue` and `item`. Segments are `ui` and `lib` only.

- A surface gets its ports as props and passes them to the query options of an entity. It never calls a port and never reads a context of ports. A link to another screen is a component in its props. What two slices need goes to `@docket/entities` or `@docket/ui`, and what the user can do to `@docket/features`.
- `src/queue/lib/`: pure functions about days and the state of the repositories; the time and the time zone are parameters.
- `src/queue/lib/open-days.ts`: the days whose quiet line is open. The route of the queue keeps them for the life of the tab, because the screen goes away when a page opens.
- `src/queue/ui/`: `QueueScreen` with the cards of what waits, the days and the states; namespace `queue`.
- After an approval the route passes `approval` to `QueueScreen`: it shows the message of the feature, and `use-approval-focus.ts` moves the focus once.
- `src/item/ui/`: `ItemScreen`; namespace `itemPage`. `ItemApproval` of `@docket/features` stands around the content with the address as its `key`, because it remembers which commit was shown. `ItemContent` chooses the page by the state. An open pull request has a head, its risky files in groups, and the requirements of its story. `StoryReview` stands on the page twice, above and below the risky lines, and decides itself what belongs to its place. A merged one is `MergedContent`, where each part stands because of a reason. An open issue is `OpenIssueContent`: its open deviations and the comment of the agent, or that Docket found neither. `AgentComment` also stands on the page of an open pull request, above everything but the head; the API decides when there is one.
- The name and the number of the address can have a hidden character too. The page shows them through `MarkedText`; the title of the tab takes them from `src/item/ui/get-shown-address.ts`. The API is asked with the raw values.
- `test/render-screen.tsx` renders with the real messages; `prepare-queue.ts` and `prepare-item.ts` build the answers; `ItemLink.tsx` stands for the link of the app, and `open-item.tsx` opens the page of an answer. The tests run on fake timers: move the time with `advanceTime` and click with `fireEvent`, because `user-event` waits for a real timer.
