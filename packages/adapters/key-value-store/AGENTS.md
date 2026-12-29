# packages/adapters/key-value-store

`@docket/adapter-key-value-store`: texts by key in the browser storage, behind the port `KeyValueStore` of `@docket/core`.

- **It is the only user of `localStorage` and `sessionStorage`** (D-07 in `docs/decisions.md`); the lint rule `adapter-boundaries/web-storage` watches it. The one exception is the script in `apps/web/index.html`; a test of `packages/app-shell` keeps the two together.
- `src/create-key-value-store.ts` handles every storage error, so the port never throws. It takes `getStorage`, a function, because reading `globalThis.localStorage` can throw.
- What the storage refuses to write or to remove stays in memory until the page is reloaded. It wins over the stored value until a write or a removal of the same key works.
- The keys and the meaning of the texts belong to the caller. The adapter knows neither themes nor languages.
- `src/stores.ts` exports the instance for `localStorage`. One for `sessionStorage` comes with its first use.
