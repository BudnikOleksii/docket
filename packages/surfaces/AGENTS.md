# packages/surfaces

`@docket/surfaces`: one slice per screen, today `queue`. Segments are `ui` and `lib` only.

- A surface gets its ports as props and passes them to the query options of an entity. It never calls a port and never reads a context of ports.
- `src/queue/lib/`: pure functions about days, the age of the data, the time an item waits and the state of the repositories; the time and the time zone are parameters.
- `src/queue/ui/`: `QueueScreen` with the top bar, the cards of what waits, the days and the states; namespace `queue`.
- `test/render-queue.tsx` renders with the real messages and builds answers. The tests run on fake timers: move the time with `advanceTime` and click with `fireEvent`, because `user-event` waits for a real timer.
