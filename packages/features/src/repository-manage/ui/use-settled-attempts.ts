import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import type { RepositoryListResponseDto } from '@docket/core/src/api-contract/types.gen';

import { settleAttempts } from '../api/attempts';

/** For the screen that asks for the list: every later answer can show what became of an attempt. */
export const useSettledAttempts = (answer: RepositoryListResponseDto | undefined): void => {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (answer !== undefined) {
      settleAttempts(queryClient);
    }
  }, [answer, queryClient]);
};
