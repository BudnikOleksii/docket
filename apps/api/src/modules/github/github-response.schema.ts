import { z } from 'zod';

const userSchema = z.object({ login: z.string() }).nullable();

export const pullSchema = z.object({
  number: z.number(),
  title: z.string(),
  html_url: z.string(),
  body: z.string().nullable(),
  user: userSchema,
  updated_at: z.iso.datetime(),
  merged_at: z.iso.datetime().nullable(),
  head: z.object({ sha: z.string() }),
});

export const pullListSchema = z.array(pullSchema);

export const fileListSchema = z.array(
  z.object({
    filename: z.string(),
    previous_filename: z.string().optional(),
    status: z.string(),
  }),
);

export const commentListSchema = z.array(
  z.object({
    id: z.number(),
    user: userSchema,
    created_at: z.string(),
    body: z.string(),
  }),
);

/** The file as GitHub sends it, not decoded. */
export const fileContentSchema = z.object({ content: z.string(), encoding: z.literal('base64') });

export const afkConfigSchema = z.object({ humans: z.array(z.string()) });

export type Pull = z.infer<typeof pullSchema>;
export type FileList = z.infer<typeof fileListSchema>;
export type CommentList = z.infer<typeof commentListSchema>;
