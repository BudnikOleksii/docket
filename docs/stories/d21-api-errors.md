# Say that the API answered with an error

## What

When the API answers with an error, the page says so. Today it says "The API does not answer", and the owner looks for the cause in the wrong place.

## Scope

In: every message that says today that the API does not answer: the queue, the page of an item, both parts of the settings, approving, commenting, marking as seen, creating an issue, adding and removing a repository. Both languages and the living specs that fix these sentences.

Out: changes of the API, its status codes and its refusals with a code, which keep their own messages; what the page does after a failure; new retries.

## Behaviour

1. The pages tell three cases apart, with these sentences:

   | Case | English | Ukrainian |
   |---|---|---|
   | no connection, or nothing within the time limit | The API does not answer. | API не відповідає. |
   | an error status without a refusal that Docket knows | The API answered with the error 500. | API відповів помилкою 500. |
   | an answer that cannot be read | The answer of the API cannot be read. | Відповідь API не вдалося прочитати. |

   The number is the status of the answer.
2. Only the sentence about the cause changes. What stands next to it stays: the time of the older data, that a state is not known, that a change was not saved, the link to GitHub, "Try again".
3. After an error of a write the result stays "not known", as it is today. The page does not conclude from the status that nothing happened.
4. The page shows nothing else of the error: no text from the body of the answer, no address and no stack.

## Acceptance criteria

- [ ] Behaviours 1 to 4 have tests. The three cases are tested in the adapter, and every place of the scope has a test with an error status.
- [ ] The cases are told apart in one place, not once per slice.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px of one message of a page and one of a write. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- `packages/adapters/backend-api/src/create-backend-api.ts` throws what the generated client gives, so the status is lost there. The port is `packages/shared/core/src/ports/backend-api.ts`.
- Some scenarios of `docs/specs/decisions/spec.md` and `docs/specs/repositories/spec.md` demand the old sentence for an error 500 on purpose. This story changes them.
- In `pnpm dev` the proxy of Vite answers by itself when the API is not running, so there the page can show an error status. In the live mode the API serves the page, so this does not happen. No special case for it.
