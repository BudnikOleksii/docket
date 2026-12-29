# packages/shared/ui

`@docket/ui`: tokens, fonts, global styles and the shared components. No barrel file: import `@docket/ui/src/<component>/<Component>`. An app takes only `src/styles`.

## Styles

- `src/styles/_colors.scss`: every colour once, as `light-dark(<light>, <dark>)`. `data-theme` on `html` only fixes the `color-scheme`.
- `src/styles/_sizes.scss`: spacing, type, radii and the heights of controls. The breakpoints are here, so a component needs no media query for them.
- `src/styles/fonts.scss`: the six font files. An entry imports it next to `index.scss`.
- A new colour goes into the table of `src/styles/color-contrast.test.ts` with the backgrounds it is meant for, or into its list of exceptions. Otherwise that test fails.
- **A control with a border may stand on `background`, `surface` and `surface-container`, not on `surface-container-high`:** `outline` has less than 3:1 there.
- `outline-variant` is a divider, never the border of a control.

## Components

- A component holds no text: the caller passes it, already translated.
- `Typography` separates the look (`variant`) from the element (`as`).

- `Alert`: the tone decides the role, `status` for a success and a warning and `alert` for an error. Its button takes the text colour of the tone. With a `ref` it can take the focus.
- `Button` with `aria-disabled` does nothing, looks disabled and keeps the focus. Use it for a button that is disabled by its own press; `disabled` would take the focus away.
- `getButtonClassName` gives a link of the app the look of a button. `Button` with `href` is a plain link and loads the app again.
- `Checkbox` stands before a text of the caller and takes its name from it (`labelledBy`). Its area is larger than its box and does not move the text.
- `DecisionPanel` stands around the content of a page: a column beside it from 1024 px on, below that a bar at the bottom. The bar goes over the padding of the page, `--space-16` at the sides and `--space-64` below, and is at most half as high as the window; the scroll margin of the content relies on that. `otherAction` comes after the action and its explanation; two buttons share a line of the bar when both fit.
- `Dialog` is open for as long as it is rendered. It is the native modal dialog, so the browser keeps the page behind it out of reach, closes it with Escape and gives the focus back. jsdom has none: `vitest.setup.ts` has a small stand-in, and the behaviour is checked in Storybook and e2e.
- `Disclosure` forgets its state when it goes away. A page that needs it again takes it from `onToggle` and gives it back as `defaultOpen`. It opens a shown one with a higher `openRequestCount`.
- `DiffFile` reads the hunks of a unified diff itself. It shows the lines only when they match the counts in the head of each hunk and of the file, because a part of a diff would look like all of it. Otherwise it shows its children (no diff) or `notCompleteContent` (a part, or something else).
- **What is hidden stands once, in `src/hidden-characters/hidden-characters.ts`, with two readers.** `MarkedText` takes the one for a text: a line break and a part of a whole emoji (the list `RGI_Emoji` of Unicode) are not hidden. `DiffFile` passes `isEveryCharacterMarked` and marks them too. Where only plain text is possible, as in a label, `formatHiddenCharacters` puts the code there.
- In a path, a line and the context of a hunk `DiffFile` shows a hidden character as a mark with its code (`MarkedText`); the character itself never reaches the page. The mark is not isolated and no `inline-block`, or words of a right-to-left language would change their order around it. `renderHunkTitle` gets the context as a node with its marks. `getHiddenCharacterNote` gives the words for the head; what surrounds the file counts with `getHiddenCharacterCount`.
- `ItemList` shows either the proofs of an item or the badge of a claim, never both; its type says so. The heading and the fold belong to the caller.
- `TextInput` is one line with a label and a note, by the rules of `Textarea`. Its note can be an element, for example an alert. It sends nothing: Enter belongs to the caller.
- `Textarea` has its label and its note. `readOnly` keeps the focus, `disabled` would take it away.
- `TopBar`: a page wider than the queue passes `isWide`. The caller gives each link its word, the component that renders it and its `aria-current`; the bar knows no router.
- `MarkdownLine` shows one line of Markdown from GitHub. It makes React elements from the tokens of `marked`, never HTML, and links only an `http` or `https` address. The element around it and its `lang` belong to the caller. Inside a link the caller passes `isWithoutLinks`: the line then has the same words and no link.
- **`MarkdownLine` and `MarkdownText` show a text with a hidden character whole as it is written**, with marks and without Markdown. They decide on the original text, before the lexer, because `marked` replaces a lone U+000D. The lexer itself stays unchanged. In every other text only a `text` token can still give a hidden character, from a character reference or an emoji that Markdown splits, so `MarkdownTokens` passes it to `MarkedText`.
- `MarkdownText` shows a whole Markdown text by the same rules; it takes the marks of a line from `markdown-line`. The caller passes `startHeadingLevel`, the level of the highest heading, and owns the element around the text and its `lang`. A new line in a paragraph is a line break, as in a comment on GitHub.
- **What Markdown leaves out is shown as text.** The title of a link or an image stands behind its words in parentheses, outside the link; that of an image in a link stays inside it. The words behind the opening of a code block are a line above it. `marked` drops the cells that a row has more than the head, so such a table is shown as it is written; `get-cell-count.ts` counts by the rule of the library, and its test asks the library too.
- `RadioGroup` is a `fieldset` with native radio buttons, so the browser gives the arrow keys and the one stop of Tab. Its title looks like a section and is a `legend`, no heading. An option can have a `lang` of its own.
- `Skeleton` is hidden from assistive technology: the caller puts a `role="status"` with a name around the group.

## Tests

- Only `test/` may use a module of Node. `test/read-recorded-files.ts` reads the recorded diffs of the API; `turbo.json` names these files as inputs of `test`.
- Roles, links, the keyboard and state: `<Component>.test.tsx` next to the component, in jsdom.
- Sizes, borders, computed colours and font faces: the `play` function of the story in `apps/storybook/src/stories/`.
- The theme and the origin of the fonts in the built app: `apps/e2e/src/specs/`.
