import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { ListCard } from '@/components/ui/list_card';
import { SectionHeader } from '@/components/ui/section_header';
import { Text } from '@/components/ui/text';
import { resolveOneLineTextProps, scaledTextStyle } from '@/components/ui/text_scale.geometry';
import { Colors, FontFamily, Radius, Size, Spacing, Type, lineHeightFor } from '@/constants/theme';
import type {
  EmptyMonthPreviewRowVM,
  EmptyMonthPreviewVM,
} from '@/modules/budget/screens/budget/empty_month_preview.helpers';
import { ms } from '@/utils/responsive';

import {
  BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE,
  BUDGET_COPY_PREVIEW_ROW_PADDING_Y,
  BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE,
  BUDGET_COPY_ROW_PADDING_X,
} from './budget_copy_sheet.helpers';

// A2 `.bg-row.dim`: the name and amount at 60% of the foreground.
const EMPTY_MONTH_PREVIEW_DIM_OPACITY = 0.6;
const EMPTY_MONTH_PREVIEW_BODY_GAP = ms(6);

export function EmptyMonthPreview({ preview }: { preview: EmptyMonthPreviewVM }) {
  const { fontScale } = useWindowDimensions();
  const nameLine = resolveOneLineTextProps(
    scaledTextStyle(BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE, fontScale),
  );
  const overflowLine = resolveOneLineTextProps(
    scaledTextStyle(BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE, fontScale),
  );
  return (
    <View testID="empty-month-preview">
      <View style={styles.intro}>
        <Text style={styles.title}>{preview.title}</Text>
        <Text style={styles.body}>{preview.body}</Text>
      </View>
      <SectionHeader title={preview.cardTitle} meta={preview.totalLabel} count={preview.count} />
      <ListCard className="mx-4">
        {preview.rows.map((row, index) => (
          <EmptyMonthPreviewRow key={row.id} row={row} separated={index > 0} nameLine={nameLine} />
        ))}
        {preview.overflowLabel !== undefined ? (
          <View className="border-separator border-t" style={styles.row}>
            <Text
              numberOfLines={overflowLine.numberOfLines}
              allowFontScaling={overflowLine.allowFontScaling}
              style={[styles.overflow, overflowLine.style]}
            >
              {preview.overflowLabel}
            </Text>
          </View>
        ) : null}
      </ListCard>
    </View>
  );
}

function EmptyMonthPreviewRow({
  row,
  separated,
  nameLine,
}: {
  row: EmptyMonthPreviewRowVM;
  separated: boolean;
  nameLine: ReturnType<typeof resolveOneLineTextProps>;
}) {
  return (
    <View className={separated ? 'border-separator border-t' : undefined} style={styles.row}>
      <View style={[styles.tile, { backgroundColor: row.tileFill }]}>
        <MaterialCommunityIcons
          accessible={false}
          name={row.glyphName}
          size={Size.iconXs}
          color={row.glyphColor}
        />
      </View>
      <Text
        numberOfLines={nameLine.numberOfLines}
        allowFontScaling={nameLine.allowFontScaling}
        style={[styles.name, nameLine.style]}
      >
        {row.name}
      </Text>
      <View style={styles.amount}>
        <Text style={styles.amountText}>{row.amountText}</Text>
        <Text style={styles.amountCode}>{row.amountCode}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: {
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.md,
    gap: EMPTY_MONTH_PREVIEW_BODY_GAP,
  },
  title: {
    fontFamily: FontFamily.soraSemi,
    fontSize: Type.emptyTitle,
    lineHeight: lineHeightFor(Type.emptyTitle),
    color: Colors.dark.text1,
  },
  body: {
    fontFamily: FontFamily.interRegular,
    fontSize: Type.meta,
    lineHeight: lineHeightFor(Type.meta),
    color: Colors.dark.text2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: Size.budgetCopyPreviewRowHeight,
    paddingHorizontal: BUDGET_COPY_ROW_PADDING_X,
    paddingVertical: BUDGET_COPY_PREVIEW_ROW_PADDING_Y,
  },
  tile: {
    width: Size.spendingPlanLimitTile,
    height: Size.spendingPlanLimitTile,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    flex: 1,
    minWidth: 0,
    fontFamily: FontFamily.interMedium,
    color: Colors.dark.text1,
    opacity: EMPTY_MONTH_PREVIEW_DIM_OPACITY,
  },
  amount: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexShrink: 0,
    gap: Spacing.xxs,
  },
  amountText: {
    fontFamily: FontFamily.soraRegular,
    fontSize: BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE,
    lineHeight: lineHeightFor(BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE),
    color: Colors.dark.text1,
    opacity: EMPTY_MONTH_PREVIEW_DIM_OPACITY,
  },
  amountCode: {
    fontFamily: FontFamily.interRegular,
    fontSize: BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE,
    lineHeight: lineHeightFor(BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE),
    color: Colors.dark.text2,
  },
  overflow: {
    flex: 1,
    minWidth: 0,
    fontFamily: FontFamily.interRegular,
    color: Colors.dark.text2,
  },
});
