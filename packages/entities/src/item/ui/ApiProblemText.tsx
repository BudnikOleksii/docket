import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { ApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import { API_PROBLEM_KIND } from '@docket/core/src/primitives/api-problem/api-problem';

export interface ApiProblemTextProps {
  problem: ApiProblem;
}

/** The one sentence about a request to the API that failed. What follows from it is not said here. */
export const ApiProblemText: FC<ApiProblemTextProps> = ({ problem }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.item}.failure`);

  if (problem.kind === API_PROBLEM_KIND.ErrorStatus) {
    return translate('errorStatus', { status: `${problem.status}` });
  }

  return translate(problem.kind === API_PROBLEM_KIND.NoAnswer ? 'noAnswer' : 'notReadable');
};
