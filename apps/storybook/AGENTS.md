# apps/storybook

Playground for `@docket/ui` and, once they exist, the `ui` segments of entities and features.

- Stories are `src/stories/**/*.stories.tsx`. `Smoke.stories.tsx` only proves that Storybook works: delete it with the first real story.
- `pnpm turbo run test --filter=@docket/storybook --force` opens every story in headless Chromium. An axe violation fails the test.
- Install the browser once: `pnpm --filter @docket/storybook exec playwright install --only-shell chromium`.
- `.storybook/storybook.lock` is written by the Storybook CLI: commit it, never edit it.
