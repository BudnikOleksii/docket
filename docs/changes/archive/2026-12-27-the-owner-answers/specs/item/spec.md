## MODIFIED Requirements

### Requirement: Page of an open issue

The page `/:owner/:repo/:number` of an open issue SHALL show as its main heading the reason with the words of the card and below it the title of the issue, or only the title when it has no reason. It SHALL also show the repository with the number, the date and time since when it waits, in the time zone of the browser and only when it waits, its open pull request with its title when there is one, and a link to the issue on GitHub. The pull request SHALL be a link to its page in Docket. The title of the browser tab, the way back, the refresh, the width and what the page says about old data SHALL be as on the page of a pull request. What the owner can do on it is in `decisions`.

#### Scenario: The recorded story on the page

- GIVEN the recorded files and a browser in the time zone `Europe/Kyiv`
- WHEN the user opens `/owner/supertool/230` in English, and in Ukrainian
- THEN the main heading is "The agent stopped: A2 differs from the story", and "Агент зупинився: A2 відрізняється від story"
- AND the page shows the title "The import screen reads well on a phone", "supertool #230" and "Waits since December 24 at 2:41 PM", and in Ukrainian "Чекає з 24 грудня о 14:41"
- AND "Pull request #231", in both languages, links to `/owner/supertool/231`, with the title of the pull request next to it
- AND "Open on GitHub", and "Відкрити на GitHub", links to `https://github.com/owner/supertool/issues/230`
- AND the title of the tab is "Docket: supertool #230"

#### Scenario: From the card to the page and back

- GIVEN the recorded queue in a low window, scrolled down so that the card of #230 is still visible
- WHEN the user opens the card, and goes back once with the link and once with the back button of the browser
- THEN the page of #230 starts at its top
- AND both times the queue is at the same scroll position as before

#### Scenario: An issue without a reason and without a pull request

- GIVEN an open issue that does not wait and has no pull request
- WHEN its page is shown
- THEN the main heading is its title, shown once, and the page says nothing about waiting and about a pull request

#### Scenario: Old data of an issue

- GIVEN stored data of 14:50 on December 24, in the time zone of the browser, and a repository with the failure `GITHUB_NOT_ANSWERING`
- WHEN the user opens the page of its open issue in English
- THEN the issue is shown, and above it stand "GitHub does not answer." and the date and time of the data
