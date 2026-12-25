# Design

## The answer

`GET /api/items/:owner/:repo/:number` gets a second form. The new field `state` tells them apart; apart from it the answer for an open pull request does not change.

```
200 { state: 'OPEN', …as today }
  | { state: 'MERGED',
      repository: CheckedRepositoryDto, number, title, url,
      headSha,                       // the merged commit
      mergedAt,
      fileCount, lineCount: number | null,
      reasonList: ReasonDto[],       // as in the row of the queue; empty for a quiet one
      questionList: [{ text, heading: string | null }],
      changedSpecList: [{ capability, url }],
      headReview, storyReview }      // the same DTOs as for an open one
```

- **`ItemResponseDto` keeps its name** and gets `state`; the new one is `MergedItemResponseDto`. The route answers with `oneOf` and the discriminator `state`, as `reasonList` of the queue does with `code`. The two values are `ITEM_STATE` in `packages/shared/config/src/item/item-state.ts`.
- **`headSha` is the merged commit**: the last commit of the branch, as `docs/specs/queue/spec.md` defines it, and not `merge_commit_sha`. The review names this one.
- `ReasonDto`, its parts and the schema of the list are now used by two modules, so they move from `modules/queue/dtos/` to `src/shared/dtos/`, as `waiting-reason.dto.ts` did. Class names stay, so the contract of the queue does not change.

## Reasons and what they count

The answer and the row must not disagree, so one function in `merge-reasons.ts` gives the questions, the changed specs and the reasons made from them, and `getReasonList` of the row uses it too.

- **A dependency bot has no reason, so its answer has no questions and no specs either.** The bodies of Renovate have unticked boxes (`rebase-check`); a page that called `getQuestionList` directly would list them for a quiet pull request.
- `getQuestionList` returns `{ text, heading }`. The heading is the last entry of `headingList` in the state of the reader, taken when the box is read. That list already ignores headings in code blocks, comments and quotes. The heading comes without its `#` marks, also the closing ones (`## Open ##`), and otherwise as raw Markdown. A heading without text gives `null`. A paragraph underlined with `===` (level 1) or `---` (level 2) is a heading too, with its lines joined by a space; a table, HTML, a quote or a list item above `---` is not. The rule for excluded sections stays as it is, but it now sees underlined headings, so the number in the queue follows them too.
- `getChangedCapabilityList` becomes `getChangedSpecList` with `{ capability, path }`, in the same order as today (`toSorted` of the names by code unit, no `localeCompare`). `path` is the new path of the file. For a moved spec the capability is the old name, as in the reason.

## Address of the diff of a file

`<url of the pull request>/files#diff-<SHA-256 of the path, hex>`, in `modules/item`. GitHub does not document this form. It was checked on 2026-12-25 on the page of the real #196: the address of `docs/specs/settings/spec.md` is there, and for all 19 moved files it is made from the new path, never from the old one. If GitHub changes it, the link still opens the list of files.

## Line counts of merged files

- `fileSchema` of a merged pull request gets **optional** `additions` and `deletions`; the port gives each merged file `lineCount: number | null`. They must be optional: `prepareStoredRepository` drops the time of a repository when one row does not parse, so a strict schema would empty the queue after the update while GitHub is down.
- `lineCount` of the answer is `null` as soon as one file has no count. A sum of the known ones would be a wrong number, for example when page 1 of the files is old and page 2 is new. A pull request without files has 0, which is true.
- **Nothing is read again for the counts.** The story allows no new request, and unlike diffs the counts block no decision. So there is no marker like `hasDiffs`, and the ETag is sent as before: after a 304 old files stay without counts until the merge leaves the window of 8 days.
- `patch` is still not kept for merged files. No migration.

## Where things are

`QueueService.fetchPullRequest` looks among the open pull requests, then among the merged ones that the reading keeps, and tags the state with `ITEM_STATE`. The window stays the one value it has. It is one day longer than the list of days, so an item can exist whose row is already gone; that is what "Docket keeps" means. `ItemService` turns each state into its DTO; the part for the review (`headReview`, `storyReview` with its proofs) is one function for both.

## Browser

No screen changes. `ItemAnswer` in `packages/shared/core/src/ports/backend-api.ts` gets the new form, and `ItemContent` shows `ItemNotKnown` for it until the next story. Without this the page would read `riskyFileList` of an answer that has none and break.
