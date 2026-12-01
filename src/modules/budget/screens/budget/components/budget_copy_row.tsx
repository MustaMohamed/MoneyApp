import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Checkbox, PressableFeedback } from 'heroui-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { StatusBadge } from '@/components/ui/status_badge';
import { Text } from '@/components/ui/text';
import { useWordSafeLines } from '@/components/ui/word_safe_lines.hook';
import { Strings } from '@/constants/strings';
import { Colors, FontFamily, Radius, Size, Spacing, lineHeightFor } from '@/constants/theme';
import type { BudgetCopyRowVM } from '@/modules/budget/screens/budget/budget.helpers';

import {
  BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE,
  BUDGET_COPY_PREVIEW_ROW_META_MARGIN_TOP,
  BUDGET_COPY_PREVIEW_ROW_PADDING_Y,
  BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE,
  BUDGET_COPY_ROW_PADDING_X,
  BUDGET_COPY_ROW_SEPARATOR_WIDTH,
  BUDGET_COPY_ROW_STACKED_TAG_GAP,
  resolveBudgetCopyRowPresentation,
  resolveBudgetCopyRowTextSizes,
} from './budget_copy_sheet.helpers';

interface BudgetCopyRowProps {
  row: BudgetCopyRowVM;
  selected: boolean;
  separated: boolean;
  minHeight: number;
  stacked: boolean;
  lines: number | undefined;
  fontScale: number;
  copyBusy: boolean;
  onToggleBudget: (budgetId: string) => void;
}

export function BudgetCopyRow({
  row,
  selected,
  separated,
  minHeight,
  stacked,
  lines,
  fontScale,
  copyBusy,
  onToggleBudget,
}: BudgetCopyRowProps) {
  const presentation = resolveBudgetCopyRowPresentation(row);
  const titleLines = useWordSafeLines(row.name, lines, fontScale);
  const textSizes = resolveBudgetCopyRowTextSizes(fontScale);
  return (
    <PressableFeedback
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled: copyBusy }}
      accessibilityLabel={Strings.budgetCopyToggleA11y(row.name)}
      isDisabled={copyBusy}
      onPress={() => onToggleBudget(row.id)}
      style={[styles.row, { minHeight }, separated && budgetCopyRowSeparatorStyle]}
    >
      <View pointerEvents="none">
        <Checkbox
          isSelected={selected}
          isDisabled={copyBusy}
          className="border-accent/70 bg-surface size-5 border"
        />
      </View>
      <View style={[budgetCopyRowFaceStyles.tile, { backgroundColor: presentation.tileFill }]}>
        <MaterialCommunityIcons
          accessible={false}
          name={presentation.glyphName}
          size={Size.iconXs}
          color={presentation.glyphColor}
        />
      </View>
      <View style={styles.center}>
        <View style={stacked ? styles.nameLineStacked : [styles.nameLine, styles.nameLineRow]}>
          <Text
            allowFontScaling={false}
            style={[
              styles.title,
              { fontSize: textSizes.title, lineHeight: lineHeightFor(textSizes.title) },
            ]}
            numberOfLines={titleLines.numberOfLines}
            onTextLayout={titleLines.onTextLayout}
            onLayout={titleLines.onLayout}
          >
            {row.name}
          </Text>
          <StatusBadge
            label={presentation.tag.label}
            fill={presentation.tag.fill}
            foreground={presentation.tag.foreground}
            size="xs"
          />
        </View>
        <Text
          allowFontScaling={false}
          style={[
            styles.meta,
            { fontSize: textSizes.meta, lineHeight: lineHeightFor(textSizes.meta) },
          ]}
          numberOfLines={lines}
        >
          {presentation.caption}
        </Text>
      </View>
      <View style={budgetCopyRowFaceStyles.amount}>
        <Text style={budgetCopyRowFaceStyles.amountText}>{presentation.amountText}</Text>
        <Text style={budgetCopyRowFaceStyles.amountCode}>{presentation.amountCode}</Text>
      </View>
    </PressableFeedback>
  );
}

export const budgetCopyRowSeparatorStyle = {
  borderTopWidth: BUDGET_COPY_ROW_SEPARATOR_WIDTH,
  borderTopColor: Colors.dark.border,
} as const;

export const budgetCopyRowFaceStyles = StyleSheet.create({
  tile: {
    width: Size.spendingPlanLimitTile,
    height: Size.spendingPlanLimitTile,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amount: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.xxs,
  },
  amountText: {
    fontFamily: FontFamily.soraRegular,
    fontSize: BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE,
    lineHeight: lineHeightFor(BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE),
    color: Colors.dark.text1,
  },
  amountCode: {
    fontFamily: FontFamily.interRegular,
    fontSize: BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE,
    lineHeight: lineHeightFor(BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE),
    color: Colors.dark.text2,
  },
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: BUDGET_COPY_ROW_PADDING_X,
    paddingVertical: BUDGET_COPY_PREVIEW_ROW_PADDING_Y,
  },
  center: {
    flex: 1,
    minWidth: 0,
  },
  nameLine: {
    minHeight: lineHeightFor(BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE),
  },
  nameLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xxs,
  },
  nameLineStacked: {
    alignItems: 'flex-start',
    gap: BUDGET_COPY_ROW_STACKED_TAG_GAP,
  },
  title: {
    flexShrink: 1,
    fontFamily: FontFamily.interMedium,
    color: Colors.dark.text1,
  },
  meta: {
    fontFamily: FontFamily.interRegular,
    color: Colors.dark.text2,
    marginTop: BUDGET_COPY_PREVIEW_ROW_META_MARGIN_TOP,
  },
});
