# Design

## The answer

`GET /api/items/:owner/:repo/:number` gets one more field, always present:

```
storyReview: {
  state: 'NO_REVIEW' | 'NO_STORY' | 'NOT_READABLE' | 'LISTED',
  url: string | null,            // the comment; null only with NO_REVIEW
  itemList: [{                   // empty unless LISTED
    id, text, status, note: string | null,
    group: 'DEVIATED' | 'OPEN' | 'CLAIM' | 'REST',
    isClaim: boolean,
    proofList: [{ kind: 'FILE' | 'CI' | 'DIFF' | 'REPORT' | 'OTHER',
                  text,          // as the review has it
                  place: { path, startLine, endLine, url } | null }]   // only with FILE
  }]
}
```

- **A field of its own, not a part of `headReview`.** The two answer different questions: a review with the verdict `pass` and broken data is `PASSED` there and `NOT_READABLE` here. `headReview` and the page that shows it stay as they are.
- **`OTHER`** is the evidence that has none of the four forms. It has a kind so that the page does not guess from an empty `place`.
- **`isClaim` and `group` are both sent.** An unclear item whose only proof is `REPORT` is a claim, but stands with the open ones.
- **`status`** has the values of `scripts/afk/story-review.mjs` (`done`, `not-a-requirement`, …). A second set of names would only need a table between them.
- `text` is what the review holds: `scripts/afk` cuts it at 140 characters. The full text is in the story and would need more data.
- `url` is `<url of the pull request>#issuecomment-<id>`.
- The codes are in `@docket/config`, `src/item/`, in the order in which the groups are shown.

## Which state

1. No review of the head commit by a trusted author (`getLatestReview`): `NO_REVIEW`.
2. The existing `isReadable` is false: `NOT_READABLE`. That is broken or missing data of a story, broken data outside of one, or an unknown verdict.
3. The marker has no `story`: `NO_STORY`.
4. Otherwise `LISTED`.

## Where the rules are

`api-boundaries/module-isolation` lets `modules/item` import only the module and the service of `modules/queue`. So the queue reads the comment (state, address, items with `evidenceList` and `testList`), and `QueueService.fetchPullRequest` hands it over. `modules/item` makes the proofs, claims, groups and order in pure functions, as it does with the groups of files.

## Address of a place

A place is `path:line` or `path:start-end`, the form that `LOCATION_PATTERN` in `scripts/afk/story-review.mjs` accepts: the path has no space and no colon, lines start at 1. A range that ends before it starts is `OTHER`.

The address is `<repository>/blob/<sha>/<path>#L<start>`, with `-L<end>` when the end is another line, and each part of the path encoded. The reviewed commit is the head, because only a review of the head counts. GitHub shows Markdown rendered, where a line has no anchor, so `.md` and `.mdx` get `?plain=1` before the `#` ([GitHub Docs](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-a-permanent-link-to-a-code-snippet)).
