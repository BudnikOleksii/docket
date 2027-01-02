# Item

## MODIFIED Requirements

### Requirement: Old data on the page

When the repository cannot be read now, the page SHALL keep the last known pull request and say above it what is wrong and from when the data is. When a request to the API fails, the page SHALL behave as the queue does: it says why, offers "Try again" and keeps what was loaded, with its time. The top bar SHALL show the age of the data of this repository. The page SHALL refresh as the queue does: once a minute while the tab is visible, never while it is hidden.

#### Scenario: GitHub does not answer

- GIVEN stored data of 14:50 on December 24, in the time zone of the browser, and a repository with the failure `GITHUB_NOT_ANSWERING`
- WHEN the user opens the page of its pull request in English
- THEN the pull request and its lines are shown
- AND above them stand "GitHub does not answer." and the date and time of the data

#### Scenario: What is wrong

- GIVEN `supertool` with each failure code, the limit ending at 15:40
- WHEN the page is shown in English, and in Ukrainian
- THEN the English texts are "GitHub does not answer.", "GitHub refuses the token.", "The limit of requests to GitHub is reached until 3:40 PM.", "The token has no access to supertool.", "The afk.config.json of supertool is missing or not valid." and "An answer of GitHub cannot be read."
- AND the Ukrainian ones are "GitHub не відповідає.", "GitHub відхиляє токен.", "Ліміт запитів до GitHub вичерпано до 15:40.", "Токен не має доступу до supertool.", "Файл afk.config.json у supertool відсутній або неправильний." and "Відповідь GitHub не вдалося прочитати."

#### Scenario: First load

- GIVEN the API has not answered yet
- WHEN the user opens the page of #229
- THEN it shows a skeleton with the status "Loading #229" and the link back

#### Scenario: The API does not answer

- GIVEN an API that gives no answer, and one that answers with the status 500
- WHEN the user opens the page, and when a refresh of a loaded page fails
- THEN both times the page says "The API does not answer." with the first one and "The API answered with the error 500." with the second one, and offers "Try again", and the loaded lines stay in the second case

#### Scenario: Refresh

- GIVEN a loaded page in a visible tab
- WHEN one minute passes
- THEN the API was asked one more time and the page shows the new answer
