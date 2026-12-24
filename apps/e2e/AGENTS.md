# apps/e2e

Playwright suite. The browser runs in a pinned container (`docker-compose.yml`), the API and the web app run from their build output.

- `pnpm test:e2e` builds both apps and runs everything; `pnpm --filter @docket/e2e test:e2e src/specs/<file>` skips the build. `--keep-stack` leaves the containers up, `stack:down` removes them.
- It needs Docker and the free ports 4000, 4001, 4200 and 5443. A machine lock lets one run at a time use them.
- The database is `docket_e2e` in memory; it is new for every run.
- One spec file per flow in `src/specs/`. Select by role and label. No retries: a flaky test is a failing test.
- The Playwright version is pinned in `pnpm-workspace.yaml` and twice in `docker-compose.yml`; `pnpm check:pinned-versions` compares them.
