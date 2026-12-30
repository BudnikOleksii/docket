import { z } from 'zod';

const userSchema = z.object({ login: z.string() }).nullable();

/** What Docket needs of every pull request, whatever its state is. */
const basePullSchema = z.object({
  number: z.number(),
  title: z.string(),
  html_url: z.string(),
  body: z.string().nullable(),
  user: userSchema,
  updated_at: z.iso.datetime(),
  merged_at: z.iso.datetime().nullable(),
  head: z.object({ sha: z.string() }),
});

/**
 * Only for a merged one: for an open one GitHub gives a test merge, which changes with every push to
 * the base, and each change would store the item again.
 */
export const pullSchema = basePullSchema.extend({
  /** Missing in what was stored before Docket kept it. */
  merge_commit_sha: z.string().nullable().optional(),
});

export const pullListSchema = z.array(pullSchema);

const labelSchema = z.object({ name: z.string() });

export const labelListSchema = z.array(labelSchema);

/** The id stays for good, the name is the one of today. */
export const repositorySchema = z.object({ id: z.int().positive(), full_name: z.string() });

/** Who the token belongs to. */
export const tokenUserSchema = z.object({ login: z.string() });

/** Its `permissions` are left out: nobody knows whether they are the rights of the token. */
export const connectedRepositorySchema = z.object({ archived: z.boolean() });

/** Only whether the token can read such a list, whatever is in it. */
export const anyListSchema = z.array(z.unknown());

const pullRepositorySchema = z.object({ full_name: z.string() });

export const openPullSchema = basePullSchema.extend({
  created_at: z.iso.datetime(),
  draft: z.boolean(),
  labels: labelListSchema,
  head: z.object({
    sha: z.string(),
    ref: z.string(),
    /** Null when the fork was deleted. */
    repo: pullRepositorySchema.nullable(),
  }),
  base: z.object({ repo: pullRepositorySchema }),
});

/** Not a part of what is stored: what was stored before has no state. */
export const singlePullSchema = openPullSchema.extend({ state: z.enum(['open', 'closed']) });

export const openPullListSchema = z.array(openPullSchema);

export const issueSchema = z.object({
  number: z.number(),
  title: z.string(),
  html_url: z.string(),
  /** Missing in what was stored before Docket kept the text of an issue. */
  body: z.string().nullable().optional(),
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
  labels: labelListSchema,
  /** GitHub lists a pull request as an issue too, and only that entry has this key. */
  pull_request: z.object({}).optional(),
});

/** Not a part of what is stored either. */
export const singleIssueSchema = issueSchema.extend({ state: z.enum(['open', 'closed']) });

/** The column of the table takes the same numbers. */
export const createdIssueSchema = z.object({ number: z.int32().positive() });

export const issueListSchema = z.array(issueSchema);

const fileSchema = z.object({
  filename: z.string(),
  previous_filename: z.string().optional(),
  status: z.string(),
  /** Missing in what was stored before Docket kept line counts. */
  additions: z.number().optional(),
  deletions: z.number().optional(),
});

export const fileListSchema = z.array(fileSchema);

export const openFileListSchema = z.array(
  fileSchema.extend({
    additions: z.number(),
    deletions: z.number(),
    /** GitHub leaves it out for a binary file and for a large diff. */
    patch: z.string().optional(),
  }),
);

export const commentSchema = z.object({
  id: z.number(),
  user: userSchema,
  created_at: z.string(),
  body: z.string(),
});

export const commentListSchema = z.array(commentSchema);

const eventSchema = z.object({
  event: z.string(),
  actor: userSchema,
  created_at: z.string(),
  label: labelSchema.optional(),
});

export const eventListSchema = z.array(eventSchema);

export const activityListSchema = z.array(
  z.object({ ref: z.string(), after: z.string(), timestamp: z.string() }),
);

/** The file as GitHub sends it, not decoded. */
export const fileContentSchema = z.object({ content: z.string(), encoding: z.literal('base64') });

const projectSchema = z.object({ branchPrefix: z.string().optional() });

export const afkConfigSchema = z.object({
  humans: z.array(z.string()),
  labels: z.object({ approved: z.string(), needsHuman: z.string(), needsInput: z.string() }),
  riskyPaths: z.array(z.string()),
  project: projectSchema.optional(),
});

export type Pull = z.infer<typeof pullSchema>;
export type FileList = z.infer<typeof fileListSchema>;
export type Comment = z.infer<typeof commentSchema>;
export type CommentList = z.infer<typeof commentListSchema>;
export type OpenPull = z.infer<typeof openPullSchema>;
export type SinglePull = z.infer<typeof singlePullSchema>;
export type OpenFileList = z.infer<typeof openFileListSchema>;
export type Issue = z.infer<typeof issueSchema>;
export type SingleIssue = z.infer<typeof singleIssueSchema>;
export type EventList = z.infer<typeof eventListSchema>;
export type ActivityList = z.infer<typeof activityListSchema>;
export type AfkConfig = z.infer<typeof afkConfigSchema>;
