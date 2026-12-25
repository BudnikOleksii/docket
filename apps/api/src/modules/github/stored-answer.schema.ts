import { z } from 'zod';

import {
  activityListSchema,
  commentListSchema,
  eventListSchema,
  fileContentSchema,
  fileListSchema,
  issueListSchema,
  issueSchema,
  openFileListSchema,
  openPullListSchema,
  openPullSchema,
  pullListSchema,
  pullSchema,
} from './github-response.schema';

export interface StoredAnswer<T> {
  etag: string | null;
  hasNextPage: boolean;
  data: T;
}

const prepareStoredAnswerSchema = <T>(dataSchema: z.ZodType<T>) =>
  z.object({ etag: z.string().nullable(), hasNextPage: z.boolean(), data: dataSchema });

export const repositoryAnswersSchema = z.object({
  pullPageList: z.array(prepareStoredAnswerSchema(pullListSchema)),
  openPullPageList: z.array(prepareStoredAnswerSchema(openPullListSchema)),
  issuePageList: z.array(prepareStoredAnswerSchema(issueListSchema)),
  config: prepareStoredAnswerSchema(fileContentSchema),
});

const commentPageListSchema = z.array(prepareStoredAnswerSchema(commentListSchema));
const eventPageListSchema = z.array(prepareStoredAnswerSchema(eventListSchema));

const mergedAnswersSchema = z.object({
  pull: pullSchema,
  filePageList: z.array(prepareStoredAnswerSchema(fileListSchema)),
  commentPageList: commentPageListSchema,
});

/** A part that is null was not needed when the item was read. */
const openPullAnswersSchema = z.object({
  openPull: openPullSchema,
  filePageList: z.array(prepareStoredAnswerSchema(openFileListSchema)),
  commentPageList: commentPageListSchema,
  eventPageList: eventPageListSchema.nullable(),
  activity: prepareStoredAnswerSchema(activityListSchema).nullable(),
  /** Missing in what was stored before Docket kept diffs: a file without one is then not known. */
  hasDiffs: z.literal(true).optional(),
});

const issueAnswersSchema = z.object({
  issue: issueSchema,
  commentPageList: commentPageListSchema.nullable(),
  eventPageList: eventPageListSchema.nullable(),
});

/** The first key of each tells them apart: `pull`, `openPull` or `issue`. */
export const itemAnswersSchema = z.union([
  mergedAnswersSchema,
  openPullAnswersSchema,
  issueAnswersSchema,
]);

export type RepositoryAnswers = z.infer<typeof repositoryAnswersSchema>;
export type OpenPullAnswers = z.infer<typeof openPullAnswersSchema>;
export type IssueAnswers = z.infer<typeof issueAnswersSchema>;
export type ItemAnswers = z.infer<typeof itemAnswersSchema>;
