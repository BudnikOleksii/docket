# packages/features

`@docket/features`: what the user can do, one slice per action, today `item-approve` and `item-answer`. A slice may not import another one; the surface puts both into one panel. Import exactly `src/<slice>/<segment>/<File>`; there is no barrel file.

- `src/item-approve/api/`: the options of the mutation. **What has to happen also after the page went away is here**: the card leaves the stored queue, the old answer of the item is removed once its page is gone, and after a failure the item is asked for again. No optimistic update: the stored answers change only after GitHub confirmed.
- `src/item-approve/lib/`: which state the button has and which two commits a notice names, from plain inputs, because `lib` may import only primitives and `@docket/config`.
- `src/item-approve/ui/`: `ItemApproval` stands around the content of the page, `ApprovedMessage` is for the queue; namespace `itemApprove`. The attempts are read from the mutation cache (`use-attempts.ts`) and not from the hook that sent them, so a page that was opened again knows a running one.
- `src/item-answer/lib/`: the typed texts (`answer-drafts.ts`, one object for the life of the tab, made by the route), the state of the form, and what is said after the attempts since the last success (`get-answer-message.ts`).
- `src/item-answer/api/`: the mutation, with the same rules as the one of an approval. It also removes the typed text, as soon as the comment is posted.
- `src/item-answer/ui/`: `useAnswer` gives everything about the answer of an item, or nothing; `ItemAnswer` shows it in a `DecisionPanel`: the form in the column, and below 1024 px a button that opens the same form in a dialog. Each has the alert about the last attempt next to its button, and CSS hides one of the two: jsdom finds both, `getAlert` of `render-answer.tsx` takes the one of the column. `AnsweredMessage` is for the queue; namespace `itemAnswer`.
- **A posted comment stays posted.** A later attempt without a text only changes what is said about the label.
- **An answer that cannot be read means "not known": whether the label is set, or whether the comment is posted.** Never say that nothing happened without a refusal that says so.
- The texts say "approval label": its name comes from the config of each repository, and the API does not send it.
- `test/render-approval.tsx` opens the page of a pull request with a port made by hand; `prepare-pull-request.ts` builds the answers. `render-answer.tsx` and `prepare-issue.ts` do the same for an answer. The messages are the real ones, as in `@docket/entities`.
