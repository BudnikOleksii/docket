---
name: create-pr
description: 'Push the current branch and open a PR against main (creates the branch first if still on main). Use when the user says "create a PR", "open a pull request", or after a code review passes.'
---

# Create PR

Push the current work as a pull request against `main`, following the docket branching convention.

ARGUMENTS: optional issue number (e.g. `12`). If omitted, derive it from the current branch name; ask only if it cannot be derived.

## Steps

1. Run `git branch --show-current` and `git status --short` to understand the starting state.
2. **If already on a `DOCKET-*` branch** (the normal case): skip to step 4.
3. **If on `main`**: analyze all current changes (staged, unstaged, untracked), generate a brief kebab-case slug describing what was done, then create and checkout `DOCKET-<id>/<slug>` (e.g. `DOCKET-12/queue-screen`). Never commit to `main`.
4. If uncommitted changes exist, stage ALL of them and commit with a generated conventional-commit message (commitlint-enforced). If everything is already committed, do not create an empty commit.
5. Push with `pnpm push` (T-83). It refuses a dirty tree, so commit first. It runs the architecture contour for a code change, stamps the verified SHA, then pushes the branch to origin with `-u` and checks that the remote ref is at `HEAD`. If the contour fails, fix the cause; never push with `--no-verify` and never write the stamp by hand (that is a `--no-verify`). A plain `git push` still works and runs the same check in the pre-push hook. The e2e suite runs in the pull request (T-138): when the change needs e2e evidence, add the link to that run to the test plan after step 6.
6. Create the pull request against `main` using `gh` CLI:
   - Title: the head commit's subject line
   - Body: use the format below
   - Labels: only from the repository's existing label set (`gh label list`) — do not invent new labels
   - Assignee: the current user

```markdown
## Summary
<bullet points summarizing the changes>

## Test plan
<checklist of testing steps — quality gates run, specs added, manual proofs>
```

7. Return the PR URL.

## Constraints

- Branch names always follow `DOCKET-<id>/<brief description>`.
- Every commit must trace to a GitHub issue and be conventional-commit formatted.
- Do not merge the PR — merging happens after the review and CI pass.
