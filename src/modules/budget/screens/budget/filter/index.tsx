import React from 'react';

import { FilterCategoryAccordion } from '@/components/ui/filter_category_accordion';
import { FilterSheetFrame } from '@/components/ui/filter_sheet_frame';
import { Strings } from '@/constants/strings';
import type { CategoryBudgetRowVM } from '@/modules/budget/screens/budget/budget_categories.types';
import { BudgetGroupAccordion } from '@/modules/budget/screens/budget/filter/components/budget_group_accordion';
import { useBudgetFilterSheet } from '@/modules/budget/screens/budget/filter/filter.hook';

interface Props {
  rows: readonly CategoryBudgetRowVM[];
}

export function BudgetFilterSheet({ rows }: Props): React.ReactElement {
  const filter = useBudgetFilterSheet({ rows });

  return (
    <FilterSheetFrame
      isOpen={filter.state.visible}
      onClose={filter.close}
      testIDPrefix="budget-filter"
      canReset={filter.state.canReset}
      canApply={filter.state.canApply}
      draftCount={filter.state.draftCount}
      onReset={filter.resetDraft}
      onApply={filter.applyDraft}
    >
      <FilterCategoryAccordion
        categories={filter.state.categories}
        selectedIds={filter.state.draft.categoryIds}
        selectedCount={filter.state.draft.categoryIds.length}
        summary={filter.state.categorySummary}
        expanded={filter.state.openSection === 'categories'}
        onToggleSection={() => filter.toggleSection('categories')}
        onToggleId={filter.toggleCategoryId}
        optionAccessibilityLabel={Strings.budgetCategoryFilterAccessibility}
      />
      <BudgetGroupAccordion
        selectedGroups={filter.state.draft.groups}
        summary={filter.state.groupSummary}
        expanded={filter.state.openSection === 'group'}
        onToggleSection={() => filter.toggleSection('group')}
        onToggleGroup={filter.toggleGroup}
      />
    </FilterSheetFrame>
  );
}
