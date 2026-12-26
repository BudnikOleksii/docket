# packages/features

`@docket/features`: what the user can do, one slice per action, today `item-approve`. Import exactly `src/<slice>/<segment>/<File>`; there is no barrel file.

- `src/item-approve/api/`: the options of the mutation. **What has to happen also after the page went away is here**: the card leaves the stored queue, the old answer of the item is removed once its page is gone, and after a failure the item is asked for again. No optimistic update: the stored answers change only after GitHub confirmed.
- `src/item-approve/lib/`: which state the button has and which two commits a notice names, from plain inputs, because `lib` may import only primitives and `@docket/config`.
- `src/item-approve/ui/`: `ItemApproval` stands around the content of the page, `ApprovedMessage` is for the queue; namespace `itemApprove`. The attempts are read from the mutation cache (`use-attempts.ts`) and not from the hook that sent them, so a page that was opened again knows a running one.
- **An answer that cannot be read means "not known whether the label is set".** Never say that nothing happened without a refusal that says so.
- The texts say "approval label": its name comes from the config of each repository, and the API does not send it.
- `test/render-approval.tsx` opens the page of a pull request with a port made by hand; `prepare-pull-request.ts` builds the answers. The messages are the real ones, as in `@docket/entities`.
