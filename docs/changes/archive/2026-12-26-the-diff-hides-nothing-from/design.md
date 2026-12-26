# Design

## Which characters are hidden

One pattern in `packages/shared/ui/src/diff-file/`, by Unicode property and not by a list of codes, so that nothing is forgotten:

- `Cc` without the tab: control characters, also a carriage return. In a diff the line break separates the lines and never counts. In a path it is a control character like the others and gets a mark.
- `Cf`: the characters that control the direction (U+061C, U+200E, U+200F, U+202A to U+202E, U+2066 to U+2069), U+200B to U+200D, U+2060, U+FEFF, the soft hyphen, the tag characters.
- `Default_Ignorable_Code_Point`: what a browser draws as nothing although it is a letter or a mark, for example U+3164 and the variation selectors.
- U+2028 and U+2029: they end a line for JavaScript, and nobody sees them.

A combining accent is visible and is not hidden. A space of another width has a width and is not hidden either. Two results are accepted: an emoji with U+FE0F or U+200D gets marks, and a file with Windows line ends gets U+000D at the end of each line, because both are in the wording of the story. The pattern reads code points (flag `u`); the code has at least four hexadecimal digits, in capitals.

## The mark replaces the character

The character itself is not in the page: the element of the mark holds only the text `U+202E`. So the character cannot turn anything, in the browser or in what a screen reader gets, and no `unicode-bidi` is needed. The mark is a plain `span`, not `bdi` and not isolated: an isolated mark is neutral, and between two Hebrew words it would let the second one move in front of the first. Its text begins with a Latin letter, which keeps them apart.

The mark has a border and the colours `warning-container` and `on-warning-container`, a pair that the contrast test knows. No new token. It does not break inside.

## Who makes the marks

`DiffFile` does it for paths, lines and the title of a hunk. `renderHunkTitle` gets the context as a node that already has its marks, or `null` when there is none, so a caller cannot show the raw text by accident. In `RiskyFile` the tag `<context>` of the message then shows this node; the value `text` leaves both message files.

`DiffFile` holds no text. It gets two more things from the caller:

- a function that gives the words for the number of hidden characters, called with the number and whether it is only a lower bound;
- the content for a diff that is not complete. `children` stays the content for no diff.

The number is counted in the raw texts: both paths and the whole `patch`. A line break does not count, and the numbers in the head of a hunk have no such character, so this is the number of marks when the lines are shown. When they are not shown, it says "at least": Docket did not get the rest. `FileGroup` uses the same function, exported from the directory of `DiffFile`, and says the number of files, always and not only when it is folded: a head that changes its words when it opens would be harder to trust.

## When a diff is complete

The parser reads both counts of the head of a hunk; a missing count is 1. It takes lines by their sign until both counts are used up. After that only a new head, the mark `\ No newline at end of file` or the end may follow. Then the added and deleted lines of all hunks must be equal to `addedCount` and `deletedCount`: this finds a cut between two hunks. The parser gets these counts as parameters.

There are three results: no diff (`null` or an empty text) shows `children`, a complete diff shows its lines, and every other text is "not complete". A text that does not start with a hunk belongs to the last one; until now it showed "There is no diff". GitHub does not send such a text, and "not complete" is true for it.

Limit: a cut in the middle of the last line leaves all counts right and is not found. Nothing in the answer of GitHub shows it.

Some existing tests and the story `LongLine` have heads or counts that do not match their lines. Correct their input, never the check.
