import type { PipeTransform } from '@nestjs/common';

import { BadRequestException, Injectable } from '@nestjs/common';
import { z } from 'zod';

import type { ApproveRequestDto } from './dtos/approve-request.dto';

const approveRequestSchema = z.object({ headSha: z.string().regex(/^[\da-f]{40}$/u) });

@Injectable()
export class ApproveRequestPipe implements PipeTransform<unknown, ApproveRequestDto> {
  transform(value: unknown): ApproveRequestDto {
    const { data } = approveRequestSchema.safeParse(value);

    if (data === undefined) {
      throw new BadRequestException('headSha must be the full SHA of a commit, 40 hex characters');
    }

    return data;
  }
}
