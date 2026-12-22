import React from 'react';

import { FilterAccordionShell, FilterOptionPillList } from '@/components/ui/filter_accordion';
import { Strings } from '@/constants/strings';
import { BUDGET_GROUP_FILTER_OPTIONS } from '@/modules/budget/screens/budget/filter/filter.helpers';
import type { BudgetGroupFilter } from '@/modules/budget/screens/budget/filter/filter.store';

interface Props {
  selectedGroups: BudgetGroupFilter[];
  summary: string;
  expanded: boolean;
  onToggleSection: () => void;
  onToggleGroup: (group: BudgetGroupFilter) => void;
}

export function BudgetGroupAccordion({
  selectedGroups,
  summary,
  expanded,
  onToggleSection,
  onToggleGroup,
}: Props): React.ReactElement {
  const options = BUDGET_GROUP_FILTER_OPTIONS.map((option) => ({
    id: option.value,
    label: option.label,
    selected: selectedGroups.includes(option.value),
    accessibilityLabel: Strings.budgetGroupFilterAccessibility(option.label),
  }));

  return (
    <FilterAccordionShell
      title={Strings.budgetGroupLabel}
      count={selectedGroups.length}
      summary={summary}
      expanded={expanded}
      onToggle={onToggleSection}
    >
      <FilterOptionPillList options={options} onToggle={onToggleGroup} />
    </FilterAccordionShell>
  );
}
