import { z } from 'zod';

import type { BackendApi } from '@docket/core/src/ports/backend-api';
import { getMonthDateRange } from '@docket/entities/src/period/model/get-month-date-range';

export const exportFormatSchema = z.enum(['csv', 'json']);
export const range = getMonthDateRange;
export type Api = BackendApi;
