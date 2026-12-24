# Design

## Colours: one declaration with `light-dark()`

`packages/shared/ui/src/styles/` declares each colour once, `--surface: light-dark(#ffffff, #171b23)`, on `:root` with `color-scheme: light dark`. `[data-theme="light"]` and `[data-theme="dark"]` set only `color-scheme`. A colour therefore cannot be missing in one theme, and the contrast test reads both values from one place.

The production build may rewrite `light-dark()` for older browsers. So the theme scenarios are e2e tests: they run against the built app, not against the dev server.

Rejected: two blocks of values plus a media query. The dark values would be needed twice (system and `data-theme`).

The names are those of `docket.css` (`--surface`, `--on-surface`…) without the `--diff-*` ones, which are out of scope.

## Which pairs the contrast test covers

| Foreground | Backgrounds | At least |
|---|---|---|
| `on-surface`, `on-surface-variant`, `primary`, `error` | `background`, `surface`, `surface-container`, `surface-container-high` | 4.5 |
| `on-X` | `X`, for `primary`, `primary-container`, `error-container`, `success-container`, `warning-container` | 4.5 |
| `outline` | `background`, `surface`, `surface-container` | 3 |

Computed with the values of the mockup, all of them pass; the closest is `outline` on `surface-container` in the light theme (3.003).

- `outline` on `surface-container-high` is 2.72 (light) and 2.98 (dark). In the mockup that background is only the fill of a skeleton, so no control stands on it. `packages/shared/ui/AGENTS.md` says so.
- `outline-variant` is a divider, not the border of a control, and has no limit.
- The test compiles the real style sheet with `sass` and fails when a colour token is in neither the table nor the list of exceptions (`outline-variant`), so a new colour cannot skip the check.

## Sizes

- Title 28/34, section 18/26, card title 16/24 (all 600), text 14/20, note 13/18, code 13/20 in Mono (all 400). Below 600 px the title is 24/30, as in the mockup.
- Spacing is a scale in steps of 4. The values of the mockup outside it get tokens of their own: 2 px (badge, vertical) and 14 px (button, horizontal).
- Radii: 4 (badge, focus ring), 6 (control), 8 (card).
- The height of a control is one token: 44 px, and 36 px from 1024 px. A disclosure is at least 44 px at every width, as in the mockup.

## Fonts

`packages/shared/ui/src/styles/fonts.scss` imports six files: `latin-400.css`, `cyrillic-400.css`, `latin-600.css` and `cyrillic-600.css` of `@fontsource/ibm-plex-sans`, `latin-400.css` and `cyrillic-400.css` of `@fontsource/ibm-plex-mono`. `apps/web/src/main.tsx` and `apps/storybook/.storybook/preview.ts` import it next to `index.scss`. The imports name `.css` files, which Sass leaves as they are, so Vite resolves the packages and the paths of the font files. The file itself is `.scss`, because the shared stylelint config parses a `.css` file as SCSS and then refuses its own stylistic rules for it.

The files of one subset have no `unicode-range`. The browser then loads both subsets and takes each letter from the file that has it. That costs a few local files more and keeps the list short; `400.css`, which has the ranges, would bring Greek, Vietnamese and the extended subsets.

## Disclosure: a button, not `<details>`

A `<button aria-expanded aria-controls>` with a region that has `hidden`. The label is announced the same way in every browser, and jsdom with `user-event` runs its keyboard behaviour. `<details>` would save the state, but `user-event` does not open a `<summary>` with the keyboard. Base UI is not added: none of the four components needs it.

## API of the components

- `Typography`: `variant` and an optional `as`. Each variant has a default element.
- `Button`: `variant`, and either the props of `<button>` (with `type="button"` as the default) or `href` with the props of `<a>`.
- `Badge`: either `tone` or `variant="claim"`; the type does not allow both.
- `Disclosure`: `label`, `defaultOpen`, `children`.
- No component holds a text. The caller passes it, for example the word "Claim", because `@docket/ui` stays free of use-intl.

## Where each scenario is tested

jsdom has no layout and does not apply the media queries. So roles, links and the keyboard are tested in `packages/shared/ui`, sizes, borders and font faces in the `play` functions of the stories (real Chromium), and the theme and the origin of the fonts in `apps/e2e`.
