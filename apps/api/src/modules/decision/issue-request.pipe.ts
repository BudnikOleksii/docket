import type { PipeTransform } from '@nestjs/common';

import { BadRequestException, Injectable } from '@nestjs/common';
import { z } from 'zod';

import { getCommentProblem } from '@docket/config/src/decision/comment-text';
import { getIssueTitleProblem } from '@docket/config/src/decision/issue-title';

import type { IssueRequestDto } from './dtos/issue-request.dto';

const issueRequestSchema = z.object({
  itemKey: z.string(),
  title: z.string().refine((title) => getIssueTitleProblem(title) === undefined),
  body: z.string().refine((body) => getCommentProblem(body) === undefined),
});

/** Passes the title and the text as they were sent. */
@Injectable()
export class IssueRequestPipe implements PipeTransform<unknown, IssueRequestDto> {
  transform(value: unknown): IssueRequestDto {
    const { data } = issueRequestSchema.safeParse(value);

    if (data === undefined) {
      throw new BadRequestException(
        'itemKey must be a text, and title and body texts that GitHub can take and that are not ones of an agent',
      );
    }

    return data;
  }
}
