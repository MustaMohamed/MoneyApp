import { Typography } from 'heroui-native';
import React from 'react';
import { View } from 'react-native';

import { DETAIL_HERO_TILE_STYLE } from '@/components/ui/detail_hero.geometry';
import { LetterSpacing, Radius, Size, Type, lineHeightFor } from '@/constants/theme';
import type { DateTileParts } from '@/utils/format_date';

const DATE_TILE_MONTH_OPACITY = 0.85;

const DATE_TILE_SIZES = {
  sm: {
    tile: {
      ...DETAIL_HERO_TILE_STYLE,
      width: Size.spendingPlanLimitTile,
      height: Size.spendingPlanLimitTile,
      borderRadius: Radius.sm,
    },
    month: Type.chipMeta,
    day: Type.caption,
  },
  lg: { tile: DETAIL_HERO_TILE_STYLE, month: Type.pillLabel, day: Type.dateTileDay },
} as const;

export interface DateTileProps extends DateTileParts {
  fill: string;
  ink: string;
  size?: keyof typeof DATE_TILE_SIZES;
}

/** No HeroUI primitive draws a two-line date square: `Avatar` holds one fallback text and `Chip` is a one-line pill. */
export function DateTile({
  month,
  day,
  fill,
  ink,
  size = 'lg',
}: DateTileProps): React.ReactElement {
  const sizes = DATE_TILE_SIZES[size];
  return (
    // The caller's own label speaks for the tile.
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{ ...sizes.tile, backgroundColor: fill }}
    >
      <Typography
        allowFontScaling={false}
        numberOfLines={1}
        className="font-sora-bold"
        style={{
          color: ink,
          opacity: DATE_TILE_MONTH_OPACITY,
          letterSpacing: LetterSpacing.eyebrow,
          fontSize: sizes.month,
          lineHeight: lineHeightFor(sizes.month),
        }}
      >
        {month}
      </Typography>
      <Typography
        allowFontScaling={false}
        numberOfLines={1}
        className="font-sora-bold tabular-nums"
        style={{
          color: ink,
          fontSize: sizes.day,
          lineHeight: lineHeightFor(sizes.day),
        }}
      >
        {day}
      </Typography>
    </View>
  );
}
