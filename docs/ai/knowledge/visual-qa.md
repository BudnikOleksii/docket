# Visual QA

Green gates say nothing about how a screen looks. A change that renders or restyles UI is not done until someone has looked at it.

## When it is required

Any change of `packages/shared/ui`, of the `ui` segment of another package, of the styles, the messages or a route in `apps/web`.

## What to capture

- Every changed or added component or screen in **both themes**, light and dark (`data-theme` on `html`), and in **both languages**.
- **Both widths**, 1440 and 412 px.
- **Open and interactive states**, not only the resting one: an open disclosure, keyboard focus, an empty list, an error.
- Next to the mockup in `docs/design/mockups/`. Name every difference.

## Two ways to look

1. **Storybook** for a component with a story: `pnpm --filter @docket/storybook dev` (port 4006).
2. **The running app** for a screen, started as "Ports and visual QA" in `docs/ai/project-profile.md` says.
   - The ports are shared by every worktree of this repository, so only one visual QA can run at a time. `node scripts/ops/machine-lock.mjs status devserver` shows whether an e2e run holds them.
   - Before you trust a capture, check which checkout serves the port: `lsof -a -p $(lsof -nP -iTCP:4000 -sTCP:LISTEN -t) -d cwd -Fn`. Never kill a process you did not start.
   - Capture with `pnpm playwright-cli <command>` from the root of your checkout. It is the CLI of the Playwright that `apps/e2e` pins, with the Chromium that `apps/e2e/.playwright/cli.config.json` names and that the story tests need too. `--help` lists the commands. The usual ones:
     - `pnpm playwright-cli -s=<name> open <url>` opens a browser. Named sessions are independent.
     - `… resize 1440 900`, `… goto <url>`, `… click "getByRole('button', { name: 'Try again' })"`, `… snapshot`.
     - `… eval "<expression>"` runs JavaScript in the page. Switch transitions and animations off with it before a screenshot or an axe run, after each navigation. Without `data-theme` on `html` the page follows the system; set the attribute the same way.

       ```bash
       pnpm playwright-cli -s=<name> eval "async () => { const style = document.createElement('style'); style.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}'; document.head.append(style); await document.fonts.ready; }"
       ```

     - `… screenshot --filename=.playwright-cli/<file>.png`, with `--full-page` for the whole page. Look at the file.
     - `… close` closes the browser of the session.

     Paths are relative to `apps/e2e`, so the captures are in its directory `.playwright-cli/`. It is git-ignored: captures are evidence for the PR, never committed.

## Baselines

The job `e2e` of the pull request compares the queue, the page of an item and the settings with the pictures in `apps/e2e/src/baselines/` (`apps/e2e/AGENTS.md`); a push does not, so run `queue-look.spec.ts`, `item-look.spec.ts` or `settings-look.spec.ts` before you push a visible change. They catch an accident; they do not replace the look, because a new baseline is only as good as the eyes that approved it.

The recorded data is of 2026-12-24. To see "Today" and a small age, fix the clock of the browser to `2026-12-24T13:02:00Z` and its time zone to `Europe/Kyiv`.

## Reporting

Name the captured screens and states in the PR, and each known difference. If you could not look at the UI, say so instead of implying that the gates cover it.
