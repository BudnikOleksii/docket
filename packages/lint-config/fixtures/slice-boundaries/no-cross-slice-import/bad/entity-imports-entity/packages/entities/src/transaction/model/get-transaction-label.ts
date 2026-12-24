import { getCategoryLabel } from '@docket/entities/src/category/model/get-category-label';

export const getTransactionLabel = (categoryId: string) => getCategoryLabel(categoryId);
