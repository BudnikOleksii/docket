import type { FC } from 'react';

import type { BackendApi } from '@docket/core/src/ports/backend-api';
import type { Transaction } from '@docket/entities/src/transaction/api/fetch-transactions';
import { TransactionList } from '@docket/features/src/transactions-list/ui/TransactionList';

interface Props {
  backendApi: BackendApi;
  onSelect: (transaction: Transaction) => void;
}

export const TransactionsScreen: FC<Props> = ({ backendApi, onSelect }) => {
  onSelect.call(undefined, { id: 'first' });

  return <TransactionList backendApi={backendApi} />;
};
