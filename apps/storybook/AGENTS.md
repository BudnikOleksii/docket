# apps/storybook

Playground for `@docket/ui` and the `ui` segment of features.

- Stories are `src/stories/<Component>.stories.tsx`, with the title `UI/<Component>` or `Features/<Component>`. Every variant is shown once per theme, as `<Name>Light` and `<Name>Dark` with `globals: { theme: 'light' }` and `'dark'`, so that axe checks both.
- A story of a feature gives it a port made by hand and a new query client, and presses the button in `play` to reach a state. An app may not be imported, so `.storybook/main.ts` reads the messages from `apps/web/messages/` into the module `virtual:item-approve-messages`; `turbo.json` names them as inputs. Types come from the props of the component, because this app may not import `@docket/core`.
- A story picks a window width with `globals: { viewport: { value: … } }`; the names are in `.storybook/preview.ts`.
- Sizes, borders, computed colours and font faces are checked in a `play` function: this is real Chromium, jsdom has no layout.
- `pnpm turbo run test --filter=@docket/storybook --force` opens every story in headless Chromium. An axe violation fails the test.
- Install the browser once: `pnpm --filter @docket/storybook exec playwright install --only-shell chromium`.
- `.storybook/storybook.lock` is written by the Storybook CLI: commit it, never edit it.
