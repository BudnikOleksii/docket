# Tasks

Story: #3

Set-up

- [x] Make `packages/shared/ui` a package with code: `tsconfig.json` (extends `react-library.json`, types for SCSS modules), `.oxlintrc.json` (extends `library.json`), `vitest.config.mts` with jsdom and Testing Library, scripts `type-check`, `lint`, `lint:fix`, `test`. `react` and `@docket/core` as dependencies, the test tools and `sass` as dev dependencies; versions exact or `catalog:`. No barrel file. If `apps/storybook` needs types for SCSS modules, add them to its `tsconfig.json`.

Tokens and fonts

- [x] Test first, `packages/shared/ui/src/styles/`: compile the style sheet, compute the contrast of every pair in the table of `design.md` in both themes, and fail for a colour token that is in neither the table nor the exceptions. Then add the colour tokens with `light-dark()`.
- [x] Add the tokens for spacing, type, radii and the height of a control (`design.md`, "Sizes"), then the global styles: `box-sizing`, `body` (margin, background, colour, font 14/20), `:focus-visible`. No look for `h1`, `h2` or a class name of the mockup.
- [x] Test first, `apps/e2e/src/specs/`: the three theme scenarios with `colorScheme` and `data-theme`, and "Ukrainian page" (the Cyrillic file answers from the origin of the app, no request to another origin). The suite runs in `pnpm push`, not as a step.
- [x] Add `@fontsource/ibm-plex-sans` 5.3.1 and `@fontsource/ibm-plex-mono` 5.3.2 to `packages/shared/ui`, write `src/styles/fonts.scss` and import it in `apps/web/src/main.tsx` and `apps/storybook/.storybook/preview.ts`.

Components: for each one the unit test or the `play` function comes before the code. The stories show every variant once in the light and once in the dark theme (story `globals: { theme: … }`), so that axe checks both.

- [x] `Typography` in `packages/shared/ui/src/typography/`. Unit test: the element and the look are independent. Stories: all looks with the five sizes; the title at 412 px; Ukrainian text (with і, ї, є, ґ and an apostrophe) in Sans 400, Sans 600 and Mono 400, whose `play` checks "Every face is there".
- [x] Delete `apps/storybook/src/stories/Smoke.stories.tsx`.
- [x] `Button` in `packages/shared/ui/src/button/`. Unit test: "A button that is a link" and "A button that acts". Stories: both variants as a button and as a link; `play` measures the height at 1024 and at 1023 px (viewport `options` in the parameters, `globals.viewport` in the story).
- [x] `Badge` in `packages/shared/ui/src/badge/`. Stories: four tones and "claim"; `play` checks both Badge scenarios.
- [x] `Disclosure` in `packages/shared/ui/src/disclosure/`. Unit test: mouse, keyboard, `aria-expanded`, open at first. Stories: closed and open; `play` opens it and checks that the direction of the mark changes. The mark is `aria-hidden`.

Proof and documents

- [x] Look at it as `docs/ai/knowledge/visual-qa.md` says: every story in both themes at 1440 and 412 px, with the focus ring and an open disclosure, next to the mockup; `/` in both languages and themes. Capture the Ukrainian story for the reviewer: acceptance criterion 2 rests on that capture.
- [x] Create `packages/shared/ui/AGENTS.md` and its `CLAUDE.md` (one line, `@AGENTS.md`): where the tokens are, where a control may stand (`outline` not on `surface-container-high`), where each kind of test goes.
- [x] Update what is no longer true: the root `AGENTS.md` ("no component", the line of `shared/ui`), the description in `packages/shared/ui/package.json`, `apps/storybook/AGENTS.md` (the smoke story; the story format with both themes), `docs/ai/knowledge/testing.md` (the package with jsdom exists now), `docs/ai/knowledge/visual-qa.md` ("once D1 has added it"). Name them in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): add the requirements of the delta to `docs/specs/design-system/spec.md`, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-design-system-tokens-fonts-components/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/ui --force`, `pnpm turbo run test --filter=@docket/storybook --force` (no axe violation), `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged, then `pnpm gates` green on the last commit; hand its last line over for the PR body. `pnpm push` runs the e2e suite.
