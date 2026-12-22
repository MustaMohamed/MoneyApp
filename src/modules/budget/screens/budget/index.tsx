import { useFocusEffect } from 'expo-router';
import { Separator, Surface, Typography } from 'heroui-native';
import React, { useCallback } from 'react';
import { RefreshControl, View } from 'react-native';

import { ChipRow } from '@/components/ui/chip_row';
import { CHIP_ROW_ROOM_BELOW } from '@/components/ui/chip_row.geometry';
import { EmptyState } from '@/components/ui/empty_state';
import { ErrorState } from '@/components/ui/error_state';
import { HeaderIconAction } from '@/components/ui/header_icon_action';
import { ListCard } from '@/components/ui/list_card';
import { ListRail } from '@/components/ui/list_rail';
import { LoadErrorAlert } from '@/components/ui/load_error_alert';
import { TAB_FLOATING_ALERT_PROPS } from '@/components/ui/load_error_alert.geometry';
import { Screen, ScreenScroll } from '@/components/ui/screen';
import { SearchFilterRow } from '@/components/ui/search_filter_row';
import { SectionHeader } from '@/components/ui/section_header';
import type { SegmentFilterOption } from '@/components/ui/segment_filter';
import { closeAllRows } from '@/components/ui/swipeable_row';
import { Strings } from '@/constants/strings';
import { Colors, Size } from '@/constants/theme';
import { CoreTokens } from '@/constants/theme_tokens';
import { useBudget } from '@/modules/budget/screens/budget/budget.hook';
import { BudgetCopySheet } from '@/modules/budget/screens/budget/components/budget_copy_sheet';
import { BudgetHero } from '@/modules/budget/screens/budget/components/budget_hero';
import {
  BudgetScreenSkeleton,
  CategoryRowsSkeleton,
} from '@/modules/budget/screens/budget/components/budget_screen_skeleton';
import { CategoryBudgetRow } from '@/modules/budget/screens/budget/components/category_budget_row';
import { EmptyMonthPreview } from '@/modules/budget/screens/budget/components/empty_month_preview';
import { FiftyThirtyTwentyLens } from '@/modules/budget/screens/budget/components/fifty_thirty_twenty';
import { IncomeSheet } from '@/modules/budget/screens/budget/components/income_sheet';
import { SetBudgetSheet } from '@/modules/budget/screens/budget/components/set_budget_sheet';
import { SpendingPlanDeleteConfirmSheet } from '@/modules/budget/screens/budget/components/spending_plan_delete_confirm_sheet';
import { SpendingPlansLens } from '@/modules/budget/screens/budget/components/spending_plans_lens';
import { BudgetFilterSheet } from '@/modules/budget/screens/budget/filter';
import { SpendingPlanSheet } from '@/modules/budget/screens/budget/spending_plan_sheet';
import type { LensTab } from '@/modules/budget/store/budget.state';
import { BUDGET_TAB_SHEET_OWNER } from '@/modules/budget/store/set_budget_sheet.state';
import { useConfirmAction } from '@/utils/use_confirm_action.hook';

const BUDGET_LENS_FILTERS: ReadonlyArray<SegmentFilterOption<LensTab>> = [
  {
    value: 'categories',
    label: Strings.budgetLensBudgets,
    icon: { name: 'chart-pie', color: Colors.dark.text2 },
  },
  {
    value: 'plans',
    label: Strings.budgetPlansTab,
    icon: { name: 'calendar-blank-outline', color: Colors.dark.text2 },
  },
  {
    value: 'fiftythirty',
    label: Strings.budget5030TabLens,
    icon: { name: 'shape-outline', color: Colors.dark.text2 },
  },
];

export default function BudgetScreen() {
  const {
    state,
    openAdd,
    openAddPlan,
    setLensTab,
    setSelectedMonth,
    openCopy,
    closeCopy,
    resetCopy,
    toggleCopyBudgetId,
    selectAllCopyBudgets,
    clearCopySelection,
    setCopySourceMonth,
    retryCopyPreview,
    copySelectedBudgets,
    copyPreviewBudgets,
    startEmpty,
    removeSpendingPlanForMonth,
    openPlanDetails,
    openIncomeSheet,
    setExpandedBudgetGroup,
    manageRuleGroup,
    refresh,
    goToCategory,
    pressCategoryRow,
    toggleStateChip,
    setSearchQuery,
    resetFilters,
    openFilter,
  } = useBudget();

  const isColdLoading = state.presentation === 'coldLoading';
  const searchRow = (
    <SearchFilterRow
      value={state.searchQuery}
      placeholder={Strings.budgetSearchPlaceholder}
      onChangeText={setSearchQuery}
      onOpenFilter={openFilter}
      activeFilterCount={state.activeFilterCount}
      filterBadgeTestID="budget-filter-badge"
      topRoom={CHIP_ROW_ROOM_BELOW}
    />
  );

  const refreshControl = (
    <RefreshControl
      refreshing={state.refreshing}
      onRefresh={() => {
        void refresh();
      }}
      tintColor={Colors.dark.gold}
      colors={[Colors.dark.gold]}
      progressBackgroundColor={Colors.dark.surface}
    />
  );

  const {
    pendingPayload: pendingPlanDelete,
    busy: planDeleteBusy,
    error: planDeleteError,
    request: requestPlanDelete,
    confirm: confirmPlanDelete,
    cancel: cancelPlanDelete,
  } = useConfirmAction<{ id: string; name: string }>(removeSpendingPlanForMonth);

  useFocusEffect(
    useCallback(() => {
      return () => closeAllRows();
    }, []),
  );

  return (
    <Screen>
      <Surface variant="transparent" className="rounded-none px-4 py-0 shadow-none">
        <View
          className="flex-row items-center justify-between gap-2"
          style={{ minHeight: Size.headerHeight }}
        >
          <Typography.Heading
            type="h3"
            weight="bold"
            truncate
            className="font-sora"
            style={{ flexShrink: 1 }}
          >
            {Strings.budgetTitle}
          </Typography.Heading>
          {state.presentation === 'coldError' ? null : (
            <HeaderIconAction
              icon="content-copy"
              iconSize={Size.headerActionIcon}
              iconColor={CoreTokens.text1}
              accessibilityLabel={Strings.budgetCopyBudgetsA11y}
              onPress={openCopy}
            />
          )}
        </View>
      </Surface>
      <Separator />

      {state.presentation === 'coldError' ? (
        <ListRail
          testID="budget-month-rail"
          selectedMonth={state.month}
          onSelectedMonthChange={setSelectedMonth}
        />
      ) : (
        <ListRail
          testID="budget-rail"
          selectedMonth={state.month}
          onSelectedMonthChange={setSelectedMonth}
          selectedFilter={state.lensTab}
          onSelectedFilterChange={setLensTab}
          filters={BUDGET_LENS_FILTERS}
          accessibilityLabel={Strings.budgetLensAccessibility}
          fill
        />
      )}

      {state.presentation === 'contentWithError' ? (
        <LoadErrorAlert
          {...TAB_FLOATING_ALERT_PROPS}
          title={Strings.budgetRefreshError}
          retryLabel={Strings.budgetLoadRetry}
          onRetry={() => void refresh()}
          testID="budget-load-error"
        />
      ) : null}

      {state.presentation === 'coldError' ? (
        <ErrorState
          edges={[]}
          flat
          clearsFab
          iconName="alert-circle-outline"
          title={Strings.budgetLoadError}
          description={Strings.budgetLoadErrorDescription}
          actionLabel={Strings.budgetLoadRetry}
          actionAccessibilityLabel={Strings.budgetLoadRetry}
          onAction={() => void refresh()}
          testID="budget-load-error"
        />
      ) : isColdLoading && state.lensTab !== 'categories' ? (
        <ScreenScroll
          contentContainerStyle={{ paddingBottom: Size.tabScreenBottomClearance }}
          refreshControl={refreshControl}
        >
          <BudgetScreenSkeleton
            variant={state.lensTab}
            preserveLayout={false}
            planRowCount={state.spendingPlanRows.length}
            ruleLens={state.ruleLens}
            expandedBudgetGroup={state.expandedBudgetGroup}
          />
        </ScreenScroll>
      ) : state.lensTab === 'categories' ? (
        <ScreenScroll
          contentContainerStyle={{ paddingBottom: Size.tabScreenBottomClearance }}
          refreshControl={refreshControl}
        >
          {/* The search row keeps its slot from skeleton to content, so a focused field survives the load. */}
          {isColdLoading ? (
            <BudgetScreenSkeleton
              variant="categories"
              preserveLayout={false}
              chipCount={state.stateChips.length}
            />
          ) : state.categoriesSummary.hero !== undefined ? (
            <BudgetHero hero={state.categoriesSummary.hero} onSetIncome={openIncomeSheet} />
          ) : null}
          {!isColdLoading && state.hasBudgets ? (
            <ChipRow
              chips={state.stateChips}
              onToggle={toggleStateChip}
              testID="budget-state-chips"
            />
          ) : null}
          {isColdLoading || state.hasBudgets ? searchRow : null}
          {isColdLoading ? (
            <CategoryRowsSkeleton />
          ) : state.hasBudgets ? (
            state.shownRows.length > 0 ? (
              <>
                <SectionHeader title={state.sectionHeader.title} meta={state.sectionHeader.meta} />
                <ListCard className="mx-4">
                  {state.shownRows.map((row, index) => (
                    <View
                      key={row.categoryId}
                      className={index > 0 ? 'border-separator border-t' : undefined}
                    >
                      <CategoryBudgetRow
                        row={row}
                        isOpen={state.expandedCategoryId === row.categoryId}
                        onPress={pressCategoryRow}
                        onViewDetails={goToCategory}
                      />
                    </View>
                  ))}
                </ListCard>
              </>
            ) : (
              <EmptyState variant="filtered" placement="inline" onAction={resetFilters} />
            )
          ) : state.emptyMonthPreview !== undefined ? (
            <EmptyMonthPreview
              preview={state.emptyMonthPreview}
              copyBusy={state.previewCopyBusy}
              copyFailed={state.previewCopyFailed}
              onUseThese={() => {
                void copyPreviewBudgets();
              }}
              onStartEmpty={startEmpty}
            />
          ) : (
            <View className="min-h-80">
              <EmptyState variant="budget" onAction={openAdd} />
            </View>
          )}
        </ScreenScroll>
      ) : state.lensTab === 'plans' ? (
        <ScreenScroll
          contentContainerStyle={{ paddingBottom: Size.tabScreenBottomClearance }}
          refreshControl={refreshControl}
        >
          <SpendingPlansLens
            rows={state.spendingPlanRows}
            summary={state.spendingPlansSummary}
            onCreate={openAddPlan}
            onOpenDetails={openPlanDetails}
            onDelete={requestPlanDelete}
          />
        </ScreenScroll>
      ) : (
        <ScreenScroll
          contentContainerStyle={{ paddingBottom: Size.tabScreenBottomClearance }}
          refreshControl={refreshControl}
        >
          <FiftyThirtyTwentyLens
            vm={state.ruleLens}
            selectedMonth={state.month}
            expandedGroup={state.expandedBudgetGroup}
            onExpandedGroupChange={setExpandedBudgetGroup}
            onEditIncome={openIncomeSheet}
            onManageGroup={manageRuleGroup}
          />
        </ScreenScroll>
      )}

      <BudgetCopySheet
        isOpen={state.copySheetVisible}
        sourceMonth={state.copySourceMonth}
        targetMonth={state.month}
        rows={state.copyRows}
        selectedBudgetIds={state.copySelectedBudgetIds}
        previewLoading={state.copyPreviewLoading}
        previewError={state.copyPreviewError}
        copyBusy={state.copyBusy}
        copyError={state.copyError}
        onSourceMonthChange={setCopySourceMonth}
        onOpenChange={(open) => {
          if (!open && !state.copyBusy) closeCopy();
        }}
        onCloseComplete={resetCopy}
        onToggleBudget={toggleCopyBudgetId}
        onSelectAll={selectAllCopyBudgets}
        onClearSelection={clearCopySelection}
        onRetryPreview={retryCopyPreview}
        onApply={() => {
          void copySelectedBudgets();
        }}
      />

      <SetBudgetSheet
        owner={BUDGET_TAB_SHEET_OWNER}
        budgetableCategories={state.budgetableCategories}
        editingRow={state.editingRow}
        shownGroupByCategoryId={state.budgetSheetGroupByCategoryId}
      />
      <SpendingPlanSheet
        budgetableCategories={state.budgetableCategories}
        editingPlan={state.editingPlan}
        owner="budget"
      />
      <SpendingPlanDeleteConfirmSheet
        isOpen={pendingPlanDelete !== null}
        planName={pendingPlanDelete?.name ?? ''}
        busy={planDeleteBusy}
        errorMessage={planDeleteError ? Strings.budgetPlanDeleteError : undefined}
        onCancel={cancelPlanDelete}
        onConfirm={() => {
          void confirmPlanDelete();
        }}
      />
      <IncomeSheet />
      <BudgetFilterSheet rows={state.rows} />
    </Screen>
  );
}
