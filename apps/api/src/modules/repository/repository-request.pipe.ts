import type { PipeTransform } from '@nestjs/common';

import { BadRequestException, Injectable } from '@nestjs/common';
import { z } from 'zod';

import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import { parseRepositoryAddress } from '@docket/config/src/repository/repository-name';

const repositoryRequestSchema = z.object({ repository: z.string() });

@Injectable()
export class RepositoryRequestPipe implements PipeTransform<unknown, RepositoryName> {
  transform(value: unknown): RepositoryName {
    const { data } = repositoryRequestSchema.safeParse(value);
    const repository = data && parseRepositoryAddress(data.repository);

    if (repository === undefined) {
      throw new BadRequestException(
        'repository must be owner/name or the address of a repository on GitHub',
      );
    }

    return repository;
  }
}
