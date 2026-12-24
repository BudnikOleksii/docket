import { useQuery } from '@tanstack/react-query';

import type { AppPorts } from '@docket/core/src/ports/registry';
import { prepareTransactionListQuery } from '@docket/entities/src/transaction/api/transaction-list-query';

export const TransactionsScreen = ({ backendApi }: Pick<AppPorts, 'backendApi'>) => {
  const { data } = useQuery(prepareTransactionListQuery({ backendApi }));

  return <span>{data?.length}</span>;
};
