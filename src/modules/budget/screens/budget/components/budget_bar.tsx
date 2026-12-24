import { View, type ViewStyle } from 'react-native';

import { Colors, Size, Spacing, withAlpha } from '@/constants/theme';
import { CoreTokens } from '@/constants/theme_tokens';
import type { BudgetStatus } from '@/modules/budget/screens/budget/budget.helpers';
import { ms } from '@/utils/responsive';

const STATUS_COLOR: Record<BudgetStatus, string> = {
  under: Colors.dark.gold,
  warning: Colors.dark.warning,
  over: Colors.dark.negative,
};

const TICK_WIDTH = Spacing.xxxs + 2 * Size.hairline;
const TICK_STYLE: Readonly<ViewStyle> = Object.freeze({
  position: 'absolute',
  width: TICK_WIDTH,
  height: Size.spendingPlanLimitTick + 2 * Size.hairline,
  borderWidth: Size.hairline,
  borderRadius: Size.hairline,
  borderColor: CoreTokens.surface,
  backgroundColor: withAlpha(CoreTokens.text1, 'CC'),
});

// The offset slides with the percent so the tick stays on the track at 0 and 100.
const tickAt = (percent: number, height: number): ViewStyle => ({
  bottom: (height - Size.spendingPlanLimitTick) / 2 - Size.hairline,
  left: `${percent}%`,
  transform: [{ translateX: (-TICK_WIDTH * percent) / 100 }],
});

export interface BudgetBarProps {
  pct: number;
  status: BudgetStatus;
  color?: string;
  height?: number;
  /** Where today falls on the track, 0 to 100. */
  tickPercentage?: number;
}

export function BudgetBar({ pct, status, color, height = ms(7), tickPercentage }: BudgetBarProps) {
  const width = `${Math.min(Math.max(pct, 0), 1) * 100}%` as const;
  const track = (
    <View className="bg-default mt-1 overflow-hidden rounded-full" style={{ height }}>
      <View
        className="h-full rounded-full"
        style={{ width, backgroundColor: color ?? STATUS_COLOR[status] }}
      />
    </View>
  );
  if (tickPercentage === undefined) return track;
  return (
    <View>
      {track}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={[TICK_STYLE, tickAt(tickPercentage, height)]}
      />
    </View>
  );
}
