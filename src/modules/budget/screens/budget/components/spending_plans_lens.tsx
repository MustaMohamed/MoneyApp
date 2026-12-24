import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ListCard } from '@/components/ui/list_card';
import { Text } from '@/components/ui/text';
import { Strings } from '@/constants/strings';
import { Colors, Spacing } from '@/constants/theme';
import { SpendingPlanCard } from '@/modules/budget/screens/budget/components/spending_plan_card';
import { SpendingPlansSummary } from '@/modules/budget/screens/budget/components/spending_plans_summary';
import type {
  SpendingPlanRowVM,
  SpendingPlansSummaryVM,
} from '@/modules/budget/screens/budget/spending_plans.types';

interface SpendingPlansLensProps {
  rows: SpendingPlanRowVM[];
  summary: SpendingPlansSummaryVM;
  onCreate: () => void;
  onOpenDetails: (id: string) => void;
}

export function SpendingPlansLens({
  rows,
  summary,
  onCreate,
  onOpenDetails,
}: SpendingPlansLensProps) {
  return (
    <View>
      <View className="mt-3 px-4">
        <SpendingPlansSummary summary={summary} />
      </View>

      {rows.length > 0 ? (
        <ListCard className="mx-4 mt-3">
          {rows.map((row, index) => (
            <View key={row.id} className={index > 0 ? 'border-separator border-t' : undefined}>
              <SpendingPlanCard row={row} onOpenDetails={onOpenDetails} />
            </View>
          ))}
        </ListCard>
      ) : (
        <View className="min-h-[300px] items-center justify-center px-6">
          <View className="bg-surface h-[72px] w-[72px] items-center justify-center rounded-full">
            <MaterialCommunityIcons
              name="calendar-star"
              size={Spacing.xxl}
              color={Colors.dark.text2}
            />
          </View>
          <Text className="font-sora-semibold text-foreground mt-4 text-center text-[18px]">
            {Strings.budgetPlansEmptyTitle}
          </Text>
          <Text className="font-inter-medium text-muted mt-2 max-w-[280px] text-center text-[14px] leading-5">
            {Strings.budgetPlansEmptyBody}
          </Text>
          <Button
            variant="primary"
            size="sm"
            label={Strings.budgetPlansCreateAction}
            accessibilityLabel={Strings.budgetPlansCreateAction}
            onPress={onCreate}
            className="mt-4 self-center px-4"
          />
        </View>
      )}
    </View>
  );
}
