# Design

## The answer

```
{ repositoryList: [{ owner, name, readAt }], dayList: [ …unchanged ] }
```

`readAt` comes from the gateway: `RepositoryMerges` gets the field, and the fixture gateway fills it with `RECORDED_AT`. Taking `getNow()` in the queue service would be right only for the recorded files; stored data of #6 is older than "now". This touches `apps/api/src/modules/github/**`, a risky path, so the PR needs `approved`.

## Packages

Each new package follows `packages/shared/ui` (manifest, `tsconfig.json`, `.oxlintrc.json`, Vitest with jsdom) and gets `AGENTS.md` with its `CLAUDE.md`. They are consumed as sources, without a build.

| Where | What |
|---|---|
| `packages/shared/core/src/ports/backend-api.ts` | the port `BackendApi` with `fetchQueue({ timeZone, signal })`, types only |
| `packages/adapters/backend-api/src/create-backend-api.ts` | the port over the generated `QueueApiService`; any network failure, status outside 2xx or request without a complete answer after 10 seconds rejects |
| `packages/entities/src/item/api/` | `prepareQueueQuery({ backendApi, timeZone })`: query options |
| `packages/entities/src/item/ui/` | the row of a merged pull request and the text of a reason; namespace `item` |
| `packages/surfaces/src/queue/{ui,lib}/` | `QueueScreen` (prop `backendApi`), top bar, days, states; name of a day and age as pure functions; namespace `queue` |
| `packages/app-shell/src/composition/` | the ports; the only importer of the adapter |
| `packages/app-shell/src/` | the provider tree: `IntlProvider` (locale, messages, `timeZone` of the browser) and `QueryClientProvider` |
| `apps/web` | passes locale and messages to the provider, the ports through the router context; the route renders `<title>` and `QueueScreen` |
| `@docket/ui` | `Alert`, `Skeleton`, each with a story |

- A surface may not call a port or read a ports context, and an app may not import `core` or `lib`. So the port travels as a value: router context, route, prop, query options. No `PortsProvider` and no `@docket/lib` yet: nothing would read them.
- `docs/design/README.md` lists `QueueRow` in `@docket/ui`. The row knows reasons and has texts, so it is an entity component.
- `homePage` keeps only `documentTitle`, which the route owns.

## Query

- `refetchInterval: 60_000`; `refetchIntervalInBackground` stays `false`. `staleTime: 60_000` with the default `refetchOnWindowFocus` gives the request on return to the tab.
- `networkMode: 'always'`. The default pauses requests when the machine is offline, but the API is on this machine.
- `retry: false`. The default waits through three retries before it reports an error; the next minute is the retry.
- While a request is open, TanStack Query starts no other one. So the adapter gives up after 10 seconds (`AbortSignal.timeout`, together with the signal of the caller), well before the next refresh.
- With a failed refresh TanStack Query keeps `data` and sets `isError`: that is the state "rows and a message". Without `data`, a new attempt goes back to pending, so "Try again" shows the skeleton.

## Time

- "Today" compares `date` of the day with the date of the browser clock in the time zone of the request. The recorded data therefore shows plain dates and "Updated 3 days ago" after its day, which is true. A date like `2026-12-23` is formatted in UTC, otherwise it shifts by a day west of Greenwich.
- Dates come from `Intl` for the locale: "December 24" and not "24 December" as in the English mockup.
- The clock is `useNow({ updateInterval: 60_000 })` of use-intl. Its value can be older than an answer that has just arrived, so "now" is the later of it and `dataUpdatedAt`. Under one minute, or below zero, the text is "just now"; else `format.relativeTime`.
- An empty `repositoryList` has no oldest time: then no age and no "Checked …" sentence.

## Look

- One `h1`, "Merged without you", because "wait for you" is not there; the days are `h2`. The top bar is a `header` with the name and the age.
- The number of questions is in the title. The place of "0 / 10" stays empty.
- The detail line wraps and is not cut: other reasons stand behind the question. Parts are divided by " · ".
- A question is shown with its Markdown characters.
- Differences from the mockup to name in the PR: the above, no navigation, no "Show 7 more" (all rows are shown), names of specs not translated, titles in the quiet list are links (as the design text says).

## Tests

- Component tests take the real messages, as the reader sees them, in both languages. A package may not import an app, so a small helper outside `src/` of `entities` and `surfaces` reads `apps/web/messages/**` with `node:fs`. `turbo.json` of both packages adds `$TURBO_ROOT$/apps/web/messages/**` to the inputs of `test`, as `apps/api` does for `scripts/afk`.
- The port is a plain fake in the test. Refresh, hidden tab and age use fake timers and `visibilitychange`.
- e2e fixes the clock with `page.clock.setFixedTime('2026-12-24T13:02:00Z')` and `timezoneId: 'Europe/Kyiv'`. A failed API is `page.route`.
- axe in e2e needs `@axe-core/playwright` in `apps/e2e`: Storybook does not show surfaces.
- **Visual baselines:** `toHaveScreenshot` for the recorded queue in 2 themes × 2 languages × 2 widths. The browser is the pinned container, but the name of a baseline holds the platform of the runner by default, so `snapshotPathTemplate` leaves it out: macOS and CI share the files. A small `maxDiffPixelRatio` absorbs the difference between processors. A missing baseline is written by the run, which then fails: the first `pnpm push` creates the eight files, they are looked at and committed, and the second push compares them. No separate run of the suite.
