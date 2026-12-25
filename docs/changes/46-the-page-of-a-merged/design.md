# Design

The API stays as it is: `MergedItemResponseDto` has everything the page needs.

## Reading Markdown

**`marked`, only its lexer.** `Lexer.lexInline(text)` gives a tree of tokens; `MarkdownLine` turns it into React elements. No HTML is made, so there is no `dangerouslySetInnerHTML` and no sanitizer. It has no dependencies and its own types, and the block lexer is there when D9 needs Markdown blocks. `react-markdown` brings a tree of packages and would have to be cut down to one line; own patterns would get nested marks wrong. Take the newest stable version that the minimum release age of pnpm lets in. The behaviour below was tried with 18.4.4 on 2026-12-25.

`MarkdownLine` is in `packages/shared/ui/src/markdown-line/`: it knows no reason and no API, and D9 needs it too. It renders the inline content only; the caller owns the element around it and its `lang`.

| Token | Shown as |
|---|---|
| `strong`, `em` | the element, with its `tokens` inside |
| `codespan` | `code` with `text` |
| `escape`, `text` | `text`; character references such as `&amp;` stay as written |
| `link` | `a` with its `tokens`, if the address passes |
| `image` | `a` with `text` as plain text, if the address passes. Its `tokens` can hold a link, so they are not used |
| everything else (`html`, `del`, `br`, a refused address) | `raw` |

- **The address:** `new URL(href)` without a base, and the protocol is `http:` or `https:`. Without a base a relative address and `//host` throw and are refused. The `href` of the element is the `href` of the parsed URL, not the text: `http:x.example` would otherwise be a relative address on a page served over `http`.
- **No link in a link:** an image inside a link shows only its `text`.
- **A name for every link:** when the text that would be shown is empty or only white space, the link shows its address. Check the text, not the number of tokens: `[](https://a.example)` has no tokens, but `[![](https://a.example/b.png)](https://d.example)` has an image token with an empty text.
- Bare addresses arrive as `link` (`www.` with `http://`), a mail address with `mailto:`, which is refused and so stays text.

## Page

`ItemContent` chooses by `answer.state`: the merged form gets one component of its own, so `ItemHead` and `StoryReview`, which know the reasons of an open pull request, stay as they are. From top to bottom: head, questions, changed specs, deviated items, the sentences about the review. This is the order of the story and of `docs/design/README.md`. A part is shown by its reason in `reasonList`, not by the length of its list.

- `ReasonText` of the entity gives the words of the reasons, `RequirementList` and `ReviewLine` the deviated items (`group` is `DEVIATED`).
- The state of the review has no age here and other words than for an open one: "not reviewed yet" would be wrong after a merge.
- "The review cannot be read" has two causes: `headReview.state` is `NOT_READABLE` when the verdict is unknown; otherwise only the data of the story is broken, and the head may rightly say "Review passed" next to it.
- The time uses `DATA_TIME_FORMAT`.
- Groups of questions are runs of neighbours with the same heading, because the order of the API must hold. A question without a heading gets our own one, so it does not seem to belong to the group above.

## Quiet line that stays open

`docs/specs/item/spec.md` promises that the queue is where the user left it. A quiet title now opens a page of the app, the queue unmounts, and `Disclosure` would forget that it was open; the list would be shorter and the place wrong. So the days whose quiet line is open are kept outside the screen: the module of the route `/` in `apps/web` owns them for the life of the tab, not a `useState` in `HomePage`, which unmounts together with the queue, and passes them to `QueueScreen` as a prop, as it does with ports and links. `Disclosure` gets a callback for a toggle next to `defaultOpen`. They must be known at the first render, because the scroll position is restored right after it. Nothing is stored: a reload starts closed.

## Link to GitHub

The rows led to GitHub and now lead to Docket, so the page has the link "Open on GitHub" of the mockup, as a plain link among the facts. Without it a quiet pull request could no longer be reached from Docket.

## Differences from the mockup, for the PR body

No ticks, no "Issue", no panel and no second column (story). The other reasons stand below the title. The time of the merge is a date, not "yesterday". A spec is linked by its name, not its path, because the answer has only the name, and for a moved spec that is the old one. Texts are the full ones of the pull request; the mockup shortened them.
