import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { Button } from '@/components/ui/button';
import { EmptyStateLink } from '@/components/ui/empty_state';
import { ListCard } from '@/components/ui/list_card';
import { SectionHeader } from '@/components/ui/section_header';
import { StatusTrack } from '@/components/ui/status_track';
import { Text } from '@/components/ui/text';
import { resolveOneLineTextProps, scaledTextStyle } from '@/components/ui/text_scale.geometry';
import { Strings } from '@/constants/strings';
import { Colors, FontFamily, Size, Spacing, Type, lineHeightFor } from '@/constants/theme';
import type {
  EmptyMonthPreviewRowVM,
  EmptyMonthPreviewVM,
} from '@/modules/budget/screens/budget/empty_month_preview.helpers';
import { ms } from '@/utils/responsive';

import { budgetCopyRowFaceStyles } from './budget_copy_row';
import {
  BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE,
  BUDGET_COPY_PREVIEW_ROW_PADDING_Y,
  BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE,
  BUDGET_COPY_ROW_PADDING_X,
} from './budget_copy_sheet.helpers';

// A2 `.bg-row.dim`: the name and amount at 60% of the foreground.
const EMPTY_MONTH_PREVIEW_DIM_OPACITY = 0.6;
const EMPTY_MONTH_PREVIEW_BODY_GAP = ms(6);

export function EmptyMonthPreview({
  preview,
  copyBusy,
  copyFailed,
  onUseThese,
  onStartEmpty,
}: {
  preview: EmptyMonthPreviewVM;
  copyBusy: boolean;
  copyFailed: boolean;
  onUseThese: () => void;
  onStartEmpty: () => void;
}) {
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
      <View style={styles.actions}>
        <View style={styles.stretch}>
          <Button
            variant="primary"
            flat
            label={preview.useTheseLabel}
            accessibilityLabel={preview.useTheseLabel}
            isLoading={copyBusy}
            isDisabled={copyBusy}
            onPress={onUseThese}
            testID="empty-month-use-these"
          />
        </View>
        <EmptyStateLink
          label={Strings.budgetEmptyMonthStartEmpty}
          onPress={onStartEmpty}
          isDisabled={copyBusy}
          testID="empty-month-start-empty"
        />
        {copyFailed ? (
          <View style={[styles.stretch, styles.status]}>
            <StatusTrack testID="empty-month-copy-status" message={Strings.budgetCopyError} />
          </View>
        ) : null}
      </View>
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
      <View style={[budgetCopyRowFaceStyles.tile, { backgroundColor: row.tileFill }]}>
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
        style={[styles.name, styles.dim, nameLine.style]}
      >
        {row.name}
      </Text>
      <View style={[budgetCopyRowFaceStyles.amount, styles.amount]}>
        <Text style={[budgetCopyRowFaceStyles.amountText, styles.dim]}>{row.amountText}</Text>
        <Text style={budgetCopyRowFaceStyles.amountCode}>{row.amountCode}</Text>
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
  name: {
    flex: 1,
    minWidth: 0,
    fontFamily: FontFamily.interMedium,
    color: Colors.dark.text1,
  },
  dim: {
    opacity: EMPTY_MONTH_PREVIEW_DIM_OPACITY,
  },
  amount: {
    flexShrink: 0,
  },
  actions: {
    alignItems: 'center',
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  stretch: {
    alignSelf: 'stretch',
  },
  status: {
    marginTop: Spacing.md,
  },
  overflow: {
    flex: 1,
    minWidth: 0,
    fontFamily: FontFamily.interRegular,
    color: Colors.dark.text2,
  },
});
