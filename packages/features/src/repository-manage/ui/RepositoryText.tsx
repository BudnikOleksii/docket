import type { FC } from 'react';

import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import { GithubNames } from '@docket/entities/src/item/ui/GithubNames';

export interface RepositoryTextProps {
  repository: RepositoryName;
}

export const RepositoryText: FC<RepositoryTextProps> = ({ repository: { owner, name } }) => (
  <GithubNames nameList={[`${owner}/${name}`]} />
);
