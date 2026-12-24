# apps/storybook

Playground for `@docket/ui` and, once they exist, the `ui` segments of entities and features.

- Stories are `src/stories/<Component>.stories.tsx`, with the title `UI/<Component>`. Every variant is shown once per theme, as `<Name>Light` and `<Name>Dark` with `globals: { theme: 'light' }` and `'dark'`, so that axe checks both.
- A story picks a window width with `globals: { viewport: { value: … } }`; the names are in `.storybook/preview.ts`.
- Sizes, borders, computed colours and font faces are checked in a `play` function: this is real Chromium, jsdom has no layout.
- `pnpm turbo run test --filter=@docket/storybook --force` opens every story in headless Chromium. An axe violation fails the test.
- Install the browser once: `pnpm --filter @docket/storybook exec playwright install --only-shell chromium`.
- `.storybook/storybook.lock` is written by the Storybook CLI: commit it, never edit it.
