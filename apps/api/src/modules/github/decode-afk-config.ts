import type { z } from 'zod';

import type { fileContentSchema } from './github-response.schema';

import { afkConfigSchema } from './github-response.schema';

type FileContent = z.infer<typeof fileContentSchema>;

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

export const decodeAfkConfig = ({
  content,
  encoding,
}: FileContent): z.infer<typeof afkConfigSchema> | undefined =>
  afkConfigSchema.safeParse(parseJson(Buffer.from(content, encoding).toString('utf8'))).data;
