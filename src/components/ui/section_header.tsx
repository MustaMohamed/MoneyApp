import { LinkButton, Typography } from 'heroui-native';
import React from 'react';
import { View, useWindowDimensions } from 'react-native';

import {
  resolveOneLineTextProps,
  resolveRowStacking,
  scaledTextStyle,
} from '@/components/ui/text_scale.geometry';
import {
  Colors,
  HIT_SLOP_UNCLIPPED_STYLE,
  Spacing,
  type TouchFloorHitSlop,
  Type,
  lineHeightFor,
} from '@/constants/theme';

import {
  SECTION_HEADER_GROUPED_LINK_MIN_HEIGHT,
  SECTION_HEADER_MARGIN_BOTTOM,
  SECTION_HEADER_MARGIN_TOP,
} from './section_header.geometry';

export interface SectionHeaderProps {
  title: string;
  meta?: string;
  count?: number;
  action?: {
    label: string;
    onPress: () => void;
    hitSlop?: TouchFloorHitSlop;
    accessibilityLabel?: string;
  };
}

export function SectionHeader({ title, meta, count, action }: SectionHeaderProps) {
  const { fontScale } = useWindowDimensions();
  const caption = scaledTextStyle(Type.caption, fontScale);
  const captionLine = resolveOneLineTextProps(caption);
  const wraps = meta !== undefined && resolveRowStacking(fontScale) === 'stacked';
  const countPill =
    count !== undefined && count > 0 ? (
      <View className="rounded-full px-2 py-0.5" style={{ backgroundColor: Colors.dark.goldTint }}>
        <Typography
          className="font-sora-bold"
          style={{
            color: Colors.shared.cairoGold,
            fontSize: Type.caption,
            lineHeight: lineHeightFor(Type.caption),
          }}
        >
          {count}
        </Typography>
      </View>
    ) : null;
  const metaGroup =
    meta === undefined ? (
      countPill
    ) : (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
        <Typography
          allowFontScaling={false}
          className="font-sora text-content-secondary"
          style={caption}
        >
          {meta}
        </Typography>
        {countPill}
      </View>
    );
  const grouped = metaGroup !== null && action !== undefined;
  const linkStyle = grouped
    ? { flexShrink: 1, minHeight: SECTION_HEADER_GROUPED_LINK_MIN_HEIGHT }
    : { flexShrink: 1 };
  const link = action ? (
    <LinkButton
      size="sm"
      onPress={action.onPress}
      accessibilityRole="button"
      accessibilityLabel={action.accessibilityLabel ?? action.label}
      {...(action.hitSlop === undefined
        ? { style: linkStyle }
        : { hitSlop: action.hitSlop, style: { ...linkStyle, ...HIT_SLOP_UNCLIPPED_STYLE } })}
    >
      <LinkButton.Label {...captionLine} className="text-accent font-inter-semibold">
        {action.label}
      </LinkButton.Label>
    </LinkButton>
  ) : null;
  return (
    <View
      className="flex-row items-center justify-between"
      style={{
        flexDirection: 'row',
        marginHorizontal: Spacing.md,
        marginTop: SECTION_HEADER_MARGIN_TOP,
        marginBottom: SECTION_HEADER_MARGIN_BOTTOM,
        gap: Spacing.xs,
        ...(wraps ? { flexWrap: 'wrap' } : {}),
      }}
    >
      <Typography
        {...captionLine}
        {...(wraps ? { numberOfLines: undefined } : {})}
        className="font-inter-semibold text-muted tracking-wide uppercase"
        style={{
          ...captionLine.style,
          // Wrapping, the title keeps its words whole; the group shares its line while both fit and drops under it once they do not.
          ...(wraps ? { flexGrow: 1, flexShrink: 0, maxWidth: '100%' } : { flex: 1 }),
        }}
      >
        {title}
      </Typography>
      {grouped ? (
        // A total too wide for its line drops See all under it, `Spacing.xs` down.
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            flexShrink: 1,
            alignItems: 'center',
            columnGap: Spacing.sm,
            rowGap: Spacing.xs,
          }}
        >
          {metaGroup}
          {link}
        </View>
      ) : (
        <>
          {metaGroup}
          {link}
        </>
      )}
    </View>
  );
}
