import type { FC } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { LineChart } from 'recharts';

import { Button } from '@docket/ui/src/button/Button';

import { exportFormSchema } from '../model/export-form-schema';

export const ExportMenu: FC = () => {
  const { mutate } = useMutation({ mutationFn: async () => undefined });
  const { register } = useForm({ resolver: zodResolver(exportFormSchema) });

  return (
    <form>
      <input {...register('format')} />
      <Button onClick={() => mutate()}>
        <Download aria-hidden />
      </Button>
      <LineChart />
    </form>
  );
};
