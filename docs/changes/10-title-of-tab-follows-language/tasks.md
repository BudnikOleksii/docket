# Tasks

Story: #10

- [ ] `apps/e2e/src/specs/home.spec.ts`: add the expected title to each row of the language table and assert it with `toHaveTitle` (exact string): `en-US` "Docket: attention queue", `uk-UA` "Docket: черга уваги". Add a row `de-DE` with language `en`, the English description and the English title. The assertions fail against today's title "Docket" by reading the code; the suite itself runs in `pnpm push`, not as a step.
- [ ] `apps/web/messages/en/home-page.json` and `apps/web/messages/uk/home-page.json`: add the key `documentTitle` with the two texts, in one commit. No new namespace.
- [ ] `apps/web/src/routes/index.tsx`: render `<title>{translate('documentTitle')}</title>` in `HomePage`. `apps/web/index.html` stays as it is (`design.md`).
- [ ] Look at the running app as `docs/ai/knowledge/visual-qa.md` says: the title in both languages, and the page itself unchanged.
- [ ] Archive (`docs/sdd/spec.md` §9.3): create `docs/specs/design-system/spec.md` in the format of §9.1 (`# Design system`, `## Purpose`, `## Requirements` with the requirement of the delta), then move this folder to `docs/changes/archive/<YYYY-MM-DD>-title-of-tab-follows-language/`.
- [ ] `docs/sdd/spec.md` §9.1: remove the sentence "No capability has a file yet: …", which the new living spec makes false. Name this edit in the `Knowledge delta:` line of the PR body.
- [ ] Gates: `pnpm i18n:parity`, then `pnpm gates` green on the last commit; hand its last line over for the PR body. `pnpm push` runs the e2e suite.
