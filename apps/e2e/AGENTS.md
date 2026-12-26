# apps/e2e

Playwright suite. The browser runs in a pinned container (`docker-compose.yml`), the API and the web app run from their build output.

- The job `e2e` of the pull request runs the suite; a push does not. By hand run one spec, when you changed it or a screen of the baselines: `pnpm --filter @docket/e2e test:e2e --build src/specs/<file>`. Without `--build` it takes the last build; `pnpm test:e2e` builds and runs everything. `--keep-stack` leaves the containers up, `stack:down` removes them.
- It needs Docker and the free ports 4000, 4001, 4200 and 5443. A machine lock lets one run at a time use them.
- The database is `docket_e2e` in memory; it is new for every run.
- One spec file per flow in `src/specs/`. Select by role and label. No retries: a flaky test is a failing test.
- **The clock:** the recorded data is of 2026-12-24, so a spec sets `page.clock.setFixedTime` and `timezoneId` (`src/constants/queue-page.ts`).
- **Visual baselines** are in `src/baselines/`, one per page, theme, language and width. They come from the pinned container, so all machines share them. A missing one is written by the run, which then fails: look at the file and commit it, before the push. For a wanted change delete the old file first.
- `queue-look.spec.ts` and `item-look.spec.ts` also check axe and the sideways scroll. An item page has four pictures, `item-*` of #229 with risky lines, `requirements-*` of #231 with a story, `merged-*` of the merged #196 and `stopped-*` of the open issue #230; each is only the window at the top.
- The Playwright version is pinned in `pnpm-workspace.yaml` and twice in `docker-compose.yml`; `pnpm check:pinned-versions` compares them.
