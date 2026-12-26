# Design

## One rule, two readers

`hidden-characters.ts` and `MarkedText` move from `packages/shared/ui/src/diff-file/` to `packages/shared/ui/src/hidden-characters/`, because they no longer belong to a diff. The pattern of a hidden character stays there once. A diff asks for every one of them, as today, so its marks and its counts do not change. A text around the diff uses the same pattern, but first steps over a line break (U+000A, or U+000D with U+000A) and a whole emoji. This is the default of `MarkedText`; the diff says that it wants all, so a new place cannot forget the rule for texts.

A third function gives plain text with the codes, from the same parts. `MarkedText` and it must not have a second pattern.

## What a whole emoji is

`\p{RGI_Emoji}`, the list of Unicode, and not a rule such as "a joiner between two pictures". Tag characters after a black flag can carry a hidden text, and only the list tells a real flag from that. An emoji that a browser does not know yet, or one that is written without its U+FE0F, gets marks. That is the safe side, and it is accepted.

The property needs the flag `v`. The browsers of today have it, but the compiler refuses it in a literal for the target ES2022: build the pattern with `new RegExp(…, 'gv')`, or show that a higher `target` changes nothing else. Do not write a list of emoji and add no package.

## Marks in Markdown

The marks are made after Markdown is read, on the texts of the tokens. Replacing characters before that would change where a bare address ends and what a link opens. Every place that returns `token.text` or `token.raw` goes through `MarkedText`: `MarkdownTokens` (text, escape, codespan, image, the default), `MarkdownLink` (`raw`), and `MarkdownBlocks` (code, the default).

`marked` 18.4.4 loses characters in two places. Both were tried with 60,000 random texts:

- `Lexer.lex` and `Lexer.lexInline` turn a lone U+000D into a line break. Its public methods `blockTokens` and `inlineTokens` do not. So Docket replaces U+000D with U+000A by U+000A itself, calls `blockTokens` and then `inlineTokens` for each entry of `inlineQueue`, which is what `lex` does. With this only the next point was lost. One function in `markdown-line` or next to it does it for the line and for the text.
- The tokenizer trims a heading with `trim()`, and for JavaScript U+FEFF, U+000B and U+000C are white space. A `Tokenizer` of its own for `heading` takes only spaces and tabs off.

The same `trim()` stands in Docket: `check-has-text.ts`, `check-is-shown.ts`, the empty head cell in `MarkdownTable`, and `trimEnd()` in `MarkdownBlocks`. There a hidden character is something to show. Ask the shared rule and do not write a second list.

What is not shown today stays so and needs no mark: the title of a link, the address behind the words of a link, the language of a code block.

## Values inside a message

An id is a free text of the review, a directory comes from the config of the repository, and the name of a spec from a path; each can have a hidden character.

- `<names>` and `<paths>` in `item.json` become empty tags that the code fills with a node, as `<context>` in `item-page.json` already does. The raw values `specNames` and `directories` leave both message files, so nobody can show them by accident.
- For ids and for the name of the address the whole translated sentence goes through `MarkedText`. The words of Docket have no hidden character, so only the value can get a mark, and the messages stay as they are.

## Plain text

No text of GitHub is in a label today: the names of the links come from their content, which has the marks. What can only be plain text is the title of the tab and the label of the skeleton. Both take the name and the number from the address, which anyone can write into a link. They get the codes. `apps/web` may not import `@docket/ui` beyond its styles, so the route takes the function through `@docket/surfaces/src/item/lib/`. The request to the API keeps the raw values.
