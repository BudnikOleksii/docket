# Design

Everything here was tried with `marked` 18.4.4, which stays as it is: Docket calls `Lexer.lexInline` and `Lexer.lex` as today.

## Titles

`title` is on the `link` and the `image` token. It is empty, `null` or missing when there is none, and `"  "` for a title of two spaces. Only a title with a character that is not white space gets parentheses, so that no "a ( )" appears; such a title is shown as it is, not trimmed. The title is in the text and not in an attribute, so touch, keyboard and print have it too.

**Outside the link.** The title of the outer link stands behind the `a` element, so the name of the link stays what it is today. The title of an image inside a link cannot be outside it: it follows the description.

**A link whose only content is an image without a description** shows its address today, because `checkHasText` finds no words. Without care the title of that image would be lost there. So the address is followed by the titles of the images in the link, in their order, also when an image is inside bold. Do not make `checkHasText` count a title: the address would disappear. Do not render all children behind the address either: a decoded U+FEFF in them would get a mark that is not there today.

**A refused address** shows `raw`, which has the title already. It gets no second one. The same is true of an image in the description of an image: the description is shown as `text`, which is its source.

## Words of a code block

They are `lang` of the `code` token: trimmed, without the backslash before a mark, with character references as they are written. An indented block has no `lang`, a fence without words an empty one. They are plain text and not Markdown. The existing rule of a hidden character comes before the lexer, so neither they nor a title needs `MarkedText`.

The line is a `p` of its own before the `pre`, in the font of code (`--type-code`) and with the small gap `--space-4` to the block, so that it reads as belonging to it and not as a paragraph of the author. It is outside the `pre`, which scrolls: there a long line would be out of sight. It has `white-space: pre-wrap`, as `.raw` has: under the `pre-line` of `.text` several spaces in the words would look like one. The gap needs a selector that wins over `.text li > * + *`, as `.text .box` has.

## Cells of a row

No token has the extra cells, and `marked` exports no function that splits a row. The table is compared with its own `raw`: the lines of `raw` after the first two are the rows, and the number of cells of each is compared with `header.length`. The count follows the rule of the library:

1. a `|` ends a cell unless an odd number of backslashes stands before it; code changes nothing;
2. the part before the first `|` and the part behind the last one are no cells when they have only spaces and tabs. Only one part at each end is left out, so `| c | |` has two cells.

Replacing each backslash with the character behind it by a letter, then splitting at `|`, gives exactly this. 200,000 random rows gave the same number as `marked`. `raw` may end with a line break, which gives an empty line with no cell.

The count is a pure function in its own file. **Its test asks the library too**, so an update of `marked` that changes the rule is noticed: a row as the head of a table, with a line of dashes for `n` cells, is a table for `marked` only when the row has exactly `n` cells. This holds only for a row that opens no other block: as a head, a row that starts with a code fence, the mark of a list, `>`, `#` or four spaces is not a table. Such rows stay out of the comparison, also when it makes its rows at random.

The table as written is the paragraph with the class `raw` that every construct without a rule has already: it keeps the line breaks and wraps. `raw` of a table in a quote or an item is without the `>` and the indentation, as for HTML there today.
