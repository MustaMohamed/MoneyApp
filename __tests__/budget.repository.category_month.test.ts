import Database from 'better-sqlite3';

import { MIGRATIONS } from '@/database/migrations';
import {
  BudgetRepository,
  CATEGORY_SPENDING_ROW_LIMIT,
} from '@/modules/budget/repositories/budget.repository';
import { bridgeBetterSQLite, getExpoSQLiteTestDatabase } from '@/test_helpers/sqlite';

const sqlite = getExpoSQLiteTestDatabase();
let realDb: ReturnType<typeof Database>;

const NOW = '2026-09-15T00:00:00.000Z';
const repo = new BudgetRepository();

function insertExpense(id: string, transactionDate: string): void {
  realDb
    .prepare(
      `INSERT INTO transactions
         (id, type, amount, currency, egp_amount, account_id, category_id,
          transaction_date, transaction_time, created_at, updated_at)
       VALUES (?, 'expense', 10, 'EGP', 10, 'acc_bank', 'cat_food', ?, '12:00:00', ?, ?)`,
    )
    .run(id, transactionDate, NOW, NOW);
}

beforeAll(() => {
  realDb = new Database(':memory:');
  realDb.exec(MIGRATIONS.map((m) => m.up).join('\n'));
  realDb.pragma('foreign_keys = ON');
  bridgeBetterSQLite(sqlite, realDb);
  realDb
    .prepare(
      `INSERT INTO accounts
         (id, name, type, currency, opening_balance, current_balance, interest_tracking,
          is_archived, is_deleted, sort_order, created_at, updated_at)
       VALUES ('acc_bank', 'Bank', 'bank', 'EGP', 0, 0, 0, 0, 0, 0, ?, ?)`,
    )
    .run(NOW, NOW);
});

beforeEach(() => {
  realDb.exec('DELETE FROM transactions;');
});

afterAll(() => {
  realDb.close();
  sqlite.reset();
});

describe('BudgetRepository.getCategoryMonthTransactions', () => {
  it('returns the newest ten of the month, leaving out the oldest and the rows outside it', async () => {
    const february = Array.from({ length: 11 }, (_, index) => {
      const day = index === 10 ? 29 : index + 1;
      return {
        id: `feb_${String(day).padStart(2, '0')}`,
        date: `2028-02-${String(day).padStart(2, '0')}`,
      };
    });
    for (const row of february) insertExpense(row.id, row.date);
    insertExpense('jan_31', '2028-01-31');
    insertExpense('mar_01', '2028-03-01');

    const rows = await repo.getCategoryMonthTransactions('cat_food', '2028-02');

    expect(rows).toHaveLength(CATEGORY_SPENDING_ROW_LIMIT);
    expect(rows.map((row) => row.id)).toEqual([
      'feb_29',
      'feb_10',
      'feb_09',
      'feb_08',
      'feb_07',
      'feb_06',
      'feb_05',
      'feb_04',
      'feb_03',
      'feb_02',
    ]);
  });

  it('includes the last day of a 30-day month and leaves out the first of the next', async () => {
    insertExpense('nov_30', '2026-11-30');
    insertExpense('dec_01', '2026-12-01');

    const rows = await repo.getCategoryMonthTransactions('cat_food', '2026-11');

    expect(rows.map((row) => row.id)).toEqual(['nov_30']);
  });

  it('includes the 28th of a non-leap February', async () => {
    insertExpense('feb_28', '2026-02-28');
    insertExpense('mar_01', '2026-03-01');

    const rows = await repo.getCategoryMonthTransactions('cat_food', '2026-02');

    expect(rows.map((row) => row.id)).toEqual(['feb_28']);
  });
});
