import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Accordion, PressableFeedback } from 'heroui-native';
import React from 'react';
import { View } from 'react-native';

import { BudgetRing } from '@/components/ui/budget_ring';
import { Text } from '@/components/ui/text';
import { Strings } from '@/constants/strings';
import { Colors, Size, Type, lineHeightFor } from '@/constants/theme';
import { BudgetLimitRowBody } from '@/modules/budget/components/budget_limit_row_body';
import type { CategoryBudgetRowVM } from '@/modules/budget/screens/budget/budget_categories.types';
import {
  CategoryBudgetRingRow,
  CategoryUnassignedRow,
} from '@/modules/budget/screens/budget/category_detail/components/category_budget_ring_row';
import {
  CATEGORY_BUDGET_NESTED_ROW_STYLE,
  CATEGORY_BUDGET_ROW_STYLE,
} from '@/modules/budget/screens/budget/category_detail/components/category_budget_row.geometry';
import { toIconName } from '@/utils/icon_name_guard';

const DETAILS_TEXT = { flex: 1, fontSize: Type.caption, lineHeight: lineHeightFor(Type.caption) };

export interface CategoryBudgetRowProps {
  row: CategoryBudgetRowVM;
  isOpen: boolean;
  onPress: (categoryId: string) => void;
  onViewDetails: (categoryId: string) => void;
}

function RowHead({ row }: { row: CategoryBudgetRowVM }) {
  return (
    <>
      <BudgetRing pct={row.usedPct} color={row.ringColor} size={Size.budgetCardRing}>
        <MaterialCommunityIcons
          name={toIconName(row.icon, 'tag-outline')}
          size={Size.iconSm}
          color={row.color}
        />
      </BudgetRing>
      <BudgetLimitRowBody
        name={row.name}
        tag={row.tag}
        caption={row.caption}
        amountLabel={row.balanceAmountLabel}
        amountCode={row.amountCode}
        amountWord={row.amountWord}
        amountWordColor={row.amountWordColor}
        amountMinWidth={Size.budgetDetailAmountColumn}
      />
    </>
  );
}

function CategoryBudgetRowComponent({
  row,
  isOpen,
  onPress,
  onViewDetails,
}: CategoryBudgetRowProps) {
  if (!row.expands) {
    return (
      <PressableFeedback
        accessibilityRole="button"
        accessibilityLabel={row.accessibilityLabel}
        onPress={() => onPress(row.categoryId)}
        style={CATEGORY_BUDGET_ROW_STYLE}
      >
        <RowHead row={row} />
      </PressableFeedback>
    );
  }

  return (
    <Accordion
      selectionMode="single"
      value={isOpen ? row.categoryId : ''}
      onValueChange={() => onPress(row.categoryId)}
      hideSeparator
    >
      <Accordion.Item value={row.categoryId}>
        <Accordion.Trigger
          accessibilityLabel={row.accessibilityLabel}
          accessibilityState={{ expanded: isOpen }}
          style={CATEGORY_BUDGET_ROW_STYLE}
        >
          <RowHead row={row} />
          <Accordion.Indicator isAnimatedStyleActive={false}>
            <MaterialCommunityIcons
              name={isOpen ? 'chevron-up' : 'chevron-down'}
              size={Size.iconXs}
              color={Colors.dark.text2}
            />
          </Accordion.Indicator>
        </Accordion.Trigger>
        <Accordion.Content className="border-separator border-t px-0 pb-0" style={{ padding: 0 }}>
          <View className="bg-background/45">
            {row.ringRows.map((ringRow, index) => (
              <View
                key={ringRow.id}
                className={index > 0 ? 'border-separator border-t' : undefined}
              >
                <CategoryBudgetRingRow row={ringRow} nested />
              </View>
            ))}
            {row.unassigned ? (
              <View className="border-separator border-t">
                <CategoryUnassignedRow row={row.unassigned} nested />
              </View>
            ) : null}
            <PressableFeedback
              accessibilityRole="button"
              accessibilityLabel={Strings.budgetViewCategoryDetailsA11y(row.name)}
              onPress={() => onViewDetails(row.categoryId)}
              className="border-separator border-t"
              style={CATEGORY_BUDGET_NESTED_ROW_STYLE}
            >
              <Text className="font-inter-medium text-accent" style={DETAILS_TEXT}>
                {Strings.budgetViewCategoryDetails(row.name)}
              </Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={Size.iconXs}
                color={Colors.dark.text2}
              />
            </PressableFeedback>
          </View>
        </Accordion.Content>
      </Accordion.Item>
    </Accordion>
  );
}

export const CategoryBudgetRow = React.memo(CategoryBudgetRowComponent);
CategoryBudgetRow.displayName = 'CategoryBudgetRow';
