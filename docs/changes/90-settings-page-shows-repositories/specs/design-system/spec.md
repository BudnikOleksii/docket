# Design system

## ADDED Requirements

### Requirement: Links of the top bar

The top bar of every page SHALL have a navigation with the links "Queue" and "Settings" ("Черга" and "Налаштування"), in this order, after the name "Docket" and before the age of the data. They SHALL be there also while a page loads, when the API does not answer and when an item is not known. The link of the open screen SHALL be marked for the eye by more than its colour and for assistive technology with `aria-current`: `page` on the queue and on the settings. The page of a pull request or of an issue belongs to the queue, so "Queue" SHALL be marked there, with the value `true`. The other link SHALL have no mark.

The way over the links SHALL keep the queue as the user left it, as the link back on the page of an item does. The settings SHALL start at their top.

On a window 412 px wide each link SHALL stay on one line and be at least 44 px high, the bar SHALL be as high as on a wide window, and nothing SHALL be cut off.

#### Scenario: To the settings and back

- GIVEN the queue
- WHEN the user clicks "Settings" and then "Queue"
- THEN first `/settings` is open and only "Settings" is marked, with `aria-current="page"`
- AND then `/` is open and only "Queue" is marked, with `aria-current="page"`

#### Scenario: Page of an item

- GIVEN the page of #229
- WHEN the user looks at the top bar, clicks "Settings", goes back with the button of the browser and clicks "Queue"
- THEN on the page of #229 only "Queue" is marked, with `aria-current="true"`
- AND the links open `/settings` and `/`

#### Scenario: The words

- GIVEN a browser in English, and one in Ukrainian
- WHEN the user opens the queue, the page of an item and the settings
- THEN each has the links "Queue" and "Settings", and "Черга" and "Налаштування"

#### Scenario: Without data

- GIVEN an API that has not answered yet, and one that answers with an error
- WHEN the user opens the queue, the page of an item and the settings
- THEN each has both links, and no age

#### Scenario: The queue keeps its place

- GIVEN the recorded queue in a low window, scrolled down, with an open quiet line
- WHEN the user clicks "Settings" and then "Queue"
- THEN the settings start at their top
- AND the quiet line is open and the queue is at the same scroll position as before

#### Scenario: Narrow window

- GIVEN a window 412 px wide, the Ukrainian words and the age "Оновлено 22 хвилини тому"
- WHEN the top bar is shown
- THEN each link is on one line and at least 44 px high, and the whole age is readable
- AND the bar is as high as in a window 1440 px wide, and the document is not wider than the window

## MODIFIED Requirements

### Requirement: Page without barriers

The queue page, the pages of a pull request and of an issue and the settings page SHALL have no axe violation and no sideways scroll, in both themes, both languages and at 1440 and 412 px.

#### Scenario: Recorded queue

- GIVEN the recorded data and an open quiet line
- WHEN the page is checked in each combination of theme, language and width
- THEN axe reports no violation
- AND the document is not wider than the window

#### Scenario: Recorded pull request

- GIVEN the recorded #229 with the group of tests open
- WHEN its page is checked in each combination of theme, language and width
- THEN axe reports no violation
- AND the document is not wider than the window

#### Scenario: Recorded requirements

- GIVEN the recorded #231 with the folded requirements open
- WHEN its page is checked in each combination of theme, language and width
- THEN axe reports no violation
- AND the document is not wider than the window

#### Scenario: Recorded merge

- GIVEN the recorded #196
- WHEN its page is checked in each combination of theme, language and width
- THEN axe reports no violation
- AND the document is not wider than the window

#### Scenario: Recorded stopped story

- GIVEN the recorded #230
- WHEN its page is checked in each combination of theme, language and width
- THEN axe reports no violation
- AND the document is not wider than the window

#### Scenario: Recorded settings

- GIVEN the recorded data
- WHEN `/settings` is checked in each combination of theme, language and width
- THEN axe reports no violation
- AND the document is not wider than the window
