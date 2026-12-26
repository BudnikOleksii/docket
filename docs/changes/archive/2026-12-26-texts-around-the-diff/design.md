# Design

## One pattern, two readers

`hidden-characters.ts` and `MarkedText` move from `packages/shared/ui/src/diff-file/` to `packages/shared/ui/src/hidden-characters/`, because they no longer belong to a diff. The pattern of a hidden character stays there once. A diff asks for every one of them, as today, so its marks and its counts do not change. A text around the diff uses the same pattern, but first steps over a line break (U+000A, or U+000D with U+000A) and a whole emoji. This is the default of `MarkedText`; the diff says that it wants all, so a new place cannot forget the rule for texts.

Two functions stand next to the reader for a text and use its parts: "has this text a hidden character", which both components of Markdown ask, and the plain text with the codes. Neither has a second pattern.

## What a whole emoji is

`\p{RGI_Emoji}`, the list of Unicode, and not a rule such as "a joiner between two pictures". Tag characters after a black flag can carry a hidden text, and only the list tells a real flag from that. An emoji that a browser does not know yet, or one that is written without its U+FE0F, gets marks. That is the safe side, and it is accepted.

The property needs the flag `v`. The browsers of today have it, but the compiler refuses it in a literal for the target ES2022: build the pattern with `new RegExp(…, 'gv')`, or show that a higher `target` changes nothing else. Do not write a list of emoji and add no package.

## Markdown with a hidden character

A text for `MarkdownLine` or `MarkdownText` that has a hidden character, by the rule for a text, is shown whole as it is written, through `MarkedText`. Any other text is Markdown as today. Nothing checks what Markdown would lose (owner comment `C3`, which replaces `C1` and changes `B2`). `marked` stays as it is: Docket calls `Lexer.lexInline` and `Lexer.lex` as today and replaces no part of them.

Both components decide on the original text, before the lexer: `marked` replaces a lone U+000D, so its tokens no longer tell. In `MarkdownText` the decision also comes before the early return for a text that shows nothing, because `trim()` takes U+FEFF for white space.

**Look of the text as written.** It keeps spaces and line breaks (`white-space: pre-wrap`, as `.raw`; the `pre-line` of `.text` would collapse spaces) and wraps long words. U+000D with U+000A is written as U+000A, so no U+000D reaches the page. In `MarkdownLine` it is a `span`, because the element around a line belongs to the caller; in `MarkdownText` it is one paragraph inside the element with the class `text`. It has no link, no heading and no other element of Markdown, also with `isWithoutLinks`.

**Marks on tokens.** A text that stays Markdown can still show a hidden character, in two cases, and both are in the `text` of a `text` token. So `MarkdownTokens` gives that text to `MarkedText`, and no other place needs it.

- A character reference: `marked` 18.4.4 decodes `&#x200b;` there, also in bold, in a heading, in a cell and in the words of a link. In code, a code block, an address, a title, the language of a code block and the description of an image it does not decode it. There the reference stays visible as it is written, as today, and gets no mark.
- An emoji that Markdown splits: `*`, U+FE0F, U+20E3, ` a*` has no hidden character, because the emoji is whole, so it is read as italic. Its U+FE0F then stands without its `*` and gets a mark. The owner accepted this (`C2`). With a hidden character elsewhere in the text, the text is shown as written and the emoji is whole.

A decoded character in a place that is not shown needs nothing (`C3`): `[&#xfeff;](https://a.example)` shows its address, as today.

## Values inside a message

An id is a free text of the review, a directory comes from the config of the repository, and the name of a spec from a path; each can have a hidden character.

- `<names>` and `<paths>` in `item.json` become empty tags that the code fills with a node, as `<context>` in `item-page.json` already does. The raw values `specNames` and `directories` leave both message files, so nobody can show them by accident.
- For ids and for the name of the address the whole translated sentence goes through `MarkedText`. The words of Docket have no hidden character, so only the value can get a mark, and the messages stay as they are.

## Plain text

No text of GitHub is in a label today: the names of the links come from their content, which has the marks. What can only be plain text is the title of the tab and the label of the skeleton. Both take the name and the number from the address, which anyone can write into a link. They get the codes. `apps/web` may not import `@docket/ui` beyond its styles, so the route takes the function through `@docket/surfaces/src/item/ui/` (the segment `lib` may not import `@docket/ui`). The request to the API keeps the raw values.
