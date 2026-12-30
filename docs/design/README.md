# Docket: design

What the first version looks like and why. The product is in [../brief.md](../brief.md). The mockups are plain HTML: open a file in a browser, add `?theme=dark` for the dark theme.

| Mockup | Shows |
|---|---|
| [queue.html](mockups/queue.html), [queue.uk.html](mockups/queue.uk.html) | the queue, English and Ukrainian |
| [approve.html](mockups/approve.html) | a pull request that waits for `approved` |
| [stopped.html](mockups/stopped.html) | a story whose agent asks a question |
| [merged.html](mockups/merged.html) | a merged pull request with unanswered questions |
| [states.html](mockups/states.html) | loading, empty, stale, refused and other states |

The rows and texts are real data of supertool from 2026-12-23 and 2026-12-24, shortened. Relative times are examples. Settings and the dialogs have no mockup.

## Screen map

```mermaid
flowchart LR
  Q["Queue<br>/"] -->|row| P["Pull request or story<br>/:owner/:repo/:number"]
  P -->|decision done, or Back| Q
  Q --> S["Settings<br>/settings"]
  P -->|Open on GitHub| G[GitHub]
```

Three screens and no sidebar. The top bar holds Queue, Settings and the age of the data. A number is enough for the address, because GitHub numbers issues and pull requests in one sequence.

## Queue

1. **"2 wait for you"**: one card per item, the oldest first. The reason is the title, the title of the pull request is the second line, the waiting time is on the right.
2. **"Merged without you"**: flat rows grouped by day, the newest day first.
3. **The quiet line** closes each day: "26 quiet merges". It opens into a plain list with links.

- A row with questions shows progress, "2 / 10", and leaves when each question is ticked or has an issue. Any other merged row has the button "Seen". A seen row moves into the quiet line of its day and can be brought back from there.
- With two or more repositories a row starts with the repository name: `docket #12`.
- **Much data:** the list shows seven days. Older rows nobody has seen are one line, "9 older rows", so they are not lost and do not push the new ones down.

## Pull request or story

One layout, three variants. The page opens on what needs the owner. The rest is folded.

| | Waits for approval | Agent stopped | Merged |
|---|---|---|---|
| Title | "Approval needed: 104 lines of agent rules and scripts" | "The agent asks about A2: …" | "10 questions to you, not answered" |
| First | the risky lines: rules, then code, then tests (folded) | the requirement and what is not met | the questions, each with a tick and "Issue" |
| Then | what the author says and nobody checked | the agent's report with its options | specs that changed; differences from the story |
| Action | **Approve commit `0bf46d3`**, or a comment | **Send and let the agent continue** | tick, "Issue" or "Seen" |

- **Approve names the commit it approves.** When the head has moved, the page shows the new commit and a link to the difference on GitHub (in the mockup "Show what changed"), and "Approve" waits until the review has passed for it.
- **"Claim" and "In the diff" look different.** An item that rests on the author's word has a dashed outline and the word "Claim". An item with a line of code links to it.
- **There is no "Mark all as fine".** It would bring back the habit the tool is meant to end.
- **The diff is read only.** Sign column, line numbers, wrapped long lines, no syntax highlighting, no comments on lines. A file GitHub sends no diff for has its line counts and a link.

## Settings

Repositories (add, remove, last read), the GitHub connection (which login, and for each repository whether reading works and whether writing is known to be impossible; Docket never says that writing works, because it does not try), theme (system, light, dark) and language. The token is never shown or typed here: it lives in the `.env` file of the API.

## States

| State | What the user sees |
|---|---|
| First load | skeleton cards in the shape of the real ones |
| Nothing waits | "Nothing waits for you. Checked 2 minutes ago in supertool and docket." |
| No repository yet | one sentence and "Add a repository" |
| No token (not in the mockup) | the queue with demo data and a line that says so |
| GitHub does not answer | the last known queue, its time, "Try again"; reading works, decisions wait |
| Token refused | where to put a new one; the last known queue stays. The settings say the same in the section GitHub, with a button that checks again |
| One repository fails | its name and the reason in one line; the others work |
| Commit changed while reading | see "Approve names the commit" |
| Decision failed | what GitHub answered, next to the button; the typed text stays |
| Verdict of an unknown version | a row "The review cannot be read" with a link; never a quiet merge |

A decision has no optimistic update: the row leaves after GitHub has confirmed.

## Desktop and phone

- **From 1024 px:** two columns, and the decision panel stays in view while the diff scrolls. The queue is one column of 848 px.
- **Below 1024 px:** one column. The panel becomes a low bar at the bottom: "Approve" and "Comment", or "Answer". Writing opens a dialog, so the bar never covers half of the text.
- Phone width means a narrow window for now: access from another device is out of the first version.

## Design system

Written from scratch in `@docket/ui`. supertool's `@supertool/ui` is the example for structure, not a source of copied files.

| Same idea as in supertool | New in Docket |
|---|---|
| Base UI, SCSS modules, semantic tokens (`surface`, `on-surface`, `primary-container`…), light and dark | tokens for diff lines and their gutters |
| Typography, Button, Badge, Card, Checkbox, Field, Textarea, Select | `DiffFile`: one file with hunks, signs and wrapping lines |
| Alert, Dialog, Skeleton, Toaster | `Disclosure` (quiet line, files) |
| | `ItemList`: numbered requirements with status and proof |
| | `DecisionPanel`: side panel on desktop, bar on a phone |
| | `RadioGroup`: a named group of options, one is chosen (theme, language) |

`QueueRow` knows the reasons and has texts, so it is a component of the entity `item` in `@docket/entities`, not of the design system.

No charts: nothing in the first version is a trend.

- **Type:** IBM Plex Sans and IBM Plex Mono, served by the app. Mono only for numbers, commits, paths and code. supertool's Poppins has no Cyrillic, so Ukrainian text there falls back to another font.
- **Sizes:** 28 title, 18 section, 16 card title, 14 text, 13 notes and code. Line height 20 px for text and code.
- **Density:** a merged row is about 67 px high, so a day with 12 rows takes about one screen of a 1440 × 900 window. Spacing is in steps of 4.
- **Colour has a meaning or is not there.** Blue is the one main action, amber is waiting, red and green are the diff and the status of an item. The values are in [docket.css](mockups/docket.css).

## Accessibility

- Target: WCAG 2.2 AA. Colour is never the only sign: diff lines have `+` and `−`, statuses have a word.
- One `h1` per page. Groups of the queue are headings, so a screen reader can jump between days.
- Everything works from the keyboard, focus stays visible, and after a decision the focus goes to the next row.
- Buttons are 44 px high on a phone.

**Checked on the mockups:** the contrast of all token pairs in both themes (text at least 4.5:1, borders of controls at least 3:1); axe on six pages, two themes and two widths (1440 and 412 px) with no violations and no sideways scroll; every page looked at by eye in both widths, in at least one theme each. **Not checked:** a screen reader, keyboard use, 200 % zoom.

## Text

Short sentences in the words of the product: "wait for you", "merged without you", "quiet". No internal terms of afk except the label names the user meets on GitHub. The Ukrainian version speaks to the user as «ти».
