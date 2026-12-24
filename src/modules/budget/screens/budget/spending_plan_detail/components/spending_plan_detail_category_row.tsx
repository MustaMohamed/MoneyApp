import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React from 'react';
import { View } from 'react-native';

import { Radius, Size, Spacing } from '@/constants/theme';
import { BudgetLimitRowBody } from '@/modules/budget/components/budget_limit_row_body';
import { BudgetBar } from '@/modules/budget/screens/budget/components/budget_bar';
import type { SpendingPlanDetailCategoryRowVM } from '@/modules/budget/screens/budget/spending_plans.types';
import { toIconName } from '@/utils/icon_name_guard';

interface Props {
  row: SpendingPlanDetailCategoryRowVM;
  tickPercentage?: number;
}

const TILE_STYLE = { width: Size.spendingPlanLimitTile, height: Size.spendingPlanLimitTile };

// D2 `.bg-row.sm`: a row with no limit pads 8 dp top and bottom and has no bar, so no min height.
export function SpendingPlanDetailCategoryRow({ row, tickPercentage }: Props) {
  const allocated = row.kind === 'allocated';
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={row.accessibilityLabel}
      style={{
        flexDirection: 'row',
        gap: Spacing.sm,
        ...(allocated ? { minHeight: Size.spendingPlanLimitRowHeight } : {}),
      }}
      className={allocated ? 'items-center px-4 py-2.5' : 'items-center px-4 py-2'}
    >
      <View
        className="items-center justify-center"
        style={[TILE_STYLE, { borderRadius: Radius.sm, backgroundColor: row.tileFill }]}
      >
        <MaterialCommunityIcons
          accessible={false}
          name={toIconName(row.icon, 'tag-outline')}
          size={Size.iconXs}
          color={row.glyphColor}
        />
      </View>
      <BudgetLimitRowBody
        name={row.categoryName}
        tag={allocated ? row.tag : undefined}
        caption={row.supportingLabel}
        amountLabel={row.amountLabel}
        amountCode={row.amountCode}
        amountWord={row.balanceLabel}
        amountWordColor={row.balanceColor}
      >
        {allocated ? (
          <BudgetBar
            pct={row.pct}
            status="under"
            color={row.progressColor}
            height={Size.spendingPlanLimitTrack}
            tickPercentage={tickPercentage}
          />
        ) : null}
      </BudgetLimitRowBody>
    </View>
  );
}
