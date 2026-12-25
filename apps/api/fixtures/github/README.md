# Recorded GitHub data

Answers of the GitHub REST API for `supertool`, a public repository, recorded on 2026-12-24 at about 15:00 UTC+2. They feed the fixture gateway, the tests and the demo mode.

- `items/<number>/`: `issue.json`, `comments.json`, `events.json`; for a pull request also `pull.json` and `files.json`. Pages are joined into one list.
- `activity.json`: the last pushes, for the time a head commit was pushed. `afk.config.json`: the config of that day. It is older than the key `project.branchPrefix`, so the fixture gateway adds the prefix that the scripts used then, `TOOLS-`.
- Left out: avatars, API addresses, reactions, and the `patch` of every file outside #229 and #231. The login of the owner is `owner`.
- #229 waits for an approval, #230 is a stopped story and #231 its pull request. The others are merged.
