import { Strings } from '@/constants/strings';
import {
  CategoryBudgetTakenError,
  CategoryPlanOverlapError,
} from '@/modules/categories/repositories/category.errors';
import {
  blocksDelete,
  resolveReassignErrorMessage,
} from '@/modules/categories/screens/settings/categories/categories.helpers';

const NONE = { transactions: 0, commitments: 0, budgets: 0, plans: 0 };

describe('blocksDelete', () => {
  it.each(['transactions', 'commitments', 'budgets'] as const)('is true for one of %s', (kind) => {
    expect(blocksDelete({ ...NONE, [kind]: 1 })).toBe(true);
  });

  it('is false for nothing and for a plan alone', () => {
    expect(blocksDelete(NONE)).toBe(false);
    expect(blocksDelete({ ...NONE, plans: 1 })).toBe(false);
  });
});

describe('resolveReassignErrorMessage', () => {
  it('names the target, the budget and its month on a budget collision', () => {
    const message = resolveReassignErrorMessage(
      new CategoryBudgetTakenError('Monthly Food', '2026-05'),
      'Groceries',
    );

    expect(message).toContain('Groceries');
    expect(message).toContain('Monthly Food');
    expect(message).toContain('May 2026');
  });

  it('names both plans on a plan overlap', () => {
    const message = resolveReassignErrorMessage(
      new CategoryPlanOverlapError('Ramadan', 'Sahel'),
      'Groceries',
    );

    expect(message).toContain('Ramadan');
    expect(message).toContain('Sahel');
  });

  it.each([new Error('FOREIGN KEY constraint failed'), 'not an error', undefined])(
    'shows the fallback for %s',
    (error) => {
      expect(resolveReassignErrorMessage(error, 'Groceries')).toBe(Strings.categoriesReassignError);
    },
  );
});

describe('categoriesReassignSubtitle', () => {
  it('counts only the kinds that are there, in one fixed order', () => {
    const numbers = (usage: typeof NONE) =>
      Strings.categoriesReassignSubtitle(usage).match(/\d+/g)?.map(Number);

    expect(numbers({ transactions: 3, commitments: 4, budgets: 5, plans: 6 })).toEqual([
      3, 4, 5, 6,
    ]);
    expect(numbers({ ...NONE, budgets: 5 })).toEqual([5]);
    expect(numbers({ ...NONE, transactions: 3, budgets: 5 })).toEqual([3, 5]);
  });

  it.each(['transactions', 'commitments', 'budgets', 'plans'] as const)(
    'reads one of %s in the singular',
    (kind) => {
      const one = Strings.categoriesReassignSubtitle({ ...NONE, [kind]: 1 });
      const two = Strings.categoriesReassignSubtitle({ ...NONE, [kind]: 2 });

      expect(two).not.toBe(one.replace('1', '2'));
    },
  );
});
