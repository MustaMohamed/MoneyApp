import React from 'react';
import { View, useWindowDimensions } from 'react-native';

import { DetailRowsCard } from '@/components/ui/detail_rows_card';
import { SectionHeader } from '@/components/ui/section_header';
import { SwipeableRow } from '@/components/ui/swipeable_row';
import { Text } from '@/components/ui/text';
import { Strings } from '@/constants/strings';
import { Type, lineHeightFor } from '@/constants/theme';
import {
  BUDGET_CATEGORY_DETAIL_BUDGETS_CARD_TEST_ID,
  type CategoryBudgetsCardVM,
  buildCategoryBudgetRowActions,
} from '@/modules/budget/screens/budget/category_detail/category_detail.helpers';

import { CategoryBudgetRingRow, CategoryUnassignedRow } from './category_budget_ring_row';
import { resolveCategoryBudgetsAddHitSlop } from './category_budget_row.geometry';

const EMPTY_LINE_TEXT = { fontSize: Type.caption, lineHeight: lineHeightFor(Type.caption) };

interface CategoryBudgetsCardProps {
  card: CategoryBudgetsCardVM;
  onAddBudget?: () => void;
  onEditBudget: (budgetId: string) => void;
  onRemoveBudget: (budgetId: string) => void;
}

export function CategoryBudgetsCard({
  card,
  onAddBudget,
  onEditBudget,
  onRemoveBudget,
}: CategoryBudgetsCardProps) {
  const { fontScale } = useWindowDimensions();
  return (
    <>
      <SectionHeader
        title={Strings.budgetCategoryDetailBudgetsTitle}
        count={card.count}
        action={
          onAddBudget
            ? {
                label: Strings.budgetAddCategory,
                onPress: onAddBudget,
                hitSlop: resolveCategoryBudgetsAddHitSlop(fontScale, card.count),
              }
            : undefined
        }
      />
      <DetailRowsCard testID={BUDGET_CATEGORY_DETAIL_BUDGETS_CARD_TEST_ID}>
        {card.emptyLine === undefined ? (
          <>
            {card.rows.map((row, index) => (
              <View key={row.id} className={index > 0 ? 'border-separator border-t' : undefined}>
                <SwipeableRow
                  rowId={row.id}
                  actions={buildCategoryBudgetRowActions(row.id, onEditBudget, onRemoveBudget)}
                  accessibilityLabel={row.accessibilityLabel}
                >
                  <CategoryBudgetRingRow row={row} inSwipeableRow />
                </SwipeableRow>
              </View>
            ))}
            {card.unassigned ? (
              <View className="border-separator border-t">
                <CategoryUnassignedRow row={card.unassigned} />
              </View>
            ) : null}
          </>
        ) : (
          <Text className="font-inter text-content-secondary px-4 py-3" style={EMPTY_LINE_TEXT}>
            {card.emptyLine}
          </Text>
        )}
      </DetailRowsCard>
    </>
  );
}
