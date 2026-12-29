# Design

## The lint rule

`adapter-boundaries/web-storage` forbids `localStorage` in every package, adapters too; its message says to add a port first. `docs/architecture.md` names that port and its adapter, so the rule has to learn the one place, as `adapter-boundaries/console` knows `error-reporter`: `localStorage` is allowed in `packages/adapters/preferences`, `sessionStorage` stays forbidden everywhere.

The other ways are closed on purpose: an override in `architecture.json` is an error of `config-severity.mjs`, and the list of exceptions stays empty (hard rule 7).

The files of the rule have the mode `same` in `setup-manifest.json`, so they normally change in supertool first. supertool has no such adapter, and `pnpm setup:check` names the way for a wanted difference: the mode `edited` with a reason. `setup-manifest.json` is a risky path, so **the pull request waits for the owner's `approved`**, and the owner decides on this difference there.

## Who does what

- **The adapter** reads and writes one record with both choices. It knows no theme and no locale, because it may import only `@docket/core`. It reads the record again right before it writes, or a tab that was open before would undo the choice of another one.
- **`@docket/app-shell`** makes known values from the texts, falls back to the system and the browser, keeps the current values for the life of the page, and sets `data-theme` and `lang` on `html`. Components read them with `useSyncExternalStore`. There is no React context for ports, so the state travels in the context of the router, like the ports.
- **The surface** gets values and callbacks as props. It calls no port. The groups are a part of the settings and no slice of `@docket/features`: they send nothing and have no states of an attempt.

"System" is stored like the other themes. If it only removed the record, a failed removal would bring the old theme back.

The language has two options and no "as the browser", as the story says. Without a choice the option of the shown language is marked and nothing is stored.

An open second tab takes a choice over when it is loaded again. The story asks for every screen, not for every tab.

## No flash

The bundle of the app is a module: the browser may draw the empty page, with the background of the system theme, before the bundle runs. So the theme has to be on `html` earlier. A small classic script in the `<head>` of `index.html` runs while the document is read, before anything is drawn. A module, a file of its own or a call in `main.tsx` would come too late or need one more request.

The script repeats the name and the shape of the record, because `apps/web` may not import an adapter and a classic script cannot import. A test keeps both together: it runs the real `index.html` on top of what the adapter saved. The API sends no `Content-Security-Policy`, so nothing blocks an inline script. The script never throws, and it sets only `light` or `dark`.

This holds for the built app. `vite dev` adds the styles with JavaScript and always shows an unstyled moment.

## Without storage

Behaviour 3 says "until the tab is closed", and a reload does not close the tab. Memory alone would lose the choice there, and `sessionStorage` is blocked together with `localStorage`. What is left is `window.name`: it belongs to the tab, survives a reload and is no storage. The adapter writes the record there, with a prefix of its own, only after a write to `localStorage` failed, and it wins over an older stored record. The copy has only the choices that were not stored, so that it does not hide a newer stored choice of the other kind. The next write that works empties it. A browser clears `window.name` when the tab goes to another site, and its content is only a theme and a language.

The router keeps working without `sessionStorage`: it catches the error itself (`scroll-restoration.ts` of 1.172.1).
