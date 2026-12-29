# Design

## Attempts live in the mutation cache

As in `issue-create`: the page can go away while Docket reads a repository, so the running and the last attempt are read from the mutation cache (`gcTime` infinite, `retry: false`, `networkMode: 'always'`), and what follows an attempt is in the options of the mutation. One adding runs at a time; a removal has the lower-case `owner/name` in its key. The guard against a second request asks the cache, not the screen.

An old failure could come back later: a removal that was "not known" did take place, and the repository was added again. So the hook of the feature removes a settled attempt from the cache as soon as the list contradicts it: a not known adding when the list has the repository, a failed removal when the list does not. Names are compared in lower case.

## What a change does to the stored answers

`packages/features/src/repository-manage/api/` does it after a success:

1. cancel the running requests for the list, or an older answer undoes the change;
2. change the stored list at once (append the entry of the answer, or take the entry out), then ask for it again;
3. **reset** the queue (`resetQueries` with `QUEUE_KEY_START`) and the stored items of this repository, in any letter case.

Reset and not `invalidateQueries`: an invalid answer is still shown until the next one comes, and that can take 8 seconds. It would show "No repository yet" after an adding and the removed items after a removal. The price is a skeleton and the lost scroll position on the next look at the queue, which is why the requirement about the links of the top bar gets one exception. A failure only asks for the list again.

## How long the page waits

An adding gets the limit of a decision, 60 seconds, because it is many requests to GitHub. The API goes on when the page gives up, so the end is "not known" and never "not added". A removal does not ask GitHub and gets the 10 seconds of a mark.

The page checks the text with `parseRepositoryAddress` of `@docket/config`, which the API uses too, and sends the `owner/name` that it found. So a 400 cannot come from a typed text.

## The reason at the field

The note of `TextInput` is already the description of the field. Its type becomes `ReactNode`, so that the feature can pass an element with `role="alert"` and names in `lang="en"`. No second message next to the button.

## A link with the look of a button

`Button` with `href` is a plain `<a>` and would load the app again. A surface may not use the router and gets `SettingsLink`, which takes a `className`. So `@docket/ui` gives the class names of a button (`getButtonClassName(variant)`, used by `Button` itself), and the look stays in one place.
