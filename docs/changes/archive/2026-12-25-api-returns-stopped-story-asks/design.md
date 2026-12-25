# Design

## The answer

`GET /api/items/:owner/:repo/:number` gets a third form, and the one for an open pull request one more field.

```
200 { state: 'OPEN', …as today, agentComment }
  | { state: 'MERGED', …as today }
  | { state: 'OPEN_ISSUE',
      repository: CheckedRepositoryDto, number, title, url,
      reason: WaitingReasonDto | null,
      waitingSince: string | null,               // null without a reason
      pullRequest: { number, title } | null,
      deviationList: [{ id, text: string | null, reason }],
      agentComment }

agentComment: { text, createdAt, url } | null
```

- `OPEN` and `MERGED` keep their values, so nothing changes for their readers.
- `text: null` of a deviation says that the text it was written for is not known.
- `agentComment` is the last report with "agent stopped" and the comment before the label with "question to answer"; `reason` says which. It is `null` when there is none, and with every other reason or none.
- `text` of a comment and `reason` of a deviation are the body without the marker line (`removeMarker`), otherwise unchanged. `url` is `<url of the issue or pull request it is on>#issuecomment-<id>`, so a comment has to keep where it came from when the lists of a story and its pull request are joined.
- The reason is the one of the issue itself, also when the queue shows its pull request instead, as `getReason` already does for a pull request.
- With several open pull requests of one story, `pullRequest` is the one with the highest number.

## Deviations

One list gives the ids of the card and the deviations of the answer, so they cannot disagree. An id stands where its first open deviation stands; its text and reason are those of its **latest** one, because a newer comment on the same requirement replaces the older.

The list does not depend on the reason: a story that waits with a question can have an open deviation too, although its card names no ids. Docket reads the comments of an issue only when it has a waiting label or an open pull request. For any other issue the list is empty, because the story allows no new request.

**The text is found by its hash.** The marker has `of=`, the first 12 hex digits of the SHA-256 of the requirement. Docket looks for a requirement with this hash in the current text of the issue, whatever its id is now: when the owner inserts an item above it, `A2` becomes `A3`, but its text is still the one the deviation was written for. `scripts/afk` calls such a deviation not current, which is another question. No match, no `of` or no text of the issue gives `null`.

`requirement-list.ts` in `modules/queue` repeats `parseStoryItemList` and `hashText`; no code is imported from `scripts/afk`. The contract test compares ids, texts and hashes.

## The comment before the label

An agent's comment is one by a login in `humans` with a marker of any kind, as `checkIsMarked` has it. "Before the label" means not later than the time since when the item waits with "question to answer": the last event of the label, or the creation of the item when GitHub has none. GitHub has whole seconds and afk comments first, so the same second counts as before. `checkIsAnswered` draws the line at the same place.

For a pull request the label is always its own. Its comments are looked at first; only when none of them counts, those of the story. This is different from "agent stopped", where both lists are one and the latest report wins, as on the card.

## The text of an issue

- `body` in `issueSchema` is **optional**, like the line counts: a strict schema would make every stored repository unreadable after the update while GitHub is down.
- Without more, a quiet repository would answer 304 for the list of issues, and the texts would stay unknown for as long as nothing changes there. So a stored page with an entry without the key `body` is asked for without its ETag, once. It is the same request, only its answer is complete. `fetchIssue` then stores the item again, because it differs from the stored one, and keeps its comments and events.
- No migration: the answers are `jsonb`.

## The branch prefix of the recorded files

The recorded `afk.config.json` is older than `project.branchPrefix`, so no recorded pull request belonged to an issue, and #230 would have no #231. The recording stays as it is: the fixture gateway adds `TOOLS-`, which the scripts of afk held in their code that day. The live gateway still reads only the config.

## Browser

No screen changes. `ItemContent` shows `ItemNotKnown` for an open issue until #53; without this condition it would read `riskyFileList` of an answer that has none.
