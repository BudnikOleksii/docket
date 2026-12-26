---
paths:
  - 'apps/**/*.{ts,tsx}'
  - 'packages/**/*.{ts,tsx}'
---

# JavaScript/TypeScript Conventions

Mostly what lint does not check; where a rule exists, the line names it. File naming is in the root `AGENTS.md` → Conventions.

## General

- Never re-export variables, types or functions — import from the defining file (barrel files are linted).
- Do NOT leave a comment that says what the code does. Write self-documenting code with clear variable and function names — if a block needs explaining, extract it into a well-named function instead.
- A short comment is allowed only for what the code cannot say: the reason for a choice, a limit of an outside system, what a value such as `null` means, or a guarantee that the signature does not show.
- Follow-up work belongs in GitHub issues; `no-warning-comments` rejects TODO and FIXME comments.

## Variables

- Array variables MUST include `list` suffix (not plural form). Example `userList`
- Named constants must be in `UPPER_SNAKE_CASE`
- Place constants at top of file or in `constants.ts` for component-specific constants
- Shared constants go in `@docket/config` (`packages/shared/config/src/`) or common parent directory

## Functions

Use these prefixes consistently:

| Prefix      | Use Case                                 | Example                                |
| ----------- | ---------------------------------------- | -------------------------------------- |
| `get`       | Retrieve data from objects, calculations | `getConfig`, `getCorrelationId`        |
| `fetch`     | External API calls, async data retrieval | `fetchFileAsBlob`, `fetchDocumentList` |
| `check`     | Boolean returns, validation, typeguards  | `checkIsObject`, `checkIsValid`        |
| `format`    | Transform data appearance                | `formatCardNumber`, `formatDate`       |
| `convert`   | Type/structure conversion                | `convertDateToTimestamp`               |
| `prepare`   | Assemble data structures                 | `prepareProductJsonLd`                 |
| `parse`     | Extract structured data from raw input   | `parseDashboardSearchParams`           |
| `normalize` | Coerce values to a consistent type       | `normalizeParam`                       |
