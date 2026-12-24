import { mutationOptions } from '@tanstack/react-query';

import type { AppPorts } from '@docket/core/src/ports/registry';

export const prepareExportMutation = ({ backendApi }: Pick<AppPorts, 'backendApi'>) =>
  mutationOptions({ mutationFn: (id: string) => backendApi.exports.create(id) });
