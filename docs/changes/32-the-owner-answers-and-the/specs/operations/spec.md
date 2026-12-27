## MODIFIED Requirements

### Requirement: What Docket sends to GitHub

The API SHALL read GitHub with `GET` only. The only other requests it may send are four: the two of an approval, which remove the label `approved` from one pull request and add it to the same one, and the two of an answer, which post the comment of the owner on one item and remove the label `needs human` from it when it is an issue. An approval SHALL NOT be able to send a write of an answer, and the other way round. Any other method, address or content SHALL be refused before it leaves the API, and a write SHALL NOT follow a redirect.

#### Scenario: A complete reading

- GIVEN a server that plays GitHub and records the requests
- WHEN the queue is requested, first without stored data and then again after the data is old
- THEN every recorded request is a `GET`

#### Scenario: Another method is refused

- GIVEN the HTTP client that the live mode uses to read GitHub
- WHEN a request with the method `POST` is made with it
- THEN it fails before anything is sent

#### Scenario: Another write during an approval

- GIVEN the HTTP client for the approval of `owner/demo` #5
- WHEN it is asked to add another label, two labels, a label to #6 or to another repository, to remove all labels, to post a comment, to merge, to call GraphQL or to write to another host
- THEN each fails before anything is sent

#### Scenario: A redirect

- GIVEN a GitHub that answers the addition of the label with a redirect to another address
- WHEN a pull request is approved
- THEN nothing is sent to that address, and the answer is a failure

#### Scenario: A label name that changes the address

- GIVEN a repository whose config gives `approved` an empty name, `.` or `..`
- WHEN a pull request is approved
- THEN the answer is a failure with `CONFIG_NOT_READABLE`, and no write is sent

#### Scenario: Another write during an answer

- GIVEN the HTTP client for one answer to the issue #5 of `owner/demo`
- WHEN it is asked for a comment on #6 or in another repository, a comment with another text or with more fields, to change or delete a comment, to remove another label or all labels, to add a label, to merge, to call GraphQL or to write to another host
- THEN each fails before anything is sent
- AND the client for a comment on a pull request, or for an answer without `resume`, also refuses to remove `needs human`

#### Scenario: A redirect of a comment

- GIVEN a GitHub that answers the comment with a redirect to another address
- WHEN a comment is posted
- THEN nothing is sent to that address, and the answer is a failure that says that the comment is not posted

#### Scenario: A name of the stop label that changes the address

- GIVEN a repository whose config gives `needsHuman` an empty name, `.` or `..`
- WHEN an issue is answered with `resume`
- THEN the answer is a failure with `CONFIG_NOT_READABLE`, and neither the comment nor a removal is sent
