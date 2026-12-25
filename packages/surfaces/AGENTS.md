# packages/surfaces

`@docket/surfaces`: one slice per screen, today `queue` and `item`. Segments are `ui` and `lib` only.

- A surface gets its ports as props and passes them to the query options of an entity. It never calls a port and never reads a context of ports. A link to another screen is a component in its props. What two slices need goes to `@docket/entities` or `@docket/ui`.
- `src/queue/lib/`: pure functions about days and the state of the repositories; the time and the time zone are parameters.
- `src/queue/ui/`: `QueueScreen` with the cards of what waits, the days and the states; namespace `queue`.
- `src/item/ui/`: `ItemScreen` with the head of a pull request, its risky files in groups, the requirements of its story and the states; namespace `itemPage`. `StoryReview` stands on the page twice, above and below the risky lines, and decides itself what belongs to its place.
- `test/render-screen.tsx` renders with the real messages; `prepare-queue.ts` and `prepare-item.ts` build the answers. The tests run on fake timers: move the time with `advanceTime` and click with `fireEvent`, because `user-event` waits for a real timer.
