import React from 'react';
import { useWindowDimensions } from 'react-native';

import { DetailRowsCard } from '@/components/ui/detail_rows_card';
import { LoadErrorAlert } from '@/components/ui/load_error_alert';
import { SectionHeader } from '@/components/ui/section_header';
import { sectionHeaderGroupedLinkHitSlop } from '@/components/ui/section_header.geometry';
import { Text } from '@/components/ui/text';
import { Strings } from '@/constants/strings';
import { Type, lineHeightFor } from '@/constants/theme';
import {
  BUDGET_CATEGORY_DETAIL_SPENDING_CARD_TEST_ID,
  BUDGET_CATEGORY_DETAIL_SPENDING_ERROR_TEST_ID,
  type CategorySpendingCardVM,
} from '@/modules/budget/screens/budget/category_detail/category_detail.helpers';
import { TransactionRowBody } from '@/modules/transactions/components/transaction_row';
import { TransactionRowsSkeleton } from '@/modules/transactions/components/transaction_rows_skeleton';

import { CATEGORY_SPENDING_SKELETON_ROWS } from './category_spending_card.geometry';

interface Props {
  card: CategorySpendingCardVM;
  onRowPress: (id: string) => void;
  onSeeAll: () => void;
  onRetry: () => void;
}

const EMPTY_LINE_TEXT = { fontSize: Type.caption, lineHeight: lineHeightFor(Type.caption) };

export function CategorySpendingCard({
  card,
  onRowPress,
  onSeeAll,
  onRetry,
}: Props): React.ReactElement {
  const { fontScale } = useWindowDimensions();
  return (
    <>
      <SectionHeader
        title={card.title}
        meta={card.totalLabel}
        count={card.count}
        action={
          card.showSeeAll
            ? {
                label: Strings.budgetCategoryDetailSpendingSeeAll,
                onPress: onSeeAll,
                hitSlop: sectionHeaderGroupedLinkHitSlop(
                  fontScale,
                  card.body === 'error' ? 'error' : 'rows',
                ),
              }
            : undefined
        }
      />
      <DetailRowsCard testID={BUDGET_CATEGORY_DETAIL_SPENDING_CARD_TEST_ID}>
        {card.body === 'loading' ? (
          <TransactionRowsSkeleton rows={CATEGORY_SPENDING_SKELETON_ROWS} />
        ) : card.body === 'error' ? (
          <LoadErrorAlert
            mode="inline"
            flatRetry
            title={Strings.budgetCategoryDetailSpendingLoadError}
            retryLabel={Strings.budgetLoadRetry}
            onRetry={onRetry}
            testID={BUDGET_CATEGORY_DETAIL_SPENDING_ERROR_TEST_ID}
          />
        ) : card.body === 'empty' ? (
          <Text className="font-inter text-content-secondary px-4 py-3" style={EMPTY_LINE_TEXT}>
            {card.emptyLine}
          </Text>
        ) : (
          card.rows.map((row, index) => (
            <TransactionRowBody
              key={row.id}
              presentation={row.presentation}
              onPress={() => onRowPress(row.id)}
              showSeparator={index < card.rows.length - 1}
            />
          ))
        )}
      </DetailRowsCard>
    </>
  );
}
