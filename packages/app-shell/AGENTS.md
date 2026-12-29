# packages/app-shell

`@docket/app-shell`: the composition root of the web app.

- `src/composition/create-ports.ts` builds the ports. It is the only importer of the adapters.
- `src/composition/create-app-context.ts` gives `apps/web` what the routes get: the ports, and the state of the theme and the language instead of the port `KeyValueStore`.
- `src/composition/create-preference-state.ts` holds the theme and the language for the life of the page. It makes known values from the stored texts, falls back to the system and the browser, stores each choice under its own key, and sets `data-theme` and `lang` on `html`. A route reads it with `src/use-preferences.ts`.
- `src/AppProviders.tsx` is the provider tree: the texts of the current language, the time zone of the browser, and the query client. It has no `key` by language, so a change keeps the state and the focus of the page.
- The ports and the state travel as values: `apps/web` puts them into the context of the router, a route hands them to its surface. There is no React context for them.
- `src/composition/index-html.test.ts` runs the script of the real `apps/web/index.html` on what the state stored through the real adapter.
- Tests of the state and the provider tree are next to them, in jsdom; the e2e suite runs the whole in the built app.
