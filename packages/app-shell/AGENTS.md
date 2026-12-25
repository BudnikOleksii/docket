# packages/app-shell

`@docket/app-shell`: the composition root of the web app.

- `src/composition/create-ports.ts` builds the ports. It is the only importer of the adapters.
- `src/AppProviders.tsx` is the provider tree: texts, language and time zone of the browser, and the query client.
- The ports travel as values: `apps/web` puts them into the context of the router, a route hands them to its surface. There is no React context for them.
- No tests of its own: the e2e suite runs it in the built app.
