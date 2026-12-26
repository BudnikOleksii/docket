# Design

## One rule, two readers

`hidden-characters.ts` and `MarkedText` move from `packages/shared/ui/src/diff-file/` to `packages/shared/ui/src/hidden-characters/`, because they no longer belong to a diff. The pattern of a hidden character stays there once. A diff asks for every one of them, as today, so its marks and its counts do not change. A text around the diff uses the same pattern, but first steps over a line break (U+000A, or U+000D with U+000A) and a whole emoji. This is the default of `MarkedText`; the diff says that it wants all, so a new place cannot forget the rule for texts.

A third function gives plain text with the codes, from the same parts. `MarkedText` and it must not have a second pattern.

## What a whole emoji is

`\p{RGI_Emoji}`, the list of Unicode, and not a rule such as "a joiner between two pictures". Tag characters after a black flag can carry a hidden text, and only the list tells a real flag from that. An emoji that a browser does not know yet, or one that is written without its U+FE0F, gets marks. That is the safe side, and it is accepted.

The property needs the flag `v`. The browsers of today have it, but the compiler refuses it in a literal for the target ES2022: build the pattern with `new RegExp(…, 'gv')`, or show that a higher `target` changes nothing else. Do not write a list of emoji and add no package.

## Marks in Markdown

The marks are made after Markdown is read, on the texts of the tokens. Replacing characters before that would change where a bare address ends and what a link opens. Every place that returns `token.text` or `token.raw` goes through `MarkedText`: `MarkdownTokens` (text, escape, codespan, image, the default), `MarkdownLink` (`raw`), and `MarkdownBlocks` (code, the default).

`marked` 18.4.4 loses hidden characters in three places:

- `Lexer.lex` and `Lexer.lexInline` turn a lone U+000D into a line break. Its public methods `blockTokens` and `inlineTokens` do not. So Docket replaces U+000D with U+000A by U+000A itself, calls `blockTokens` and then `inlineTokens` for each entry of `inlineQueue`, with `state.inRawBlock` set to `false` before each, which is what `lex` does. One function in `markdown-line` or next to it does it for the line and for the text.
- Both tokenizers of a heading, `heading` (`# a`) and `lheading` (underlined with `===` or `---`), call `trim()`, and for JavaScript U+FEFF, U+000B and U+000C are white space. A `Tokenizer` of its own takes only spaces, tabs and line breaks off in both. The rest of the two methods stays: the closing `#` of the first, the indentation of the next lines in the second.
- `table` takes a U+000D off that stands before the head row, and drops the cells of a row that are more than the head has. In `| 1 | 2 |` with U+FEFF behind it, this character is such a cell. The same `Tokenizer` compares the hidden characters of the token's `raw` with those of its cells, by the rule for a text. If one is missing, it returns `undefined`, and `marked` reads the lines as a paragraph. So the reader sees the mark and every cell. Any other table stays as it is, also one with too many cells and no hidden character in them.

A prototype with these three corrections lost no hidden character in 2,000,000 random texts and in 252 fixed ones (21 forms of blocks, each alone, in a quote and in a list, with U+FEFF, U+000B, U+000C and U+000D at both edges). Texts without a hidden character gave the same tokens as `Lexer.lex`. The fixed ones become a test of the package, so that an update of `marked` cannot bring a loss back.

A replaced `lheading` or `table` turns off a shortcut of `marked` for long items: one list item with 16,000 lines took 0.8 seconds instead of 0.02. Other texts of 60,000 characters took as long as before. This is accepted.

U+000D followed by U+000A behind the head row is a line break as everywhere else (behaviour 3 of the story): the table stays a table and has no mark.

The same `trim()` stands in Docket: `check-has-text.ts`, `check-is-shown.ts`, the empty head cell in `MarkdownTable`, and `trimEnd()` in `MarkdownBlocks`. There a hidden character is something to show. Ask the shared rule and do not write a second list.

What is not shown today stays so and needs no mark: the title of a link, the address behind the words of a link, the language of a code block, and the cells that a row has more than the head, as long as they have no hidden character.

## Values inside a message

An id is a free text of the review, a directory comes from the config of the repository, and the name of a spec from a path; each can have a hidden character.

- `<names>` and `<paths>` in `item.json` become empty tags that the code fills with a node, as `<context>` in `item-page.json` already does. The raw values `specNames` and `directories` leave both message files, so nobody can show them by accident.
- For ids and for the name of the address the whole translated sentence goes through `MarkedText`. The words of Docket have no hidden character, so only the value can get a mark, and the messages stay as they are.

## Plain text

No text of GitHub is in a label today: the names of the links come from their content, which has the marks. What can only be plain text is the title of the tab and the label of the skeleton. Both take the name and the number from the address, which anyone can write into a link. They get the codes. `apps/web` may not import `@docket/ui` beyond its styles, so the route takes the function through `@docket/surfaces/src/item/lib/`. The request to the API keeps the raw values.
