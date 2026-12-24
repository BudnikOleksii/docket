import { EXPORT_LIMIT } from '@docket/config/src/limits/export-limit';
import { formatAmount } from '@docket/core/src/primitives/money/format-amount';

export const value = [formatAmount, EXPORT_LIMIT];
