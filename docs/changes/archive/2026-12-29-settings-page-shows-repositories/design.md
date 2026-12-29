# Design

## Which link is marked on the page of an item

The mockups `approve.html`, `stopped.html` and `merged.html` mark "Queue" on the page of an item, so Docket does it too: an item belongs to the queue. The link then leads to another page than the open one, so it has `aria-current="true"` there and `aria-current="page"` only on the queue itself. It looks the same.

`Link` of the router sets `aria-current="page"` by itself when its address is open and leaves the value of the caller otherwise. The link "Back to the queue" uses the same `QueueLink` and stays without a mark.

## Who knows what in the top bar

- `TopBar` (`@docket/ui`) gets the links with their words, the component that renders each, and which one is open. It has no text and no router.
- `AgeBar` (`@docket/entities`, slice `item`) is already the top bar of every screen. It adds the words "Queue" and "Settings" from the namespace `item`, so that no screen repeats them.
- The two link components come from the route as props, like `ItemLink`. The type of `QueueLink` moves from `ItemScreen` to the entity, next to `item-link-props.ts`, because every screen needs it now.

Both links pass `prepareHistoryState`, or a reload after a visit to the settings would forget the place of the queue. The scroll position and the open quiet lines then need nothing new: `get-scroll-key.ts` gives the queue one key, and its route keeps the open days.

## Where the query lives

`docs/architecture.md` names an entity `repository`, and the next story (#91) needs the key of the list in a feature. So the query options go into the new slice `packages/entities/src/repository/api/`. A slice may not import another one (`no-cross-slice-import`), and `REFRESH_OPTIONS` is in `item`. It is plain data for several slices, so it moves to `@docket/config` and is not copied. `AgeBar`, `ApiFailure`, `RepositoryFailure` and `useAgeText` stay in `item`: the surface uses them from there.

## What the page asks

It asks `GET /api/repositories` and not the queue: only this answer says whether the data is recorded. The route gives what is stored and never reads GitHub, so on this page the age grows until the queue or an item is opened again. That is what the page says, and it is true.
