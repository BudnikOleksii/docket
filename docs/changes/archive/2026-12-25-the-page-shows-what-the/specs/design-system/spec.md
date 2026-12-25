# Design system

## ADDED Requirements

### Requirement: List of items

An item list SHALL show each item with its id, its text, a badge with its status, its note if there is one, and its proofs. A proof with an address SHALL be a link. An item with a claim SHALL show the claim badge, with the dashed outline, in the place of its proofs. All words SHALL come from the caller. A text that the caller marks with a language SHALL carry it. Long texts and paths SHALL wrap.

#### Scenario: Proof and claim

- GIVEN an item with a linked proof and one without an address, and an item with a claim
- WHEN they are shown in each theme
- THEN the first has one link and one plain text, and no dashed outline
- AND the second has the word of the claim with a dashed outline, and no proof

#### Scenario: Long path in an item

- GIVEN a container 380 px wide, and an item whose text and proof have 200 characters without a space
- WHEN it is shown
- THEN nothing in it is wider than the container

## MODIFIED Requirements

### Requirement: Page without barriers

The queue page and the page of a pull request SHALL have no axe violation and no sideways scroll, in both themes, both languages and at 1440 and 412 px.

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
