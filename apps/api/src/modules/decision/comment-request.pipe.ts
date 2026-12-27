import type { PipeTransform } from '@nestjs/common';

import { BadRequestException, Injectable } from '@nestjs/common';
import { z } from 'zod';

import { getCommentProblem } from '@docket/config/src/decision/comment-text';

import type { CommentRequestDto } from './dtos/comment-request.dto';

const commentRequestSchema = z
  .object({ body: z.string().nullable(), resume: z.boolean() })
  .refine(({ body, resume }) => (body === null ? resume : getCommentProblem(body) === undefined));

/** Passes the text as it was sent. */
@Injectable()
export class CommentRequestPipe implements PipeTransform<unknown, CommentRequestDto> {
  transform(value: unknown): CommentRequestDto {
    const { data } = commentRequestSchema.safeParse(value);

    if (data === undefined) {
      throw new BadRequestException(
        'body must be a text that GitHub can take and that is not one of an agent, or null with resume',
      );
    }

    return data;
  }
}
