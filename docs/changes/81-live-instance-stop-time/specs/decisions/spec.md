## ADDED Requirements

### Requirement: Time to end before a stop

When Docker stops the live instance, a running approval or answer SHALL have 70 seconds to end: the 60 seconds that the page waits for it, and 10 more. The API SHALL end only after it. The 70 seconds are a limit and not a delay: without a running approval or answer the instance ends at once.

#### Scenario: The time that Docker gives

- GIVEN the compose file of the live mode and the time that the page waits for an approval or an answer
- WHEN the time to stop of the service `live` is read
- THEN it is 10 seconds longer than the time that the page waits

#### Scenario: Stopped during an approval or an answer

- GIVEN an approval that runs, and an answer that runs
- WHEN the API is asked to stop
- THEN each ends as without the stop, with its answer and its result in the record of the attempts
- AND the API ends only after that
