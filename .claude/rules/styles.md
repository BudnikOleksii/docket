---
paths:
  - 'apps/**/*.{scss,css}'
  - 'packages/**/*.{scss,css}'
---

# Styles Conventions

Only what stylelint does not check. File naming is in the root `AGENTS.md` → Conventions.

- Use SCSS modules co-located with the component: `ComponentName.module.scss`.
- Style only with the design tokens of `packages/shared/ui/src/styles/`. The values come from `docs/design/README.md` and `docs/design/mockups/docket.css`. A missing colour or size is added there as a token, never written in a component.
- Mobile first: base styles for the narrow screen, then overrides in media queries.
- When overriding the styles of a `@docket/ui` component, use a double class selector (`.customButton.customButton`).
