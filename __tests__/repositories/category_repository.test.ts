import Database from 'better-sqlite3';
import * as SQLite from 'expo-sqlite';

import { CategoryType } from '@/constants/enums';
import { MIGRATIONS } from '@/database/migrations';
import { CategoryPlanOverlapError } from '@/modules/categories/repositories/category.errors';
import {
  CategoryRepository,
  type NewCategoryInput,
} from '@/modules/categories/repositories/category.repository';
import { bridgeBetterSQLite, getExpoSQLiteTestDatabase } from '@/test_helpers/sqlite';

// The name must start with `mock` for jest to allow it inside the `jest.mock` factory.
let mockUuidCounter = 0;
jest.mock('react-native-uuid', () => ({
  __esModule: true,
  default: { v4: () => `cat-repo-test-${++mockUuidCounter}` },
}));

const sqlite = SQLite as unknown as { __reset: () => void };
let realDb: ReturnType<typeof Database>;
const NOW = '2026-01-01T00:00:00.000Z';

function seedAccount() {
  realDb
    .prepare(
      `INSERT OR IGNORE INTO accounts
       (id, name, type, currency, opening_balance, current_balance,
        revolving_balance, minimum_payment, interest_tracking,
        is_archived, sort_order, created_at, updated_at)
       VALUES ('acc_test', 'Test Bank', 'bank', 'EGP', 0, 0, NULL, NULL, 0, 0, 0, ?, ?)`,
    )
    .run(NOW, NOW);
}

// Custom (`is_default=0`) so deleting it never removes an FK target a later test still needs.
function insertFromCategory(id: string, type: 'expense' | 'income' = 'expense') {
  realDb
    .prepare(
      `INSERT OR IGNORE INTO categories (id, name, type, icon, color, is_default, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, 'tag', '#aaa', 0, 99, ?, ?)`,
    )
    .run(id, `Test Category ${id}`, type, NOW, NOW);
}

beforeAll(() => {
  realDb = new Database(':memory:');
  realDb.exec(MIGRATIONS.map((m) => m.up).join('\n'));
  seedAccount();

  const mocked = (
    SQLite as unknown as {
      __fakeDb: {
        runAsync: jest.Mock;
        getAllAsync: jest.Mock;
        getFirstAsync: jest.Mock;
        execAsync: jest.Mock;
      };
    }
  ).__fakeDb;

  bridgeBetterSQLite(getExpoSQLiteTestDatabase(), realDb);
  mocked.runAsync.mockImplementation(async (sql: string, ...rest: unknown[]) => {
    const params = (Array.isArray(rest[0]) ? rest[0] : rest) as unknown[];
    realDb.prepare(sql).run(...(params as never[]));
    return { changes: 1, lastInsertRowId: 1 };
  });

  mocked.getAllAsync.mockImplementation(async (sql: string, ...rest: unknown[]) => {
    const params = (Array.isArray(rest[0]) ? rest[0] : rest) as unknown[];
    return realDb.prepare(sql).all(...(params as never[]));
  });

  mocked.getFirstAsync.mockImplementation(async (sql: string, ...rest: unknown[]) => {
    const params = (Array.isArray(rest[0]) ? rest[0] : rest) as unknown[];
    return realDb.prepare(sql).get(...(params as never[])) ?? null;
  });
});

beforeEach(() => {
  mockUuidCounter = 0;
  // Seeded (`is_default = 1`) rows stay, so FK targets like `cat_food` remain valid.
  realDb.exec('DELETE FROM transactions');
  realDb.exec('DELETE FROM commitments');
  realDb.exec('DELETE FROM budgets');
  realDb.exec('DELETE FROM budget_month_category_groups');
  realDb.exec('DELETE FROM spending_plan_categories');
  realDb.exec('DELETE FROM spending_plans');
  realDb.exec('DELETE FROM categories WHERE is_default = 0');

  // Clears the call count, so `toHaveBeenCalledTimes` assertions stay per-test.
  const mocked = (SQLite as unknown as { __fakeDb: { execAsync: jest.Mock } }).__fakeDb;
  mocked.execAsync.mockClear();
});

afterAll(() => {
  realDb.close();
  sqlite.__reset();
});

const repo = new CategoryRepository();

function insertTransaction(categoryId: string, suffix: string) {
  realDb
    .prepare(
      `INSERT INTO transactions
       (id, type, amount, currency, egp_amount, exchange_rate,
        account_id, to_account_id, category_id, note,
        transaction_date, transaction_time, created_at, updated_at)
       VALUES (?, 'expense', 100, 'EGP', 100, NULL, 'acc_test', NULL, ?, NULL, '2026-01-01', '10:00:00', ?, ?)`,
    )
    .run(`tx-${suffix}`, categoryId, NOW, NOW);
}

function insertCommitment(id: string, categoryId: string) {
  realDb
    .prepare(
      `INSERT INTO commitments
       (id, name, amount_type, amount, currency, category_id,
        recurrence_every, recurrence_period, start_date, account_id,
        notes, duration_type, end_date, end_after_count, is_active,
        created_at, updated_at)
       VALUES (?, ?, 'fixed', 50, 'EGP', ?, 1, 'months', '2026-01-01',
               'acc_test', NULL, 'forever', NULL, NULL, 1, ?, ?)`,
    )
    .run(id, `Commitment ${id}`, categoryId, NOW, NOW);
}

function countTransactions(categoryId: string): number {
  return (
    realDb
      .prepare('SELECT COUNT(*) as n FROM transactions WHERE category_id = ?')
      .get(categoryId) as { n: number }
  ).n;
}

function countCommitments(categoryId: string): number {
  return (
    realDb
      .prepare('SELECT COUNT(*) as n FROM commitments WHERE category_id = ?')
      .get(categoryId) as { n: number }
  ).n;
}

function countCategories(id: string): number {
  return (
    realDb.prepare('SELECT COUNT(*) as n FROM categories WHERE id = ?').get(id) as { n: number }
  ).n;
}

function insertPlan(
  id: string,
  startDate: string,
  endDate: string,
  assignments: Array<{ categoryId: string; allocatedAmount: number | null }>,
) {
  realDb
    .prepare(
      `INSERT INTO spending_plans
       (id, name, start_date, end_date, total_amount, created_at, updated_at)
       VALUES (?, ?, ?, ?, 1000, ?, ?)`,
    )
    .run(id, `Plan ${id}`, startDate, endDate, NOW, NOW);
  const statement = realDb.prepare(
    `INSERT INTO spending_plan_categories (plan_id, category_id, allocated_amount)
     VALUES (?, ?, ?)`,
  );
  for (const assignment of assignments) {
    statement.run(id, assignment.categoryId, assignment.allocatedAmount);
  }
}

describe('CategoryRepository.reassignAndDelete — TC-01 (transaction reassignment)', () => {
  it('moves spending plan assignments to the replacement category', async () => {
    insertFromCategory('from-plan-category');
    realDb
      .prepare(
        `INSERT INTO spending_plans
         (id, name, start_date, end_date, total_amount, created_at, updated_at)
         VALUES ('plan-category', 'Trip', '2026-01-01', '2026-01-03', 500, ?, ?)`,
      )
      .run(NOW, NOW);
    realDb
      .prepare(
        `INSERT INTO spending_plan_categories (plan_id, category_id, allocated_amount)
         VALUES ('plan-category', 'from-plan-category', 300)`,
      )
      .run();

    await repo.reassignAndDelete('from-plan-category', 'cat_food');

    expect(
      realDb
        .prepare("SELECT category_id FROM spending_plan_categories WHERE plan_id = 'plan-category'")
        .all(),
    ).toEqual([{ category_id: 'cat_food' }]);
  });

  it('merges allocations when both categories already belong to the same plan', async () => {
    insertFromCategory('from-plan-merge');
    insertPlan('plan-merge', '2026-01-01', '2026-01-03', [
      { categoryId: 'from-plan-merge', allocatedAmount: 300 },
      { categoryId: 'cat_food', allocatedAmount: 200 },
    ]);

    await repo.reassignAndDelete('from-plan-merge', 'cat_food');

    expect(
      realDb
        .prepare(
          `SELECT category_id, allocated_amount
             FROM spending_plan_categories
            WHERE plan_id = 'plan-merge'`,
        )
        .all(),
    ).toEqual([{ category_id: 'cat_food', allocated_amount: 500 }]);
  });

  it('rejects reassignment that would share a category across overlapping plans', async () => {
    insertFromCategory('from-plan-overlap');
    insertPlan('plan-source', '2026-01-01', '2026-01-10', [
      { categoryId: 'from-plan-overlap', allocatedAmount: 300 },
    ]);
    insertPlan('plan-target', '2026-01-05', '2026-01-15', [
      { categoryId: 'cat_food', allocatedAmount: 200 },
    ]);

    await expect(repo.reassignAndDelete('from-plan-overlap', 'cat_food')).rejects.toBeInstanceOf(
      CategoryPlanOverlapError,
    );

    expect(countCategories('from-plan-overlap')).toBe(1);
    expect(
      realDb
        .prepare('SELECT plan_id, category_id FROM spending_plan_categories ORDER BY plan_id')
        .all(),
    ).toEqual([
      { plan_id: 'plan-source', category_id: 'from-plan-overlap' },
      { plan_id: 'plan-target', category_id: 'cat_food' },
    ]);
  });

  it('moves 47 transactions from source to target category', async () => {
    insertFromCategory('from-cat-01');
    for (let i = 0; i < 47; i++) {
      insertTransaction('from-cat-01', `tc01-a-${i}`);
    }
    for (let i = 0; i < 12; i++) {
      insertTransaction('cat_food', `tc01-b-${i}`);
    }

    expect(countTransactions('from-cat-01')).toBe(47);
    expect(countTransactions('cat_food')).toBe(12);

    await repo.reassignAndDelete('from-cat-01', 'cat_food');

    expect(countTransactions('from-cat-01')).toBe(0);
    expect(countTransactions('cat_food')).toBe(59); // 47 + 12
  });

  it('does not change transaction amounts or egp_amounts (TC-01 assertion)', async () => {
    insertFromCategory('from-cat-01b');
    insertTransaction('from-cat-01b', 'tc01c-1');

    const before = realDb
      .prepare('SELECT amount, egp_amount FROM transactions WHERE category_id = ?')
      .all('from-cat-01b') as Array<{ amount: number; egp_amount: number }>;

    await repo.reassignAndDelete('from-cat-01b', 'cat_food');

    const after = realDb
      .prepare("SELECT amount, egp_amount FROM transactions WHERE id = 'tx-tc01c-1'")
      .all() as Array<{ amount: number; egp_amount: number }>;

    expect(after.map((r) => r.amount)).toEqual(before.map((r) => r.amount));
    expect(after.map((r) => r.egp_amount)).toEqual(before.map((r) => r.egp_amount));
  });

  it('deletes the source category row', async () => {
    insertFromCategory('from-cat-01c');
    expect(countCategories('from-cat-01c')).toBe(1);

    await repo.reassignAndDelete('from-cat-01c', 'cat_food');

    expect(countCategories('from-cat-01c')).toBe(0);
  });

  it('leaves target category intact', async () => {
    insertFromCategory('from-cat-01d');

    await repo.reassignAndDelete('from-cat-01d', 'cat_food');

    expect(countCategories('cat_food')).toBe(1);
  });
});

describe('CategoryRepository.delete — spending plan integrity', () => {
  it('removes a plan when its only category is deleted', async () => {
    insertFromCategory('sole-plan-category');
    insertPlan('sole-category-plan', '2026-01-01', '2026-01-03', [
      { categoryId: 'sole-plan-category', allocatedAmount: 300 },
    ]);

    await repo.delete('sole-plan-category');

    expect(
      (
        realDb
          .prepare("SELECT COUNT(*) AS count FROM spending_plans WHERE id = 'sole-category-plan'")
          .get() as { count: number }
      ).count,
    ).toBe(0);
  });

  it('keeps a plan that still has another category', async () => {
    insertFromCategory('removed-plan-category');
    insertPlan('multi-category-plan', '2026-01-01', '2026-01-03', [
      { categoryId: 'removed-plan-category', allocatedAmount: 300 },
      { categoryId: 'cat_food', allocatedAmount: 200 },
    ]);

    await repo.delete('removed-plan-category');

    expect(
      realDb
        .prepare(
          `SELECT category_id
             FROM spending_plan_categories
            WHERE plan_id = 'multi-category-plan'`,
        )
        .all(),
    ).toEqual([{ category_id: 'cat_food' }]);
  });
});

describe('CategoryRepository.reassignAndDelete — TC-02 (commitment cascade)', () => {
  it('updates commitments.category_id for linked commitments', async () => {
    insertFromCategory('from-cat-02a');
    for (let i = 0; i < 8; i++) {
      insertTransaction('from-cat-02a', `tc02-tx-${i}`);
    }
    insertCommitment('commit-netflix', 'from-cat-02a');
    insertCommitment('commit-spotify', 'from-cat-02a');

    expect(countTransactions('from-cat-02a')).toBe(8);
    expect(countCommitments('from-cat-02a')).toBe(2);

    await repo.reassignAndDelete('from-cat-02a', 'cat_entertainment');

    expect(countTransactions('from-cat-02a')).toBe(0);
    expect(countCommitments('from-cat-02a')).toBe(0);
    expect(countTransactions('cat_entertainment')).toBe(8);
    expect(countCommitments('cat_entertainment')).toBe(2);
  });

  it('does not alter commitment amounts or recurrence_every (TC-02 assertion)', async () => {
    insertFromCategory('from-cat-02b');
    insertCommitment('commit-test-02', 'from-cat-02b');

    const before = realDb
      .prepare('SELECT amount, recurrence_every FROM commitments WHERE id = ?')
      .get('commit-test-02') as { amount: number; recurrence_every: number };

    await repo.reassignAndDelete('from-cat-02b', 'cat_entertainment');

    const after = realDb
      .prepare('SELECT amount, recurrence_every FROM commitments WHERE id = ?')
      .get('commit-test-02') as { amount: number; recurrence_every: number };

    expect(after.amount).toBe(before.amount);
    expect(after.recurrence_every).toBe(before.recurrence_every);
  });

  it('handles category with commitments but no transactions', async () => {
    insertFromCategory('from-cat-02c');
    insertCommitment('commit-only-02', 'from-cat-02c');
    expect(countTransactions('from-cat-02c')).toBe(0);
    expect(countCommitments('from-cat-02c')).toBe(1);

    await repo.reassignAndDelete('from-cat-02c', 'cat_entertainment');

    expect(countCommitments('from-cat-02c')).toBe(0);
    expect(countCommitments('cat_entertainment')).toBe(1);
    expect(countCategories('from-cat-02c')).toBe(0);
  });
});

describe('CategoryRepository.reassignAndDelete — budgets (H9)', () => {
  function insertBudget(id: string, categoryId: string, name: string, month: string): void {
    realDb
      .prepare(
        `INSERT INTO budgets
         (id, category_id, name, limit_amount, effective_from, created_at, updated_at)
         VALUES (?, ?, ?, 750.5, ?, ?, ?)`,
      )
      .run(id, categoryId, name, month, NOW, NOW);
  }

  function readAll() {
    return [
      'transactions',
      'commitments',
      'budgets',
      'budget_month_category_groups',
      'spending_plan_categories',
      'categories',
    ].map((table) => realDb.prepare(`SELECT * FROM ${table} ORDER BY 1, 2`).all());
  }

  function insertMonthGroup(categoryId: string, month: string, group: string): void {
    realDb
      .prepare(
        `INSERT INTO budget_month_category_groups
         (year_month, category_id, budget_group, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(month, categoryId, group, NOW, NOW);
  }

  it('gives the target each month group it lacks and leaves the ones it has', async () => {
    insertFromCategory('from-groups');
    insertBudget('bud-april', 'from-groups', 'Trip', '2026-04');
    insertBudget('bud-may', 'from-groups', 'Trip', '2026-05');
    insertMonthGroup('from-groups', '2026-04', 'want');
    insertMonthGroup('from-groups', '2026-05', 'want');
    insertMonthGroup('cat_food', '2026-05', 'need');
    insertMonthGroup('cat_transport', '2026-04', 'savings');

    await repo.reassignAndDelete('from-groups', 'cat_food');

    expect(
      realDb
        .prepare(
          `SELECT year_month, category_id, budget_group
             FROM budget_month_category_groups
            ORDER BY year_month, category_id`,
        )
        .all(),
    ).toEqual([
      { year_month: '2026-04', category_id: 'cat_food', budget_group: 'want' },
      { year_month: '2026-04', category_id: 'cat_transport', budget_group: 'savings' },
      { year_month: '2026-05', category_id: 'cat_food', budget_group: 'need' },
    ]);
  });

  it('moves every budget and changes only category_id and updated_at', async () => {
    insertFromCategory('from-budgets');
    insertBudget('bud-may', 'from-budgets', 'Trip', '2026-05');
    insertBudget('bud-june', 'from-budgets', 'Trip', '2026-06');
    insertBudget('bud-held-other-name', 'cat_food', 'Lunch', '2026-05');
    insertBudget('bud-held-other-month', 'cat_food', 'Trip', '2026-07');
    const before = realDb.prepare('SELECT * FROM budgets ORDER BY id').all() as Array<{
      id: string;
      updated_at: string;
    }>;

    await repo.reassignAndDelete('from-budgets', 'cat_food');

    const after = realDb.prepare('SELECT * FROM budgets ORDER BY id').all() as typeof before;
    expect(after).toEqual(
      before.map((row) =>
        ['bud-may', 'bud-june'].includes(row.id)
          ? { ...row, category_id: 'cat_food', updated_at: expect.any(String) }
          : row,
      ),
    );
    expect(after.filter((row) => row.updated_at > NOW).map((row) => row.id)).toEqual([
      'bud-june',
      'bud-may',
    ]);
    expect(countCategories('from-budgets')).toBe(0);
  });

  it.each([
    ['letter case', 'monthly food', 'Monthly Food'],
    ['the case of a letter outside ASCII', 'café', 'CAFÉ'],
  ])(
    'refuses a budget whose name differs from a held one only in %s, and writes nothing',
    async (_label, moving, held) => {
      insertFromCategory('from-collision');
      insertTransaction('from-collision', 'collision');
      insertCommitment('com-collision', 'from-collision');
      insertPlan('plan-collision', '2026-01-01', '2026-01-03', [
        { categoryId: 'from-collision', allocatedAmount: 300 },
      ]);
      insertBudget('bud-free', 'from-collision', 'Free', '2026-04');
      insertBudget('bud-moving', 'from-collision', moving, '2026-05');
      insertBudget('bud-held', 'cat_food', held, '2026-05');
      insertMonthGroup('from-collision', '2026-05', 'want');
      const before = readAll();

      await expect(repo.reassignAndDelete('from-collision', 'cat_food')).rejects.toMatchObject({
        name: 'CategoryBudgetTakenError',
        budgetName: held,
        yearMonth: '2026-05',
      });

      expect(readAll()).toEqual(before);
    },
  );

  it('refuses overlapping plans with a typed error that names both', async () => {
    insertFromCategory('from-typed-overlap');
    insertPlan('source', '2026-01-01', '2026-01-10', [
      { categoryId: 'from-typed-overlap', allocatedAmount: 300 },
    ]);
    insertPlan('target', '2026-01-05', '2026-01-15', [
      { categoryId: 'cat_food', allocatedAmount: 200 },
    ]);

    await expect(repo.reassignAndDelete('from-typed-overlap', 'cat_food')).rejects.toMatchObject({
      name: 'CategoryPlanOverlapError',
      sourcePlanName: 'Plan source',
      targetPlanName: 'Plan target',
    });
  });
});

describe('CategoryRepository.getUsage', () => {
  it('counts each referencing table for the category alone', async () => {
    insertFromCategory('usage-source');
    insertTransaction('usage-source', 'usage-1');
    insertTransaction('usage-source', 'usage-2');
    insertTransaction('usage-source', 'usage-3');
    insertTransaction('cat_food', 'usage-other');
    insertCommitment('usage-com-1', 'usage-source');
    insertCommitment('usage-com-2', 'usage-source');
    insertPlan('usage-plan', '2026-01-01', '2026-01-03', [
      { categoryId: 'usage-source', allocatedAmount: 300 },
    ]);

    await expect(repo.getUsage('usage-source')).resolves.toEqual({
      transactions: 3,
      commitments: 2,
      budgets: 0,
      plans: 1,
    });
  });

  it('counts nothing for a category no table references', async () => {
    insertFromCategory('usage-none');

    await expect(repo.getUsage('usage-none')).resolves.toEqual({
      transactions: 0,
      commitments: 0,
      budgets: 0,
      plans: 0,
    });
  });
});

describe('CategoryRepository.reassignAndDelete — TC-09 (atomicity)', () => {
  const fake = (SQLite as unknown as { __fakeDb: { execAsync: jest.Mock; runAsync: jest.Mock } })
    .__fakeDb;

  function failOnceOn(prefix: string, error: Error): void {
    const bridged = fake.runAsync.getMockImplementation();
    fake.runAsync.mockImplementation(async (sql: string, ...rest: unknown[]) => {
      if (!sql.startsWith(prefix)) return bridged?.(sql, ...rest);
      fake.runAsync.mockImplementation(bridged);
      throw error;
    });
  }

  it('wraps all SQL in a single transaction that takes the write lock at BEGIN', async () => {
    insertFromCategory('from-cat-09a');
    insertTransaction('from-cat-09a', 'tc09-tx-1');

    await repo.reassignAndDelete('from-cat-09a', 'cat_food');

    const boundaries = fake.execAsync.mock.calls
      .map(([sql]) => String(sql))
      .filter((sql) => /^(BEGIN|COMMIT|ROLLBACK)\b/.test(sql));
    expect(boundaries).toEqual(['BEGIN IMMEDIATE', 'COMMIT']);
  });

  it('when a statement inside the transaction fails, the error propagates', async () => {
    insertFromCategory('from-cat-09b');

    failOnceOn('UPDATE commitments', new Error('DB write failed'));

    await expect(repo.reassignAndDelete('from-cat-09b', 'cat_food')).rejects.toThrow(
      'DB write failed',
    );
  });

  it('DB state is either fully applied or fully reverted — never mid (TC-09)', async () => {
    insertFromCategory('from-cat-09c');
    for (let i = 0; i < 47; i++) {
      insertTransaction('from-cat-09c', `tc09-mid-${i}`);
    }
    expect(countTransactions('from-cat-09c')).toBe(47);
    expect(countCategories('from-cat-09c')).toBe(1);

    // The category delete runs last, after the 47 transactions were moved.
    failOnceOn('DELETE FROM categories', new Error('Simulated DB failure'));

    await expect(repo.reassignAndDelete('from-cat-09c', 'cat_food')).rejects.toThrow();

    expect(countTransactions('from-cat-09c')).toBe(47);
    expect(countCategories('from-cat-09c')).toBe(1);
  });
});

describe('CategoryRepository.add — name uniqueness (TC-06)', () => {
  const myExpenseInput: NewCategoryInput = {
    name: 'My Expenses',
    type: CategoryType.Expense,
    icon: 'home',
    color: '#fff',
  };

  it('throws when a duplicate name+type already exists', async () => {
    await repo.add(myExpenseInput);

    await expect(repo.add({ ...myExpenseInput })).rejects.toThrow();

    const count = (
      realDb
        .prepare(
          "SELECT COUNT(*) as n FROM categories WHERE name = 'My Expenses' AND type = 'expense'",
        )
        .get() as { n: number }
    ).n;
    expect(count).toBe(1);
  });

  it('allows the same name under a different type (TC-06 cross-type)', async () => {
    await repo.add(myExpenseInput);

    const result = await repo.add({
      name: 'My Expenses',
      type: CategoryType.Income,
      icon: 'briefcase',
      color: '#fff',
    });

    expect(result.id).toBeTruthy();
    expect(result.type).toBe(CategoryType.Income);
  });
});

describe('CategoryRepository.update — type field immutability (TC-07)', () => {
  it('update() does not accept or apply a type field', async () => {
    const cat = await repo.add({
      name: 'Salary Custom',
      type: CategoryType.Income,
      icon: 'briefcase',
      color: '#fff',
    });

    await repo.update(cat.id, { name: 'Salary Updated', icon: 'star', color: '#aaa' });

    const row = realDb.prepare('SELECT type FROM categories WHERE id = ?').get(cat.id) as {
      type: string;
    };

    expect(row.type).toBe('income');
  });
});
