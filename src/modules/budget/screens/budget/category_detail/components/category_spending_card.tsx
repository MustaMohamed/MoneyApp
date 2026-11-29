import React from 'react';

import { DetailRowsCard } from '@/components/ui/detail_rows_card';
import { SectionHeader } from '@/components/ui/section_header';
import { Text } from '@/components/ui/text';
import { Type, lineHeightFor } from '@/constants/theme';
import {
  BUDGET_CATEGORY_DETAIL_SPENDING_CARD_TEST_ID,
  type CategorySpendingCardVM,
} from '@/modules/budget/screens/budget/category_detail/category_detail.helpers';
import { TransactionRowBody } from '@/modules/transactions/components/transaction_row';

interface Props {
  card: CategorySpendingCardVM;
  onRowPress: (id: string) => void;
}

const EMPTY_LINE_TEXT = { fontSize: Type.caption, lineHeight: lineHeightFor(Type.caption) };

export function CategorySpendingCard({ card, onRowPress }: Props): React.ReactElement {
  const hasCard = card.rows.length > 0 || card.emptyLine !== undefined;
  return (
    <>
      <SectionHeader title={card.title} meta={card.totalLabel} />
      {hasCard ? (
        <DetailRowsCard testID={BUDGET_CATEGORY_DETAIL_SPENDING_CARD_TEST_ID}>
          {card.emptyLine === undefined ? (
            card.rows.map((row, index) => (
              <TransactionRowBody
                key={row.id}
                presentation={row.presentation}
                onPress={() => onRowPress(row.id)}
                showSeparator={index < card.rows.length - 1}
              />
            ))
          ) : (
            <Text className="font-inter text-content-secondary px-4 py-3" style={EMPTY_LINE_TEXT}>
              {card.emptyLine}
            </Text>
          )}
        </DetailRowsCard>
      ) : null}
    </>
  );
}
