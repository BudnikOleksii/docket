# Design

## One pattern, three readers

`hidden-characters.ts` and `MarkedText` move from `packages/shared/ui/src/diff-file/` to `packages/shared/ui/src/hidden-characters/`, because they no longer belong to a diff. The pattern of a hidden character stays there once. A diff asks for every one of them, as today, so its marks and its counts do not change. A text around the diff uses the same pattern, but first steps over a line break (U+000A, or U+000D with U+000A) and a whole emoji. This is the default of `MarkedText`; the diff says that it wants all, so a new place cannot forget the rule for texts.

The check below needs a third reader: every character of the pattern, also inside a whole emoji, but no line break. It is used only to compare, never to make a mark. One more function gives plain text with the codes, from the parts of the rule for a text. None of them has a second pattern.

## What a whole emoji is

`\p{RGI_Emoji}`, the list of Unicode, and not a rule such as "a joiner between two pictures". Tag characters after a black flag can carry a hidden text, and only the list tells a real flag from that. An emoji that a browser does not know yet, or one that is written without its U+FE0F, gets marks. That is the safe side, and it is accepted.

The property needs the flag `v`. The browsers of today have it, but the compiler refuses it in a literal for the target ES2022: build the pattern with `new RegExp(…, 'gv')`, or show that a higher `target` changes nothing else. Do not write a list of emoji and add no package.

## Marks in Markdown

The marks are made after Markdown is read, on the texts of the tokens. Replacing characters before that would change where a bare address ends and what a link opens. Every place that returns `token.text` or `token.raw` goes through `MarkedText`: `MarkdownTokens` (text, escape, codespan, image, the default), `MarkdownLink` (`raw`), and `MarkdownBlocks` (code, the default).

`marked` stays as it is: Docket calls `Lexer.lexInline` and `Lexer.lex` as today and replaces no part of them (owner comment `C1`).

## Markdown that would lose a hidden character

`marked` 18.4.4 loses some hidden characters: it turns a lone U+000D into a line break, takes U+FEFF, U+000B and U+000C off the edges of a heading, and drops the cells of a row that are more than the head has. Others are read but not shown by Docket: in the title of a link, in the address behind other words, in the language of a code block, in the label of a reference. For all of them there is one rule and no list of cases: the whole text is shown as it is written.

1. Take the hidden characters of the original text, by the rule for a text. If there are none, show Markdown; nothing else is checked. So an emoji alone never leads to the text as written.
2. Read the text with the unchanged lexer. Make two lists with the third reader, which also takes the characters inside a whole emoji: one of the original text, one of the strings that the components would show, each in its order.
3. If the two lists are equal, show Markdown with marks. If not, show the original text through `MarkedText`.

Step 1 takes the original text and not `token.raw`: there `marked` has already replaced U+000D. Step 2 takes only what is shown, and not every field of a token: `href`, `title` and `lang` hold characters that nobody sees. The lists are compared in their order and not by their length.

The lists of step 2 must not come from the rule for a text. Markdown can split an emoji, and then that rule skips its U+FE0F in the original but finds it in what is shown, where it can stand in for a lost one. In `*`, U+FE0F, U+20E3, ` a* [b](https://a.example "t`, U+FE0F, `")` both lists would be `[U+FE0F]`, and the one in the title would disappear. With the third reader the original has two and the shown strings one, so the line is shown as written.

Step 2 is a function next to each component (`markdown-line` for the tokens of a line, `markdown-text` for the blocks, which uses the first one). It decides with the helpers that the components use (`getWebAddress`, `checkHasText`, `checkIsShown`), and the two must agree. A table-driven test renders each form of block with a hidden character at both edges and in the middle, and compares the marks on the page with the hidden characters of the text. So neither a change of a component nor an update of `marked` can bring a silent loss.

**Addresses.** `[b](https://a.example/x`, U+200B, `y)` shows only "b", and `[](…)` with this address shows it with `%E2%80%8B`. In both the character would not be seen, so the text is shown as written and has no link. `C1` makes no exception for an address. A bare address keeps its link, because its words show the mark; the address that it opens does not change.

**White space of Docket.** `check-has-text.ts`, `check-is-shown.ts` and the empty head cell in `MarkdownTable` use `trim()`, and `MarkdownBlocks` uses `trimEnd()`. For JavaScript U+FEFF, U+000B, U+000C, U+2028 and U+2029 are white space. These places ask the shared rule: a hidden character is something to show and is not cut off. So a text, a head cell or the words of a link that have only U+FEFF stay Markdown with a mark. Only what `marked` itself drops leads to the text as written.

**Look of the text as written.** It keeps spaces and line breaks (`white-space: pre-wrap`, as `.raw`; the `pre-line` of `.text` would collapse spaces) and wraps long words. U+000D with U+000A is written as U+000A, so no U+000D reaches the page. In `MarkdownLine` it is a `span`, because the element around a line belongs to the caller; in `MarkdownText` it is one paragraph inside the element with the class `text`. It has no link, no heading and no other element of Markdown, also with `isWithoutLinks`.

**Accepted.** Markdown can split a whole emoji: `*`, U+FE0F, U+20E3, ` a*` is italic, and its U+FE0F then gets a mark. Another hidden character that is shown changes nothing: the text stays Markdown. An emoji in a place that is not shown, for example "⚠️" in the title of a link, leads to the text as written when there is also a hidden character anywhere in the text, although only a part of an emoji would be missing. Both are a mark too many or a text without Markdown, which `C2` allows; neither loses a hidden character.

Without a hidden character in it, what is not shown today stays so: the title of a link, the address behind its words, the language of a code block, and the cells that a row has more than the head.

## Values inside a message

An id is a free text of the review, a directory comes from the config of the repository, and the name of a spec from a path; each can have a hidden character.

- `<names>` and `<paths>` in `item.json` become empty tags that the code fills with a node, as `<context>` in `item-page.json` already does. The raw values `specNames` and `directories` leave both message files, so nobody can show them by accident.
- For ids and for the name of the address the whole translated sentence goes through `MarkedText`. The words of Docket have no hidden character, so only the value can get a mark, and the messages stay as they are.

## Plain text

No text of GitHub is in a label today: the names of the links come from their content, which has the marks. What can only be plain text is the title of the tab and the label of the skeleton. Both take the name and the number from the address, which anyone can write into a link. They get the codes. `apps/web` may not import `@docket/ui` beyond its styles, so the route takes the function through `@docket/surfaces/src/item/lib/`. The request to the API keeps the raw values.
