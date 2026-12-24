import { SelectCheckbox } from '@docket/features/src/bulk-delete/ui/SelectCheckbox';
import { TransactionList } from '@docket/features/src/transactions-list/ui/TransactionList';

export const TransactionsScreen = () => (
  <TransactionList renderSelect={(id: string) => <SelectCheckbox id={id} />} />
);
