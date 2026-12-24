import { createStrictContext } from '@docket/lib/src/strict-context/create-strict-context';

export const [SelectionContext, useSelection] = createStrictContext<string[]>('SelectionContext');
