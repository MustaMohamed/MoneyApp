import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React from 'react';
import { View } from 'react-native';

import { BudgetRing } from '@/components/ui/budget_ring';
import { budgetRingLabelMaxWidth } from '@/components/ui/budget_ring.geometry';
import { Text } from '@/components/ui/text';
import { Size, Type, lineHeightFor } from '@/constants/theme';
import { BudgetLimitRowBody } from '@/modules/budget/components/budget_limit_row_body';
import type {
  CategoryBudgetRingRowVM,
  CategoryUnassignedRowVM,
} from '@/modules/budget/screens/budget/budget_categories.types';

import {
  CATEGORY_BUDGET_NESTED_ROW_STYLE,
  CATEGORY_BUDGET_ROW_STYLE,
} from './category_budget_row.geometry';

const RING_LABEL_MAX_WIDTH = budgetRingLabelMaxWidth(Size.budgetDetailRing, Size.budgetRingStroke);

const RING_LABEL_TEXT = {
  fontSize: Type.compactBadge,
  lineHeight: lineHeightFor(Type.compactBadge),
  maxWidth: RING_LABEL_MAX_WIDTH,
  textAlign: 'center' as const,
};

// Without a label the shell is no accessibility node, so a wrapping SwipeableRow is the row's one stop.
function RowShell({
  accessibilityLabel,
  nested,
  children,
}: {
  accessibilityLabel: string | undefined;
  nested: boolean;
  children: React.ReactNode;
}) {
  const accessible = accessibilityLabel !== undefined;
  return (
    <View
      accessible={accessible}
      accessibilityRole={accessible ? 'text' : undefined}
      accessibilityLabel={accessibilityLabel}
      style={nested ? CATEGORY_BUDGET_NESTED_ROW_STYLE : CATEGORY_BUDGET_ROW_STYLE}
    >
      {children}
    </View>
  );
}

export function CategoryBudgetRingRow({
  row,
  inSwipeableRow = false,
  nested = false,
}: {
  row: CategoryBudgetRingRowVM;
  inSwipeableRow?: boolean;
  nested?: boolean;
}) {
  return (
    <RowShell
      accessibilityLabel={inSwipeableRow ? undefined : row.accessibilityLabel}
      nested={nested}
    >
      <BudgetRing
        pct={row.ringShare}
        color={row.ringColor}
        size={Size.budgetDetailRing}
        stroke={Size.budgetRingStroke}
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          className="font-sora-bold text-foreground"
          style={RING_LABEL_TEXT}
        >
          {row.usedLabel}
        </Text>
      </BudgetRing>
      <BudgetLimitRowBody
        name={row.name}
        tag={row.tag}
        caption={row.caption}
        amountLabel={row.amountLabel}
        amountCode={row.amountCode}
        amountWord={row.amountWord}
        amountWordColor={row.amountWordColor}
        amountMinWidth={Size.budgetDetailAmountColumn}
      />
    </RowShell>
  );
}

export function CategoryUnassignedRow({
  row,
  nested = false,
}: {
  row: CategoryUnassignedRowVM;
  nested?: boolean;
}) {
  return (
    <RowShell accessibilityLabel={row.accessibilityLabel} nested={nested}>
      <View
        className="items-center justify-center rounded-full"
        style={{
          width: Size.budgetDetailRing,
          height: Size.budgetDetailRing,
          borderWidth: Size.hairline,
          borderColor: row.glyphColor,
        }}
      >
        <MaterialCommunityIcons name={row.glyphName} size={Size.rowGlyph} color={row.glyphColor} />
      </View>
      <BudgetLimitRowBody
        name={row.name}
        caption={row.caption}
        amountLabel={row.amountLabel}
        amountCode={row.amountCode}
        amountWord={row.amountWord}
        amountWordColor={row.amountWordColor}
        amountMinWidth={Size.budgetDetailAmountColumn}
      />
    </RowShell>
  );
}
