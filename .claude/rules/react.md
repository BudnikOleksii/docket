---
paths:
  - apps/**/*.tsx
  - packages/**/*.tsx
---

# React Conventions

Mostly what lint does not check; where a rule exists, the line names it. Routes and messages are in `apps/web/AGENTS.md`; file naming is in the root `AGENTS.md` → Conventions.

## Components

- Type every component as `FC<Props>` (`export const Button: FC<ButtonProps> = ({ ... }) => ...`); use `PropsWithChildren` for children. `code-conventions/component-fc-type` (`pnpm lint:arch`) rejects a typed props parameter; a generic polymorphic component (`<T extends ElementType>`) is exempt, because `FC` cannot be generic.
- Before building a component, find the closest existing one and follow its structure, typing and styling. A simple UI component belongs in `@docket/ui` (`packages/shared/ui`), never in a screen.
- Server data lives in TanStack Query and nowhere else: never copy it into state.

## Props

- Prefix callback props with `on` (e.g., `onSubmit`, `onClick`) and handler functions with `handle` (e.g., `handleSubmit`). Not linted: `react/jsx-handler-names` would also flag forwarding a callback prop (`onClick={onClose}`).
- Always use curly braces for handler bodies, no implicit returns.

## Component Structure

- **`packages/shared/ui`:** one flat directory per component. A hook or helper used only by that component sits next to it as a file.
- **The `shared/*` packages and the layer packages (`features`, `entities`, `surfaces`, `app-shell`):** no `components/`, `hooks/`, `types/`, `utils/`, `helpers/` or `constants/` directory at any depth (`slice-boundaries/slice-segments`).

```text
packages/shared/ui/src/my-component/
├── MyComponent.tsx            # component file exporting `MyComponent`
├── MyComponent.module.scss
├── MyComponent.test.tsx
├── use-my-component-search.ts # hook used only by this component (optional)
└── get-my-component-target.ts # helper used only by this component (optional)
```
