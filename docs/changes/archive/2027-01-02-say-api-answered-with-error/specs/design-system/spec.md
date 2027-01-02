# Design system

## ADDED Requirements

### Requirement: Failure of the API

When a request to the API fails, the page SHALL say what went wrong with one of these sentences. This SHALL hold for the queue, the page of an item, the list of repositories and the connection in the settings, and for approving, commenting, marking, creating an issue, and adding and removing a repository.

| What happened | English | Ukrainian |
|---|---|---|
| no connection, or no complete answer within the time limit | The API does not answer. | API не відповідає. |
| a complete answer with an error status and without a refusal that Docket knows for this request | The API answered with the error 500. | API відповів помилкою 500. |
| a complete answer with a success status that is not an answer to this request | The answer of the API cannot be read. | Відповідь API не вдалося прочитати. |

The number SHALL be the status of the answer. An answer that breaks off SHALL count as no answer, whatever its status is. A refusal that Docket knows SHALL keep its own message.

The page SHALL show nothing else of the failure: no text from the body of the answer, no address and no stack. It SHALL NOT conclude from the status what became of a change: what is not known without an answer SHALL be not known after an error too.

#### Scenario: The API gives no answer

- GIVEN an API that cannot be reached, one that takes the request and never answers, one that never ends its answer, and one that breaks the connection in the middle of an answer with the status 200 or 500
- WHEN the page sends a request and the time limit passes
- THEN each time the failure is "The API does not answer.", and "API не відповідає."

#### Scenario: The API answers with an error

- GIVEN an API that answers 400, 403, 404, 500 and 502, with an empty body, with HTML, with JSON without a code, with a code that Docket does not know for this request, and with a known code whose other parts are missing
- WHEN the page sends a request
- THEN each time the failure is "The API answered with the error 400.", and so on with the status of the answer

#### Scenario: The answer cannot be read

- GIVEN an API that answers 200 with broken JSON, with HTML, with an empty body, and with JSON that lacks what makes it an answer to this request
- WHEN the page reads the queue, an item, the list of repositories or the connection, or sends a change
- THEN each time the failure is "The answer of the API cannot be read.", and "Відповідь API не вдалося прочитати."

#### Scenario: Nothing of the error is shown

- GIVEN an API that answers the queue and a mark with 500 and a body with a message, an address and a stack
- WHEN the user opens the queue, and ticks a question on the page of an item
- THEN each message has the sentence with the error 500, and none of the three is on the page
