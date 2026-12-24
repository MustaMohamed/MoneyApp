import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Chip, cn } from 'heroui-native';
import React from 'react';
import { useWindowDimensions, type ViewStyle } from 'react-native';

import { SELECTABLE_PILL_CONTAINER_CLASS, SELECTABLE_PILL_LABEL_CLASS } from '@/components/ui/chip';
import { SOLID_GOLD_SELECTED_RADIUS } from '@/components/ui/tabs.geometry';
import {
  resolveLoneWordLines,
  resolveUncappedLinesAboveOne,
} from '@/components/ui/text_scale.geometry';
import { Size, Spacing, Type, lineHeightFor } from '@/constants/theme';
import type { SpendingPlanCardChipVM } from '@/modules/budget/screens/budget/spending_plans.types';
import { toIconName } from '@/utils/icon_name_guard';

const CHIP_STYLE: ViewStyle = {
  minHeight: Size.spendingPlanChipHeight,
  paddingVertical: Spacing.xxxs,
  paddingHorizontal: Spacing.xs,
  gap: Spacing.xxs,
  borderRadius: SOLID_GOLD_SELECTED_RADIUS,
};

interface SpendingPlanCategoryChipProps {
  chip: SpendingPlanCardChipVM;
  dimmed: boolean;
}

export function SpendingPlanCategoryChip({
  chip,
  dimmed,
}: SpendingPlanCategoryChipProps): React.ReactElement {
  const { fontScale } = useWindowDimensions();
  return (
    <Chip
      size="sm"
      variant="secondary"
      color="default"
      animation="disable-all"
      accessibilityRole="text"
      accessibilityLabel={chip.accessibilityLabel}
      // Focusable, Android gives the chip a click listener, a target under 44 dp.
      focusable={false}
      className={cn('max-w-full border', SELECTABLE_PILL_CONTAINER_CLASS.unselected)}
      style={CHIP_STYLE}
    >
      {chip.glyph ? (
        <MaterialCommunityIcons
          name={toIconName(chip.glyph.icon, 'tag-outline')}
          size={Size.iconMicro}
          color={chip.glyph.color}
        />
      ) : null}
      <Chip.Label
        numberOfLines={resolveLoneWordLines(
          chip.label,
          resolveUncappedLinesAboveOne(1, fontScale),
          fontScale,
        )}
        className={cn(
          SELECTABLE_PILL_LABEL_CLASS.unselected,
          dimmed && 'text-foreground/60',
          chip.glyph === undefined && 'text-foreground/55',
        )}
        style={{ fontSize: Type.overline, lineHeight: lineHeightFor(Type.overline), flexShrink: 1 }}
      >
        {chip.label}
      </Chip.Label>
    </Chip>
  );
}
