# Queue

## MODIFIED Requirements

### Requirement: List of merged pull requests

The page `/` SHALL show the days of `GET /api/queue`, requested with the time zone of the browser, in the order of the answer. Each day SHALL be a heading with the date in the language of the screen and the number of merges next to it. The heading of the current day SHALL start with "Today" and the one of the day before with "Yesterday"; both are judged by the clock and the time zone of the browser. The page SHALL offer no control for something that is not built.

#### Scenario: Names of the days

- GIVEN a browser in English whose clock shows 2026-12-24 in its time zone
- AND an answer with the days 2026-12-24, 2026-12-23 and 2026-12-22
- WHEN the user opens `/`
- THEN the headings are "Today, December 24", "Yesterday, December 23" and "December 22", in this order

#### Scenario: Names of the days in Ukrainian

- GIVEN the same clock and answer, and a browser in Ukrainian
- WHEN the user opens `/`
- THEN the headings are "Сьогодні, 24 грудня", "Учора, 23 грудня" and "22 грудня"

#### Scenario: Old data

- GIVEN a browser whose clock shows 2026-12-30
- AND an answer whose newest day is 2026-12-24
- WHEN the user opens `/`
- THEN no heading contains "Today" or "Yesterday"

#### Scenario: Number of merges

- GIVEN a day with 2 rows and 2 quiet pull requests
- WHEN the day is shown
- THEN it says "4 merged"

#### Scenario: Only what is built

- GIVEN the recorded data
- WHEN the user opens `/`
- THEN the only buttons are the quiet lines and one "Seen" for each row without questions
- AND there is no button for several rows at once and no "Issue"
