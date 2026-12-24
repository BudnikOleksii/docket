import { z } from 'zod';

const userSchema = z.object({ login: z.string() }).nullable();

export const pullSchema = z.object({
  number: z.number(),
  title: z.string(),
  html_url: z.string(),
  body: z.string().nullable(),
  user: userSchema,
  merged_at: z.string().nullable(),
  head: z.object({ sha: z.string() }),
});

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

export const afkConfigSchema = z.object({ humans: z.array(z.string()) });
