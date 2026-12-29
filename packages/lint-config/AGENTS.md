# packages/lint-config

- `configs/{base,library,nest}.json`: the oxlint configs the packages extend. `pnpm lint` uses them.
- **The architecture rules** run on their own through `pnpm lint:arch`. Their files are those of supertool with another package scope, except the ones listed below.

## Commands

```bash
pnpm lint:arch                # the rules over the repository; the list of exceptions is empty
pnpm lint:arch:summary --list # every violation
pnpm lint:arch:fixtures       # every bad fixture fails, every good one passes; run it after a change here
pnpm --filter @docket/lint-config test
```

## Layout

- `rules/<namespace>/<rule>.mjs` with a test next to it, registered in `rules/registry.mjs` and switched on in `configs/architecture.json`, always as `error`.
- `plugins/<namespace>.mjs`: one entry per namespace.
- `fixtures/<namespace>/<rule>/{bad,good}/<case>`: a file, or a directory that is a miniature repository. A rule without a bad fixture fails.
- `rules/package-boundaries/package-map.mjs`: the type of every package and what each type may import. A new workspace package needs a type there.
- `rules/slice-boundaries/segment-imports.mjs`: what each segment of a slice may import. A library that a segment needs for the first time is added there in the same PR.

## Different from supertool

- `next-boundaries/*` is gone. `router-boundaries/allowed-places` keeps `@tanstack/react-router` in `apps/web` and `lib/src/navigation`.
- `segment-imports` lists `use-intl` and `@tanstack/react-query` instead of the Next.js modules.
- `no-state-no-transport` lets a surface import from an `api` segment: query options are read there, because TanStack Query is the home of server data.
- `adapter-boundaries/web-storage` allows `localStorage` in `packages/adapters/preferences`; `sessionStorage` stays forbidden everywhere.
- An app may import `@docket/ui`, but only `src/styles` (`shared-subpaths`).
- Comments and messages name decisions (`T-…`) and sections (`§…`) of supertool's documents. The rules of Docket are in `docs/architecture.md`.
- `@docket/money-tracker` exists only in fixtures.
