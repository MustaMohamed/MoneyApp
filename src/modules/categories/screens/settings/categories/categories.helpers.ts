import { Strings } from '@/constants/strings';
import {
  CategoryBudgetTakenError,
  CategoryPlanOverlapError,
} from '@/modules/categories/repositories/category.errors';
import type { CategoryUsage } from '@/modules/categories/store/category.store';
import { formatMonthYear } from '@/utils/format_date';

type CategoriesPresentationInput = {
  hasLoaded: boolean;
  loadError: boolean;
  isEmpty: boolean;
};

type CategoriesContent = 'loading' | 'initialError' | 'empty' | 'list';

export function resolveCategoriesPresentation({
  hasLoaded,
  loadError,
  isEmpty,
}: CategoriesPresentationInput): {
  content: CategoriesContent;
  showRefreshError: boolean;
} {
  if (!hasLoaded) {
    return {
      content: loadError ? 'initialError' : 'loading',
      showRefreshError: false,
    };
  }

  return {
    content: isEmpty ? 'empty' : 'list',
    showRefreshError: loadError,
  };
}

/** Plan rows cascade with their category, so a plan alone does not block the delete. */
export function blocksDelete(usage: CategoryUsage): boolean {
  return usage.transactions + usage.commitments + usage.budgets > 0;
}

export function resolveReassignErrorMessage(error: unknown, targetName: string): string {
  if (error instanceof CategoryPlanOverlapError) {
    return Strings.categoriesReassignPlanOverlap(error.sourcePlanName, error.targetPlanName);
  }
  if (error instanceof CategoryBudgetTakenError) {
    return Strings.budgetNameTaken(targetName, error.budgetName, formatMonthYear(error.yearMonth));
  }
  return Strings.categoriesReassignError;
}
