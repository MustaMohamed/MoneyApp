import { cn } from 'heroui-native';
import React from 'react';
import { View, useWindowDimensions } from 'react-native';

import { StatusBadge } from '@/components/ui/status_badge';
import { Text } from '@/components/ui/text';
import {
  resolveLoneWordLines,
  resolveRowStacking,
  resolveUncappedLinesAboveOne,
} from '@/components/ui/text_scale.geometry';
import { Spacing, Type, lineHeightFor } from '@/constants/theme';
import type { BudgetLimitTag } from '@/modules/budget/utils/budget_hero';

const MICRO_TEXT = { fontSize: Type.micro, lineHeight: lineHeightFor(Type.micro) };
const NAME_TEXT = { fontSize: Type.bodyStrong, lineHeight: lineHeightFor(Type.bodyStrong) };
const BODY_STYLE = { flex: 1, columnGap: Spacing.sm, rowGap: Spacing.xxs };

interface BudgetLimitRowBodyProps {
  name: string;
  tag?: BudgetLimitTag;
  caption: string;
  amountLabel: string;
  amountCode: string;
  amountWord: string;
  amountWordColor: string;
  amountMinWidth?: number;
  dimmed?: boolean;
  captionWraps?: boolean;
  children?: React.ReactNode;
}

export function BudgetLimitRowBody({
  name,
  tag,
  caption,
  amountLabel,
  amountCode,
  amountWord,
  amountWordColor,
  amountMinWidth,
  dimmed = false,
  captionWraps = false,
  children,
}: BudgetLimitRowBodyProps) {
  const { fontScale } = useWindowDimensions();
  const stacked = resolveRowStacking(fontScale) === 'stacked';
  const lines = resolveUncappedLinesAboveOne(1, fontScale);
  const ink = dimmed ? 'text-foreground/60' : 'text-foreground';
  return (
    <View
      className="min-w-0"
      style={[BODY_STYLE, { flexDirection: 'row', flexWrap: stacked ? 'wrap' : 'nowrap' }]}
    >
      <View
        className="min-w-0 justify-center"
        // Stacked, the name keeps its words whole and an amount too wide beside it drops under it.
        style={stacked ? { flexGrow: 1, flexShrink: 0, maxWidth: '100%' } : { flex: 1 }}
      >
        <View
          className={stacked ? 'items-start' : 'items-center'}
          style={{ flexDirection: stacked ? 'column' : 'row', gap: Spacing.xxs }}
        >
          <Text
            className={cn('font-inter-medium', ink)}
            numberOfLines={resolveLoneWordLines(name, lines, fontScale)}
            style={{ ...NAME_TEXT, flexShrink: 1 }}
          >
            {name}
          </Text>
          {tag ? <StatusBadge {...tag} size="xs" /> : null}
        </View>
        <Text
          className="font-inter text-content-secondary mt-0.5"
          numberOfLines={captionWraps ? undefined : lines}
          style={MICRO_TEXT}
        >
          {caption}
        </Text>
        {children}
      </View>
      <View
        className="items-end justify-center"
        style={amountMinWidth === undefined ? undefined : { minWidth: amountMinWidth }}
      >
        <View className="items-baseline" style={{ flexDirection: 'row', gap: Spacing.xxs }}>
          <Text className={cn('font-sora', ink)} style={NAME_TEXT}>
            {amountLabel}
          </Text>
          <Text className="font-inter text-content-secondary" style={MICRO_TEXT}>
            {amountCode}
          </Text>
        </View>
        <Text className="font-inter mt-0.5" style={{ ...MICRO_TEXT, color: amountWordColor }}>
          {amountWord}
        </Text>
      </View>
    </View>
  );
}
