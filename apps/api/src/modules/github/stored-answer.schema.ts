import { z } from 'zod';

import {
  commentListSchema,
  fileContentSchema,
  fileListSchema,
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
  config: prepareStoredAnswerSchema(fileContentSchema),
});

export const itemAnswersSchema = z.object({
  pull: pullSchema,
  filePageList: z.array(prepareStoredAnswerSchema(fileListSchema)),
  commentPageList: z.array(prepareStoredAnswerSchema(commentListSchema)),
});

export type RepositoryAnswers = z.infer<typeof repositoryAnswersSchema>;
export type ItemAnswers = z.infer<typeof itemAnswersSchema>;
