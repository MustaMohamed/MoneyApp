import { PressableFeedback } from 'heroui-native';
import React from 'react';
import { View, type ViewStyle } from 'react-native';

import { DateTile } from '@/components/ui/date_tile';
import { Size, Spacing } from '@/constants/theme';
import { BudgetLimitRowBody } from '@/modules/budget/components/budget_limit_row_body';
import { BudgetBar } from '@/modules/budget/screens/budget/components/budget_bar';
import { SpendingPlanCategoryChip } from '@/modules/budget/screens/budget/components/spending_plan_category_chip';
import type { SpendingPlanRowVM } from '@/modules/budget/screens/budget/spending_plans.types';
import { ms } from '@/utils/responsive';

const HEAD_STYLE: ViewStyle = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: Spacing.sm,
  paddingHorizontal: Spacing.md,
  paddingTop: ms(10),
  paddingBottom: ms(6),
};

// The chips start under the name, past the tile and its gap.
const CHIPS_STYLE: ViewStyle = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  gap: ms(6),
  paddingLeft: Spacing.md + Size.spendingPlanLimitTile + Spacing.sm,
  paddingRight: Spacing.md,
  paddingBottom: Spacing.sm,
};

interface SpendingPlanCardProps {
  row: SpendingPlanRowVM;
  onOpenDetails: (id: string) => void;
}

export function SpendingPlanCard({ row, onOpenDetails }: SpendingPlanCardProps) {
  const { card } = row;
  return (
    <PressableFeedback
      accessibilityRole="button"
      accessibilityLabel={card.accessibilityLabel}
      onPress={() => onOpenDetails(row.id)}
    >
      <View style={HEAD_STYLE}>
        <DateTile {...card.dateTile} size="sm" />
        <BudgetLimitRowBody
          name={row.name}
          tag={card.tag}
          caption={card.caption}
          amountLabel={card.amountLabel}
          amountCode={card.amountCode}
          amountWord={card.amountMeta}
          amountWordColor={card.amountMetaColor}
          amountMinWidth={Size.budgetDetailAmountColumn}
          dimmed={card.dimmed}
          captionWraps
        >
          {card.bar ? (
            <BudgetBar
              pct={card.bar.share}
              status="under"
              color={card.bar.color}
              height={Size.spendingPlanLimitTrack}
              tickPercentage={card.bar.tickPercentage}
            />
          ) : null}
        </BudgetLimitRowBody>
      </View>
      {/* HeroUI's Chip root is a Pressable that would take the row's tap. */}
      <View pointerEvents="none" style={CHIPS_STYLE}>
        {card.chips.map((chip) => (
          <SpendingPlanCategoryChip key={chip.id} chip={chip} dimmed={card.dimmed} />
        ))}
      </View>
    </PressableFeedback>
  );
}
