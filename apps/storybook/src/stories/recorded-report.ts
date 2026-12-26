const LINE_LIST = [
  "This story waits for the owner's decision on `A2`. Everything else goes on: CI and the code review of #231 run, and the merge is held with `needs human`.",
  '',
  '`A2` is not met as written, in two places (the deviation comment above has the reasons):',
  '',
  '1. The captures before and after are not in the pull request. The tools of the agents cannot upload an image to GitHub, and captures are never committed. The eight sheets are kept in `.afk/handoff/captures-230/` of the main checkout.',
  '2. "The report with similar names" was captured on `/transactions/import` only. The onboarding report does not show that alert, so its import preview, which does, was captured there.',
  '',
  'Options:',
  '',
  '- **Accept both differences:** write so in a comment here and remove `needs human` (recommended: the screens were looked at in both themes and on both screen sizes, only the place of the evidence differs).',
  '- **Keep the first part as written:** drag the sheets from that directory into a comment on #231, then accept only the second difference here.',
  '- **Neither:** say here what has to change, and the story goes back to the `fix` phase.',
  '',
  '**State of #231 (after the first code review).** CI is green. The verdict is `changes` with four must-fix findings that have nothing to do with `A2`: browser tests for `B1`, `B2` and `B4`, and one repeated locale type. The reviewer finds both reasons of the `A2` deviation valid. The fix round starts after the answer here, so that one round covers everything.',
];

export const RECORDED_REPORT = LINE_LIST.join('\n');
