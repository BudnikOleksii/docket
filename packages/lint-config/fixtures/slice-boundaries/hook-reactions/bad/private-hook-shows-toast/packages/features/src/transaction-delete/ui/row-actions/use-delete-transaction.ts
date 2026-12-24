import { toast } from '@docket/ui/src/components/toast';

export function useDeleteTransaction() {
  return {
    onDelete: async () => {
      await Promise.resolve();
      toast.success('Deleted');
    },
  };
}
