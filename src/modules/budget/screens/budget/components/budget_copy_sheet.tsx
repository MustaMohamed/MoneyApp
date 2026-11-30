import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { Checkbox, PressableFeedback, SkeletonGroup } from 'heroui-native';
import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { Button } from '@/components/ui/button';
import { FORM_SHEET_STATUS_GAP } from '@/components/ui/form_sheet.geometry';
import { ListCard } from '@/components/ui/list_card';
import { LoadErrorAlert } from '@/components/ui/load_error_alert';
import { MonthFilter } from '@/components/ui/month_filter';
import { Sheet } from '@/components/ui/sheet';
import { SHEET_FOOTER_CLEARANCE } from '@/components/ui/sheet.helpers';
import { StatusBadge } from '@/components/ui/status_badge';
import { StatusTrack } from '@/components/ui/status_track';
import { Text } from '@/components/ui/text';
import {
  resolveLoneWordLines,
  resolveRowStacking,
  resolveUncappedLinesAboveOne,
} from '@/components/ui/text_scale.geometry';
import { Strings } from '@/constants/strings';
import {
  Colors,
  FontFamily,
  HIT_SLOP_UNCLIPPED_STYLE,
  Radius,
  Size,
  Spacing,
  Type,
  lineHeightFor,
} from '@/constants/theme';
import type { BudgetCopyRowVM } from '@/modules/budget/screens/budget/budget.helpers';
import { formatAmount } from '@/utils/format_amount';
import { formatShortMonthYear } from '@/utils/format_date';
import { ms } from '@/utils/responsive';
import { fullMonthName } from '@/utils/year_month';

import {
  BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE,
  BUDGET_COPY_PREVIEW_ROW_META_MARGIN_TOP,
  BUDGET_COPY_PREVIEW_ROW_PADDING_Y,
  BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE,
  BUDGET_COPY_ROW_PADDING_X,
  BUDGET_COPY_ROW_SEPARATOR_WIDTH,
  BUDGET_COPY_ROW_STACKED_TAG_GAP,
  BUDGET_COPY_SELECTION_CARD_GAP,
  BUDGET_COPY_SELECTION_HIT_SLOP,
  BUDGET_COPY_SELECTION_LINK_FONT_SIZE,
  BUDGET_COPY_SELECTION_LINK_PADDING_Y,
  BUDGET_COPY_SOURCE_HIT_SLOP,
  BUDGET_COPY_SOURCE_LABEL_GAP,
  BUDGET_COPY_SOURCE_SELECTION_GAP,
  resolveBudgetCopyPreviewRowGeometry,
  resolveBudgetCopyRowPresentation,
} from './budget_copy_sheet.helpers';

interface BudgetCopySheetProps {
  isOpen: boolean;
  sourceMonth: string;
  targetMonth: string;
  rows: BudgetCopyRowVM[];
  selectedBudgetIds: string[];
  previewLoading: boolean;
  previewError: boolean;
  copyBusy: boolean;
  copyError: boolean;
  onSourceMonthChange: (month: string) => void;
  onOpenChange: (open: boolean) => void;
  onCloseComplete: () => void;
  onToggleBudget: (budgetId: string) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onRetryPreview: () => void;
  onApply: () => void;
}

const SKELETON_ROWS = [0, 1, 2];

export function BudgetCopySheet({
  isOpen,
  sourceMonth,
  targetMonth,
  rows,
  selectedBudgetIds,
  previewLoading,
  previewError,
  copyBusy,
  copyError,
  onSourceMonthChange,
  onOpenChange,
  onCloseComplete,
  onToggleBudget,
  onSelectAll,
  onClearSelection,
  onRetryPreview,
  onApply,
}: BudgetCopySheetProps) {
  const selectedCount = selectedBudgetIds.length;
  const canApply = rows.length > 0 && selectedCount > 0 && !previewLoading && !previewError;
  const { fontScale } = useWindowDimensions();
  const previewRow = resolveBudgetCopyPreviewRowGeometry(fontScale);
  const stacked = resolveRowStacking(fontScale) === 'stacked';
  const lines = resolveUncappedLinesAboveOne(1, fontScale);

  return (
    <Sheet
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!copyBusy || open) onOpenChange(open);
      }}
      onCloseComplete={onCloseComplete}
      title={Strings.budgetCopyTitle}
      size="md"
      scrollable
      isDismissable={!copyBusy}
      footer={
        <View>
          {copyError ? (
            <>
              <StatusTrack testID="budget-copy-status" message={Strings.budgetCopyError} />
              <View style={{ height: FORM_SHEET_STATUS_GAP }} />
            </>
          ) : null}
          <View style={styles.footer}>
            <Button
              variant="secondary"
              className="flex-1"
              label={Strings.budgetCopyCancel}
              accessibilityLabel={Strings.budgetCopyCancel}
              isDisabled={copyBusy}
              onPress={() => onOpenChange(false)}
            />
            <Button
              variant="primary"
              flat
              className="flex-1"
              label={Strings.budgetCopyApply}
              accessibilityLabel={Strings.budgetCopyApply}
              isLoading={copyBusy}
              isDisabled={!canApply || copyBusy}
              onPress={() => {
                if (canApply && !copyBusy) onApply();
              }}
            />
          </View>
        </View>
      }
    >
      <BottomSheetScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.bodyContent}
      >
        <View
          style={[styles.sourceBlock, copyBusy && styles.disabledControl]}
          pointerEvents={copyBusy ? 'none' : 'auto'}
          accessibilityState={{ disabled: copyBusy }}
        >
          <Text style={styles.sourceLabel}>{Strings.budgetCopySourceLabel}</Text>
          <MonthFilter
            selectedMonth={sourceMonth}
            onSelectedMonthChange={(month) => {
              if (!copyBusy) onSourceMonthChange(month);
            }}
            showStepButtons={false}
            labelFormat="short"
            rowHitSlop={BUDGET_COPY_SOURCE_HIT_SLOP}
          />
        </View>

        {previewError ? (
          <View style={styles.statusTrack}>
            <LoadErrorAlert
              mode="bare"
              title={Strings.budgetCopyPreviewError}
              retryLabel={Strings.budgetCopyRetry}
              retryDisabled={copyBusy}
              onRetry={onRetryPreview}
            />
          </View>
        ) : null}

        {previewLoading ? (
          <SkeletonGroup isLoading isSkeletonOnly>
            <ListCard>
              {SKELETON_ROWS.map((row) => (
                <SkeletonGroup.Item
                  key={row}
                  style={[previewRow, row > 0 && styles.rowSeparator]}
                />
              ))}
            </ListCard>
          </SkeletonGroup>
        ) : rows.length > 0 && !previewError ? (
          <>
            <View style={[styles.selectionRow, { flexWrap: stacked ? 'wrap' : 'nowrap' }]}>
              <Text style={styles.selectionText} numberOfLines={lines}>
                {Strings.budgetCopySelection(
                  selectedCount,
                  rows.length,
                  formatShortMonthYear(sourceMonth),
                  formatShortMonthYear(targetMonth),
                )}
              </Text>
              <View style={styles.selectionActions}>
                <PressableFeedback
                  accessibilityRole="button"
                  accessibilityLabel={Strings.budgetCopySelectAll}
                  isDisabled={copyBusy}
                  onPress={onSelectAll}
                  hitSlop={BUDGET_COPY_SELECTION_HIT_SLOP}
                  style={[styles.selectionLink, HIT_SLOP_UNCLIPPED_STYLE]}
                >
                  <Text style={styles.selectionLinkLabel}>{Strings.budgetCopySelectAll}</Text>
                </PressableFeedback>
                <Text style={styles.selectionSeparator}>{Strings.budgetCopyActionSeparator}</Text>
                <PressableFeedback
                  accessibilityRole="button"
                  accessibilityLabel={Strings.budgetCopyClear}
                  isDisabled={copyBusy}
                  onPress={onClearSelection}
                  hitSlop={BUDGET_COPY_SELECTION_HIT_SLOP}
                  style={[styles.selectionLink, HIT_SLOP_UNCLIPPED_STYLE]}
                >
                  <Text style={styles.selectionLinkLabel}>{Strings.budgetCopyClear}</Text>
                </PressableFeedback>
              </View>
            </View>

            <ListCard>
              {rows.map((row, index) => {
                const selected = selectedBudgetIds.includes(row.id);
                const presentation = resolveBudgetCopyRowPresentation(row);
                return (
                  <PressableFeedback
                    key={row.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected, disabled: copyBusy }}
                    accessibilityLabel={Strings.budgetCopyToggleA11y(row.name)}
                    isDisabled={copyBusy}
                    onPress={() => onToggleBudget(row.id)}
                    style={[styles.row, previewRow, index > 0 && styles.rowSeparator]}
                  >
                    <View pointerEvents="none">
                      <Checkbox
                        isSelected={selected}
                        isDisabled={copyBusy}
                        className="border-accent/70 bg-surface size-5 border"
                      />
                    </View>
                    <View style={[styles.tile, { backgroundColor: presentation.tileFill }]}>
                      <MaterialCommunityIcons
                        accessible={false}
                        name={presentation.glyphName}
                        size={Size.iconXs}
                        color={presentation.glyphColor}
                      />
                    </View>
                    <View style={styles.rowCenter}>
                      <View
                        style={
                          stacked ? styles.nameLineStacked : [styles.nameLine, styles.nameLineRow]
                        }
                      >
                        <Text
                          style={styles.rowTitle}
                          numberOfLines={resolveLoneWordLines(row.name, lines, fontScale)}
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
                      <Text style={styles.rowMeta} numberOfLines={lines}>
                        {presentation.caption}
                      </Text>
                    </View>
                    <View style={styles.amount}>
                      <Text style={styles.rowAmount}>{formatAmount(row.amount)}</Text>
                      <Text style={styles.rowAmountCode}>{presentation.amountCode}</Text>
                    </View>
                  </PressableFeedback>
                );
              })}
            </ListCard>
          </>
        ) : !previewError ? (
          <View style={styles.empty}>
            <MaterialCommunityIcons name="content-copy" size={ms(32)} color={Colors.dark.text3} />
            <Text style={styles.emptyTitle}>{Strings.budgetCopyEmptyTitle}</Text>
            <Text style={styles.emptyBody}>
              {Strings.budgetCopyEmptyBody(fullMonthName(sourceMonth))}
            </Text>
          </View>
        ) : null}
      </BottomSheetScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  bodyContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: SHEET_FOOTER_CLEARANCE,
  },
  sourceBlock: {
    marginBottom: BUDGET_COPY_SOURCE_SELECTION_GAP,
  },
  sourceLabel: {
    fontFamily: FontFamily.interSemi,
    fontSize: Type.micro,
    lineHeight: lineHeightFor(Type.micro),
    color: Colors.dark.text2,
    marginBottom: BUDGET_COPY_SOURCE_LABEL_GAP,
  },
  statusTrack: {
    minHeight: Size.statusRailMinHeight,
    justifyContent: 'center',
  },
  selectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: Spacing.sm,
    marginBottom: BUDGET_COPY_SELECTION_CARD_GAP,
  },
  selectionText: {
    flexShrink: 1,
    fontFamily: FontFamily.interSemi,
    fontSize: Type.micro,
    lineHeight: lineHeightFor(Type.micro),
    color: Colors.dark.text2,
  },
  selectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 'auto',
  },
  selectionLink: {
    paddingVertical: BUDGET_COPY_SELECTION_LINK_PADDING_Y,
  },
  selectionLinkLabel: {
    fontFamily: FontFamily.interSemi,
    fontSize: BUDGET_COPY_SELECTION_LINK_FONT_SIZE,
    lineHeight: lineHeightFor(BUDGET_COPY_SELECTION_LINK_FONT_SIZE),
    color: Colors.dark.gold,
  },
  selectionSeparator: {
    fontFamily: FontFamily.interSemi,
    fontSize: BUDGET_COPY_SELECTION_LINK_FONT_SIZE,
    lineHeight: lineHeightFor(BUDGET_COPY_SELECTION_LINK_FONT_SIZE),
    color: Colors.dark.text2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: BUDGET_COPY_ROW_PADDING_X,
    paddingVertical: BUDGET_COPY_PREVIEW_ROW_PADDING_Y,
  },
  rowSeparator: {
    borderTopWidth: BUDGET_COPY_ROW_SEPARATOR_WIDTH,
    borderTopColor: Colors.dark.border,
  },
  tile: {
    width: Size.spendingPlanLimitTile,
    height: Size.spendingPlanLimitTile,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowCenter: {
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
  rowTitle: {
    flexShrink: 1,
    fontFamily: FontFamily.interMedium,
    fontSize: BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE,
    lineHeight: lineHeightFor(BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE),
    color: Colors.dark.text1,
  },
  rowMeta: {
    fontFamily: FontFamily.interRegular,
    fontSize: BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE,
    lineHeight: lineHeightFor(BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE),
    color: Colors.dark.text2,
    marginTop: BUDGET_COPY_PREVIEW_ROW_META_MARGIN_TOP,
  },
  amount: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.xxs,
  },
  rowAmount: {
    fontFamily: FontFamily.soraRegular,
    fontSize: BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE,
    lineHeight: lineHeightFor(BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE),
    color: Colors.dark.text1,
  },
  rowAmountCode: {
    fontFamily: FontFamily.interRegular,
    fontSize: BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE,
    lineHeight: lineHeightFor(BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE),
    color: Colors.dark.text2,
  },
  empty: {
    minHeight: ms(180),
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  emptyTitle: {
    fontFamily: FontFamily.soraBold,
    fontSize: Type.subhead,
    lineHeight: lineHeightFor(Type.subhead),
    color: Colors.dark.text1,
  },
  emptyBody: {
    fontFamily: FontFamily.interRegular,
    fontSize: Type.micro,
    lineHeight: lineHeightFor(Type.micro),
    color: Colors.dark.text2,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  disabledControl: {
    opacity: 0.45,
  },
});
