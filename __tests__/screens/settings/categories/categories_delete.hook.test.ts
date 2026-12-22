import { act, renderHook } from '@testing-library/react-native';
import Database from 'better-sqlite3';

import { Strings } from '@/constants/strings';
import { MIGRATIONS } from '@/database/migrations';
import { useCategories } from '@/modules/categories/screens/settings/categories/categories.hook';
import { useCategoriesScreenState } from '@/modules/categories/screens/settings/categories/categories.state';
import { useCategoriesScreenStore } from '@/modules/categories/screens/settings/categories/categories.store';
import { useCategoryStore } from '@/modules/categories/store/category.store';
import { bridgeBetterSQLite, getExpoSQLiteTestDatabase } from '@/test_helpers/sqlite';

jest.mock('@/components/ui/toast', () => ({ useToast: () => ({ toast: { show: jest.fn() } }) }));
jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));

const NOW = '2026-05-01T12:00:00.000Z';
const SOURCE = 'cat_custom';
const TARGET = 'cat_food';

const sqlite = getExpoSQLiteTestDatabase();
let realDb: ReturnType<typeof Database>;

beforeAll(() => {
  realDb = new Database(':memory:');
  realDb.exec(MIGRATIONS.map((m) => m.up).join('\n'));
  realDb
    .prepare(
      `INSERT INTO accounts
         (id, name, type, currency, opening_balance, current_balance, interest_tracking,
          is_archived, sort_order, created_at, updated_at)
       VALUES ('acc_test', 'Test Bank', 'bank', 'EGP', 0, 0, 0, 0, 0, ?, ?)`,
    )
    .run(NOW, NOW);
});

beforeEach(async () => {
  bridgeBetterSQLite(sqlite, realDb);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  realDb.exec(`
    DELETE FROM transactions;
    DELETE FROM commitments;
    DELETE FROM budgets;
    DELETE FROM spending_plans;
    DELETE FROM categories WHERE is_default = 0;
  `);
  realDb
    .prepare(
      `INSERT INTO categories
         (id, name, type, icon, color, is_default, sort_order, created_at, updated_at)
       VALUES (?, 'Travel', 'expense', 'airplane', '#185FA5', 0, 99, ?, ?)`,
    )
    .run(SOURCE, NOW, NOW);
  useCategoryStore.getState().reset();
  useCategoriesScreenState.getState().reset();
  useCategoriesScreenStore.getState().reset();
  await useCategoryStore.getState().loadCategories();
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(() => {
  realDb.close();
  sqlite.reset();
});

function insertBudget(id: string, categoryId: string, name: string, month = '2026-05'): void {
  realDb
    .prepare(
      `INSERT INTO budgets
         (id, category_id, name, limit_amount, effective_from, created_at, updated_at)
       VALUES (?, ?, ?, 500, ?, ?, ?)`,
    )
    .run(id, categoryId, name, month, NOW, NOW);
}

function insertCommitment(): void {
  realDb
    .prepare(
      `INSERT INTO commitments
         (id, name, amount_type, amount, currency, category_id, recurrence_every,
          recurrence_period, start_date, account_id, duration_type, is_active,
          created_at, updated_at)
       VALUES ('com-1', 'Gym', 'fixed', 50, 'EGP', ?, 1, 'months', '2026-01-01',
               'acc_test', 'forever', 1, ?, ?)`,
    )
    .run(SOURCE, NOW, NOW);
}

function insertTransaction(): void {
  realDb
    .prepare(
      `INSERT INTO transactions
         (id, type, amount, currency, egp_amount, account_id, category_id,
          transaction_date, transaction_time, created_at, updated_at)
       VALUES ('tx-1', 'expense', 100, 'EGP', 100, 'acc_test', ?,
               '2026-05-01', '10:00:00', ?, ?)`,
    )
    .run(SOURCE, NOW, NOW);
}

function insertPlan(): void {
  realDb.exec(`
    INSERT INTO spending_plans
      (id, name, start_date, end_date, total_amount, created_at, updated_at)
    VALUES ('plan-1', 'Trip', '2026-05-01', '2026-05-03', 900, '${NOW}', '${NOW}');
    INSERT INTO spending_plan_categories (plan_id, category_id, allocated_amount)
    VALUES ('plan-1', '${SOURCE}', 900);
  `);
}

function categoryExists(id: string): boolean {
  return realDb.prepare('SELECT 1 FROM categories WHERE id = ?').get(id) !== undefined;
}

function budgetCategory(id: string): unknown {
  return realDb.prepare('SELECT category_id FROM budgets WHERE id = ?').pluck().get(id);
}

function failCategoryReload(): void {
  sqlite.getAllAsync.mockImplementation(async () => {
    throw new Error('disk I/O error');
  });
}

async function renderAndPressDelete() {
  const category = useCategoryStore.getState().categories.find((row) => row.id === SOURCE);
  if (!category) throw new Error('the custom category did not load');
  const view = await renderHook(() => useCategories());
  await act(async () => {
    await view.result.current.handleDeletePress(category);
  });
  return view.result;
}

describe('useCategories delete press picks its path from every referencing table', () => {
  it.each([
    ['a budget', () => insertBudget('bud-1', SOURCE, 'Trip')],
    ['a commitment', insertCommitment],
    ['a transaction', insertTransaction],
  ])('opens the reassign sheet for a category with only %s', async (_label, seed) => {
    seed();

    const result = await renderAndPressDelete();

    expect(result.current.state.showReassignSheet).toBe(true);
    expect(result.current.state.showDeleteConfirm).toBe(false);
  });

  it.each([
    ['nothing', () => undefined],
    ['a spending plan', insertPlan],
  ])('opens the delete dialog for a category with only %s', async (_label, seed) => {
    seed();

    const result = await renderAndPressDelete();

    expect(result.current.state.showDeleteConfirm).toBe(true);
    expect(result.current.state.showReassignSheet).toBe(false);
  });
});

describe('useCategories delete confirm', () => {
  it('shows an error on a failed delete, keeps the dialog open and lets a retry through', async () => {
    const result = await renderAndPressDelete();
    insertBudget('bud-late', SOURCE, 'Trip');

    await act(async () => {
      await result.current.handleDeleteConfirm();
    });

    expect(result.current.state).toMatchObject({
      deleteError: Strings.categoriesDeleteError,
      showDeleteConfirm: true,
      isDeleting: false,
    });
    expect(categoryExists(SOURCE)).toBe(true);

    realDb.exec('DELETE FROM budgets');
    await act(async () => {
      await result.current.handleDeleteConfirm();
    });

    expect(result.current.state.showDeleteConfirm).toBe(false);
    expect(result.current.state.deleteError).toBeUndefined();
    expect(categoryExists(SOURCE)).toBe(false);
  });

  it('drops the error when the dialog closes', async () => {
    const result = await renderAndPressDelete();
    insertBudget('bud-late', SOURCE, 'Trip');
    await act(async () => {
      await result.current.handleDeleteConfirm();
    });

    await act(async () => result.current.closeDeleteFlow());

    expect(result.current.state.deleteError).toBeUndefined();
  });

  it('closes without an error when the delete committed and only the reload failed', async () => {
    const result = await renderAndPressDelete();
    failCategoryReload();

    await act(async () => {
      await result.current.handleDeleteConfirm();
    });

    expect(categoryExists(SOURCE)).toBe(false);
    expect(result.current.state).toMatchObject({ showDeleteConfirm: false, loadError: true });
    expect(result.current.state.deleteError).toBeUndefined();
  });
});

describe('useCategories reassign confirm', () => {
  it('moves the budgets, deletes the category and closes the sheet', async () => {
    insertBudget('bud-1', SOURCE, 'Trip');
    const result = await renderAndPressDelete();

    await act(async () => {
      await result.current.handleReassignConfirm(TARGET);
    });

    expect(budgetCategory('bud-1')).toBe(TARGET);
    expect(categoryExists(SOURCE)).toBe(false);
    expect(result.current.state.showReassignSheet).toBe(false);
  });

  it('rejects a refused move and leaves the sheet open for another target', async () => {
    insertBudget('bud-1', SOURCE, 'Trip');
    insertBudget('bud-held', TARGET, 'TRIP');
    const result = await renderAndPressDelete();

    await act(async () => {
      await expect(result.current.handleReassignConfirm(TARGET)).rejects.toMatchObject({
        name: 'CategoryBudgetTakenError',
      });
    });
    expect(result.current.state.showReassignSheet).toBe(true);

    await act(async () => {
      await result.current.handleReassignConfirm('cat_groceries');
    });
    expect(budgetCategory('bud-1')).toBe('cat_groceries');
    expect(result.current.state.showReassignSheet).toBe(false);
  });

  it('closes when the move committed and only the reload failed', async () => {
    insertTransaction();
    const result = await renderAndPressDelete();
    const { getAllAsync } = sqlite;
    const bridged = getAllAsync.getMockImplementation();
    getAllAsync.mockImplementation(async (sql, ...rest) => {
      if (!categoryExists(SOURCE)) throw new Error('disk I/O error');
      return bridged?.(sql, ...rest) ?? [];
    });

    await act(async () => {
      await result.current.handleReassignConfirm(TARGET);
    });

    expect(categoryExists(SOURCE)).toBe(false);
    expect(result.current.state).toMatchObject({ showReassignSheet: false, loadError: true });
  });
});
