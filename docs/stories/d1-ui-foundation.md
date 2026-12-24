# The design system has its tokens, fonts and first four components

## What

`@docket/ui` is empty. This story gives it what the queue screen needs: tokens for both themes, the two fonts, and Typography, Button, Badge and Disclosure. It is written from scratch from `docs/design/README.md` and `docs/design/mockups/docket.css`.

## Scope

In: `packages/shared/ui`, its stories in `apps/storybook`, the import of the styles and fonts in `apps/web`.

Out: screens, the tokens and the component for a diff, every other component of the design document.

## Behaviour

1. Colours, spacing, type sizes and radii are semantic tokens with the values of the mockup. The theme follows the system and can be fixed with `data-theme="light"` or `"dark"` on `html`.
2. IBM Plex Sans (400, 600) and IBM Plex Mono (400) are served by the app, with Latin and Cyrillic. No request leaves the machine.
3. Typography has the five sizes of the design document. The look and the HTML element are chosen separately, so an `h2` can look like a card title.
4. Button has the variants primary and outline, and can be a link. It is at least 36 px high, and 44 px on a window narrower than 1024 px.
5. Badge has the tones neutral, waiting, good and bad, and the variant "claim" with a dashed outline.
6. Disclosure opens and closes with the mouse and the keyboard and shows its state with a mark, not only with colour.

## Acceptance criteria

- [ ] Each component has stories for its variants in both themes; the Storybook test run has no axe violation.
- [ ] A story with Ukrainian text shows IBM Plex for the Cyrillic letters. The proof is a capture that the reviewer looked at.
- [ ] A test computes the contrast of every text and background pair of the tokens in both themes: at least 4.5:1 for text and 3:1 for the border of a control.
- [ ] Behaviours 4 and 6 have tests.
- [ ] `lint:arch` has no exceptions.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- `docket.css` is a mockup: take its values, not its class names or its structure.
- The fonts are `@fontsource/ibm-plex-sans` and `@fontsource/ibm-plex-mono`; import only the subsets and weights above.
