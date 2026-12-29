# Design

## Attempts live in the mutation cache

As in `issue-create`: the page can go away while Docket reads a repository, so the running and the last attempt are read from the mutation cache (`gcTime` infinite, `retry: false`, `networkMode: 'always'`), and what follows an attempt is in `api/` and not on the page: a success in the mutation, a failure in the function that sent it, because the attempt counts as ended only after the callbacks of its mutation. One adding runs at a time; a removal has the lower-case `owner/name` in its key. The guard against a second request asks the cache, not the screen.

An attempt also keeps the text as it was typed, because the field compares its text with that and not with the parsed `owner/name`.

## A failure that was a success after all

An answer that is missing or cannot be read says nothing about the change: it can have taken place, or still take place. The list settles it: a not known adding when the list has the repository, a failed removal when the list does not. Names are compared in lower case.

One function, `settleAttempts(queryClient)`, compares every ended attempt in the cache, not only the last one, with the stored list. For each that the list contradicts it removes the attempt from the cache, so that an old failure cannot come back when the repository is added or removed again, and then resets the queue and the items of that repository, as after a success (step 3 below). Without the reset the queue would show the old answer for up to a minute (`staleTime`). As the attempt is gone, each is settled once.

It runs in two places, which together see every answer for the list:

- after a failure, with the list that it asks for again. This works without a page, so the request is made also when nothing shows the list (`refetchType: 'all'`; the default asks only for what is on the screen), and once more when the page goes away and takes the running request with it;
- in the hook of the feature, for each later answer, for example of the refresh once a minute. Only the settings ask for the list, so no answer is missed.

A new adding hides the older ones from the field for good (`replaceAddings`), so that none of them comes back when the newest one is settled. They stay in the cache, because the list can still settle them.

Two cases are left to the next answer for the queue, at most a minute later: the change takes place after the user left the settings, and a not known adding of a repository that GitHub has renamed, which the list has under another name.

## What a change does to the stored answers

`packages/features/src/repository-manage/api/` does it after a success:

1. cancel the running requests for the list, or an older answer undoes the change;
2. change the stored list at once, then ask for it again. After an adding the entry of the answer replaces the one of the same name, which a refresh can have brought before, or is appended; after a removal the entry is taken out;
3. **reset** the queue (`resetQueries` with `QUEUE_KEY_START`) and the stored items of this repository, in any letter case. `prepareItemFilters` finds only one item, so `@docket/entities` gets `prepareRepositoryItemFilters({ owner, repo })` next to it.

Reset and not `invalidateQueries`: an invalid answer is still shown until the next one comes, and that can take 8 seconds. It would show "No repository yet" after an adding and the removed items after a removal. The price is a skeleton and the lost scroll position on the next look at the queue, which is why the requirements about the links of the top bar and about the way back from an item get one exception. A failure asks for the list again and resets the rest only when that list, or a later one, settles it (above).

## How long the page waits

An adding gets the limit of a decision, 60 seconds, because it is many requests to GitHub. The API goes on when the page gives up, so the end is "not known" and never "not added". A removal does not ask GitHub and gets the 10 seconds of a mark.

The page checks the text with `parseRepositoryAddress` of `@docket/config`, which the API uses too, and sends the `owner/name` that it found. So a 400 cannot come from a typed text.

## The reason at the field

The note of `TextInput` is already the description of the field. Its type becomes `ReactNode`, so that the feature can pass an element with `role="alert"` and names in `lang="en"`. No second message next to the button.

## A link with the look of a button

`Button` with `href` is a plain `<a>` and would load the app again. A surface may not use the router and gets `SettingsLink`, which takes a `className`. So `@docket/ui` gives the class names of a button (`getButtonClassName(variant)`, used by `Button` itself), and the look stays in one place.
