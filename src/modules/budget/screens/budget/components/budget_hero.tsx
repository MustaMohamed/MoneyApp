import React from 'react';

import {
  ListHero,
  ListHeroCaptionFitLine,
  ListHeroCaptionFixedLine,
} from '@/components/ui/list_hero';
import type { BudgetTabHeroVM } from '@/modules/budget/screens/budget/budget_categories.types';
import { buildBudgetHeroListModel } from '@/modules/budget/screens/budget/budget_categories_summary.helpers';

export function BudgetHero({
  hero,
  onSetIncome,
}: {
  hero: BudgetTabHeroVM;
  onSetIncome: () => void;
}): React.ReactElement {
  return (
    <ListHero
      model={buildBudgetHeroListModel(hero, onSetIncome)}
      testID="budget-hero"
      renderCaption={(geometry) => (
        <>
          <ListHeroCaptionFitLine geometry={geometry}>{hero.captionStart}</ListHeroCaptionFitLine>
          <ListHeroCaptionFixedLine geometry={geometry}>{hero.captionEnd}</ListHeroCaptionFixedLine>
        </>
      )}
    />
  );
}
