# Design

## The lint rule

`adapter-boundaries/web-storage` allows `localStorage` and `sessionStorage` only in `packages/adapters/key-value-store` (D-07 in `docs/decisions.md`). The rule, its test and its fixtures came from supertool with #105 and stay as they are; this story changes none of them.

## Who does what

- **The port `KeyValueStore`** is general: `get(key)`, `set({ key, value })` and `remove(key)`, with texts as values. It knows neither themes nor languages.
- **The adapter** is one function, `createKeyValueStore(getStorage)`, which handles the errors of the storage. It gets a function, because reading `globalThis.localStorage` can throw. `stores.ts` exports the instance for `localStorage`; one for `sessionStorage` comes with its first use.
- **`@docket/app-shell`** knows the two keys, `docket.theme` and `docket.locale`. Each choice has its own key, so a tab that was open before cannot undo the choice of another one, and there is no record to parse or to merge. It makes known values from the texts, falls back to the system and the browser, keeps the current values for the life of the page, and sets `data-theme` and `lang` on `html`. Components read them with `useSyncExternalStore`. There is no React context for ports, so the state travels in the context of the router, like the ports.
- **The surface** gets values and callbacks as props. It calls no port. The groups are a part of the settings and no slice of `@docket/features`: they send nothing and have no states of an attempt.

"System" is stored like the other themes. So a user who chose the system differs from one who never chose, and the group needs no second way to save.

The language has two options and no "as the browser", as the story says. Without a choice the option of the shown language is marked and nothing is stored.

An open second tab takes a choice over when it is loaded again. The story asks for every screen, not for every tab.

## No flash

The bundle of the app is a module: the browser may draw the empty page, with the background of the system theme, before the bundle runs. So the theme has to be on `html` earlier. A small classic script in the `<head>` of `index.html` runs while the document is read, before anything is drawn. A module, a file of its own or a call in `main.tsx` would come too late or need one more request.

The script repeats the key of the theme, because a classic script cannot import. A test in `@docket/app-shell` keeps both together: it runs the real `index.html` on top of what the state stored through the real adapter. The API sends no `Content-Security-Policy`, so nothing blocks an inline script. The script never throws, and it sets only `light` or `dark`.

This holds for the built app. `vite dev` adds the styles with JavaScript and always shows an unstyled moment.

## Without storage

Behaviour 3 says "until the page is reloaded", so memory is enough. The adapter keeps what the storage refused, by key, and gives it back before an older stored text; the next write of this key that works drops it. Nothing else of the browser, such as `window.name`, carries a choice over a reload.

The router keeps working without `sessionStorage`: it catches the error itself (`scroll-restoration.ts` of 1.172.1).
