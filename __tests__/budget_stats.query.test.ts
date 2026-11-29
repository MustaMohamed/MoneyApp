import Database from 'better-sqlite3';
import * as SQLite from 'expo-sqlite';

import { MIGRATIONS } from '@/database/migrations';
import {
  getBudgetSpendByMonth,
  getCategoryMonthTransactionCount,
  getCategoryMonthTransactions,
  getCategorySpendByMonth,
} from '@/modules/budget/database/budget_stats';
import { resolveSuggestedAmounts } from '@/modules/budget/screens/budget/suggested_amounts.helpers';
import { explainQueryPlan } from '@/test_helpers/sqlite_fixtures';

const sqlite = SQLite as unknown as { __reset: () => void };
let realDb: ReturnType<typeof Database>;
const NOW = '2026-05-01T00:00:00.000Z';

function tx(o: Record<string, unknown>) {
  const d: Record<string, unknown> = {
    id: 'tx',
    type: 'expense',
    amount: 100,
    currency: 'EGP',
    egp_amount: 100,
    exchange_rate: null,
    to_amount: null,
    minimum_payment_snapshot: null,
    account_id: 'acc',
    to_account_id: null,
    category_id: 'cat_food',
    budget_id: null,
    note: null,
    transaction_date: '2026-05-04',
    transaction_time: '12:00:00',
    commitment_payment_id: null,
    installment_id: null,
    created_at: NOW,
    updated_at: NOW,
    ...o,
  };
  const keys = Object.keys(d);
  realDb
    .prepare(
      `INSERT INTO transactions (${keys.join(',')}) VALUES (${keys.map((k) => '@' + k).join(',')})`,
    )
    .run(d);
}

beforeAll(() => {
  realDb = new Database(':memory:');
  realDb.exec(MIGRATIONS.map((m) => m.up).join('\n'));
  realDb
    .prepare(
      `INSERT OR IGNORE INTO accounts (id,name,type,currency,opening_balance,current_balance,interest_tracking,is_archived,sort_order,created_at,updated_at)
       VALUES ('acc','A','bank','EGP',0,0,0,0,0,?,?)`,
    )
    .run(NOW, NOW);
  realDb
    .prepare(
      `INSERT OR IGNORE INTO accounts (id,name,type,currency,opening_balance,current_balance,interest_tracking,is_archived,sort_order,created_at,updated_at)
       VALUES ('acc_card','Card','credit_card','EGP',0,0,0,0,0,?,?)`,
    )
    .run(NOW, NOW);
  realDb
    .prepare(
      `INSERT OR IGNORE INTO accounts (id,name,type,currency,opening_balance,current_balance,interest_tracking,is_archived,sort_order,created_at,updated_at)
       VALUES ('acc_usd','Dollars','bank','USD',0,0,0,0,0,?,?)`,
    )
    .run(NOW, NOW);
  const fake = (SQLite as unknown as { __fakeDb: { getAllAsync: jest.Mock } }).__fakeDb;
  fake.getAllAsync.mockImplementation(async (sql: string, ...rest: unknown[]) => {
    const params = (Array.isArray(rest[0]) ? rest[0] : rest) as unknown[];
    return realDb.prepare(sql).all(...(params as never[]));
  });
  const fakeFirst = (SQLite as unknown as { __fakeDb: { getFirstAsync: jest.Mock } }).__fakeDb;
  fakeFirst.getFirstAsync.mockImplementation(async (sql: string, ...rest: unknown[]) => {
    const params = (Array.isArray(rest[0]) ? rest[0] : rest) as unknown[];
    return realDb.prepare(sql).get(...(params as never[])) ?? null;
  });
});

beforeEach(() => {
  realDb.exec('DELETE FROM transactions; DELETE FROM budgets;');
});
afterAll(() => {
  realDb.close();
  sqlite.__reset();
});

const db = (SQLite as unknown as { __fakeDb: unknown }).__fakeDb as Parameters<
  typeof getCategorySpendByMonth
>[0];

describe('getCategorySpendByMonth', () => {
  it('returns {} for empty months', async () => {
    expect(await getCategorySpendByMonth(db, [])).toEqual({});
  });

  it('sums expense egp_amount per category per month', async () => {
    tx({ id: 't1', egp_amount: 2000, transaction_date: '2026-05-04' });
    tx({ id: 't2', egp_amount: 400, transaction_date: '2026-05-20' });
    tx({ id: 't3', egp_amount: 999, transaction_date: '2026-04-15' });
    const out = await getCategorySpendByMonth(db, ['2026-05', '2026-04']);
    expect(out['cat_food']['2026-05']).toBe(2400);
    expect(out['cat_food']['2026-04']).toBe(999);
  });

  it('uses egp_amount (not native amount) and ignores non-expense types', async () => {
    tx({ id: 't1', currency: 'USD', amount: 50, egp_amount: 2500 });
    tx({ id: 't2', type: 'income', egp_amount: 9999 });
    tx({ id: 't3', type: 'transfer', egp_amount: 8888, to_amount: 8888, to_account_id: 'acc' });
    const out = await getCategorySpendByMonth(db, ['2026-05']);
    expect(out['cat_food']['2026-05']).toBe(2500);
  });

  it('includes commitment-payment expense rows (no special filter)', async () => {
    tx({ id: 't1', egp_amount: 1200, commitment_payment_id: 'cp1' });
    const out = await getCategorySpendByMonth(db, ['2026-05']);
    expect(out['cat_food']['2026-05']).toBe(1200);
  });

  it('subtracts card credits and clamps displayed category spend at zero', async () => {
    tx({ id: 'expense', account_id: 'acc_card', egp_amount: 600 });
    tx({ id: 'credit', type: 'income', account_id: 'acc_card', egp_amount: 150 });

    await expect(getCategorySpendByMonth(db, ['2026-05'])).resolves.toEqual({
      cat_food: { '2026-05': 450 },
    });

    realDb.exec('DELETE FROM transactions');
    tx({ id: 'credit_only', type: 'income', account_id: 'acc_card', egp_amount: 150 });
    await expect(getCategorySpendByMonth(db, ['2026-05'])).resolves.toEqual({
      cat_food: { '2026-05': 0 },
    });
  });
});

describe('getBudgetSpendByMonth', () => {
  it('attributes only matching expense category and month rows', async () => {
    realDb
      .prepare(
        `INSERT INTO budgets
         (id, category_id, name, limit_amount, effective_from, created_at, updated_at)
         VALUES ('food_monthly', 'cat_food', 'Monthly meals', 1000, '2026-05', ?, ?)`,
      )
      .run(NOW, NOW);

    tx({ id: 'valid', budget_id: 'food_monthly', egp_amount: 300 });
    tx({ id: 'income', budget_id: 'food_monthly', type: 'income', egp_amount: 900 });
    tx({
      id: 'wrong_category',
      budget_id: 'food_monthly',
      category_id: 'cat_car',
      egp_amount: 500,
    });
    tx({
      id: 'wrong_month',
      budget_id: 'food_monthly',
      transaction_date: '2026-06-01',
      egp_amount: 700,
    });

    await expect(getBudgetSpendByMonth(db, ['2026-05'])).resolves.toEqual({
      food_monthly: 300,
    });
  });

  it('returns an empty record when no months are requested', async () => {
    await expect(getBudgetSpendByMonth(db, [])).resolves.toEqual({});
  });

  it('subtracts matching card credits from named-budget spend', async () => {
    realDb
      .prepare(
        `INSERT INTO budgets
         (id, category_id, name, limit_amount, effective_from, created_at, updated_at)
         VALUES ('food_monthly', 'cat_food', 'Monthly meals', 1000, '2026-05', ?, ?)`,
      )
      .run(NOW, NOW);
    tx({ id: 'expense', account_id: 'acc_card', budget_id: 'food_monthly', egp_amount: 600 });
    tx({
      id: 'credit',
      type: 'income',
      account_id: 'acc_card',
      budget_id: 'food_monthly',
      egp_amount: 150,
    });

    await expect(getBudgetSpendByMonth(db, ['2026-05'])).resolves.toEqual({
      food_monthly: 450,
    });
  });
});

describe('getCategoryMonthTransactions', () => {
  const ids = (rows: { id: string }[]) => rows.map((row) => row.id);

  beforeAll(() => {
    const insert = realDb.prepare(
      `INSERT OR IGNORE INTO accounts (id,name,type,currency,opening_balance,current_balance,interest_tracking,is_archived,is_deleted,sort_order,created_at,updated_at)
       VALUES (?,?,'bank','EGP',0,0,0,?,?,0,?,?)`,
    );
    insert.run('acc_archived', 'Archived', 1, 0, NOW, NOW);
    insert.run('acc_deleted', 'Deleted', 0, 1, NOW, NOW);
  });

  it('lists the expenses and card credits the spent figure counts, and no other row', async () => {
    tx({ id: 'expense', transaction_date: '2026-05-10' });
    tx({
      id: 'card_credit',
      type: 'income',
      account_id: 'acc_card',
      transaction_date: '2026-05-09',
    });
    tx({ id: 'bank_income', type: 'income', account_id: 'acc', transaction_date: '2026-05-08' });
    tx({
      id: 'transfer',
      type: 'transfer',
      to_account_id: 'acc_card',
      to_amount: 100,
      transaction_date: '2026-05-07',
    });
    tx({ id: 'other_category', category_id: 'cat_bills', transaction_date: '2026-05-06' });
    tx({ id: 'month_before', transaction_date: '2026-04-30' });
    tx({ id: 'month_after', transaction_date: '2026-06-01' });
    tx({ id: 'first_day', transaction_date: '2026-05-01' });
    tx({ id: 'last_day', transaction_date: '2026-05-31' });

    const rows = await getCategoryMonthTransactions(db, 'cat_food', '2026-05-01', '2026-05-31', 50);

    expect(ids(rows)).toEqual(['last_day', 'expense', 'card_credit', 'first_day']);
  });

  it('lists expenses on archived and deleted accounts, as getCategorySpendByMonth counts them', async () => {
    tx({ id: 'archived_expense', account_id: 'acc_archived', transaction_date: '2026-05-12' });
    tx({ id: 'deleted_expense', account_id: 'acc_deleted', transaction_date: '2026-05-11' });

    const rows = await getCategoryMonthTransactions(db, 'cat_food', '2026-05-01', '2026-05-31', 50);

    expect(ids(rows)).toEqual(['archived_expense', 'deleted_expense']);
    expect((await getCategorySpendByMonth(db, ['2026-05']))['cat_food']?.['2026-05']).toBe(200);
  });

  it('orders by date, then time, then created_at, then id, each descending', async () => {
    tx({ id: 'd_old', transaction_date: '2026-05-03', transaction_time: '23:00:00' });
    tx({ id: 't_late', transaction_date: '2026-05-04', transaction_time: '18:00:00' });
    tx({ id: 't_early', transaction_date: '2026-05-04', transaction_time: '08:00:00' });
    tx({
      id: 'c_new',
      transaction_date: '2026-05-04',
      transaction_time: '12:00:00',
      created_at: '2026-05-04T10:00:00.000Z',
    });
    tx({ id: 'c_old_a', transaction_date: '2026-05-04', transaction_time: '12:00:00' });
    tx({ id: 'c_old_b', transaction_date: '2026-05-04', transaction_time: '12:00:00' });

    const rows = await getCategoryMonthTransactions(db, 'cat_food', '2026-05-01', '2026-05-31', 50);

    expect(ids(rows)).toEqual(['t_late', 'c_new', 'c_old_b', 'c_old_a', 't_early', 'd_old']);
  });

  it('returns the newest rows up to the limit', async () => {
    tx({ id: 'oldest', transaction_date: '2026-05-02' });
    tx({ id: 'middle', transaction_date: '2026-05-03' });
    tx({ id: 'newest', transaction_date: '2026-05-04' });

    const rows = await getCategoryMonthTransactions(db, 'cat_food', '2026-05-01', '2026-05-31', 2);

    expect(ids(rows)).toEqual(['newest', 'middle']);
  });

  it('returns an empty list when nothing matches', async () => {
    tx({ id: 'month_before', transaction_date: '2026-04-30' });

    await expect(
      getCategoryMonthTransactions(db, 'cat_food', '2026-05-01', '2026-05-31', 10),
    ).resolves.toEqual([]);
  });

  it('includes the last day of a 30-day month and leaves out the next month', async () => {
    tx({ id: 'nov_30', transaction_date: '2026-11-30' });
    tx({ id: 'dec_01', transaction_date: '2026-12-01' });

    const rows = await getCategoryMonthTransactions(db, 'cat_food', '2026-11-01', '2026-11-30', 10);

    expect(ids(rows)).toEqual(['nov_30']);
  });

  it('includes the 29th of a leap February', async () => {
    tx({ id: 'feb_29', transaction_date: '2028-02-29' });
    tx({ id: 'mar_01', transaction_date: '2028-03-01' });

    const rows = await getCategoryMonthTransactions(db, 'cat_food', '2028-02-01', '2028-02-29', 10);

    expect(ids(rows)).toEqual(['feb_29']);
  });

  it('searches the transaction-date index for the month range', async () => {
    const fake = (SQLite as unknown as { __fakeDb: { getAllAsync: jest.Mock } }).__fakeDb;
    await getCategoryMonthTransactions(db, 'cat_food', '2026-05-01', '2026-05-31', 10);
    const [sql, params] = fake.getAllAsync.mock.calls.at(-1) as [string, unknown[]];
    const details = explainQueryPlan(realDb, sql, [params]);

    expect(
      details.some((detail) =>
        /SEARCH transaction_row USING INDEX idx_transactions_date \(transaction_date>\?/.test(
          detail,
        ),
      ),
    ).toBe(true);
  });
});

describe('getCategoryMonthTransactionCount', () => {
  async function uncappedLength(dateFrom: string, dateTo: string): Promise<number> {
    return (await getCategoryMonthTransactions(db, 'cat_food', dateFrom, dateTo, 1000)).length;
  }

  it('counts the expenses and card credits the uncapped row read lists, and no other row', async () => {
    tx({ id: 'expense', transaction_date: '2026-05-10' });
    tx({
      id: 'card_credit',
      type: 'income',
      account_id: 'acc_card',
      transaction_date: '2026-05-09',
    });
    tx({ id: 'bank_income', type: 'income', account_id: 'acc', transaction_date: '2026-05-08' });
    tx({
      id: 'transfer',
      type: 'transfer',
      to_account_id: 'acc_card',
      to_amount: 100,
      transaction_date: '2026-05-07',
    });
    tx({ id: 'other_category', category_id: 'cat_bills', transaction_date: '2026-05-06' });
    tx({ id: 'month_before', transaction_date: '2026-04-30' });
    tx({ id: 'month_after', transaction_date: '2026-06-01' });
    tx({ id: 'first_day', transaction_date: '2026-05-01' });
    tx({ id: 'last_day', transaction_date: '2026-05-31' });

    const count = await getCategoryMonthTransactionCount(
      db,
      'cat_food',
      '2026-05-01',
      '2026-05-31',
    );

    expect(count).toBe(4);
    expect(count).toBe(await uncappedLength('2026-05-01', '2026-05-31'));
  });

  it("counts past the row read's cap", async () => {
    for (let day = 1; day <= 12; day += 1) {
      tx({ id: `may_${day}`, transaction_date: `2026-05-${String(day).padStart(2, '0')}` });
    }

    await expect(
      getCategoryMonthTransactionCount(db, 'cat_food', '2026-05-01', '2026-05-31'),
    ).resolves.toBe(12);
  });

  it('returns 0 when nothing matches', async () => {
    tx({ id: 'month_before', transaction_date: '2026-04-30' });

    await expect(
      getCategoryMonthTransactionCount(db, 'cat_food', '2026-05-01', '2026-05-31'),
    ).resolves.toBe(0);
  });

  it('includes the last day of a 30-day month and leaves out the next month', async () => {
    tx({ id: 'nov_30', transaction_date: '2026-11-30' });
    tx({ id: 'dec_01', transaction_date: '2026-12-01' });

    const count = await getCategoryMonthTransactionCount(
      db,
      'cat_food',
      '2026-11-01',
      '2026-11-30',
    );

    expect(count).toBe(1);
    expect(count).toBe(await uncappedLength('2026-11-01', '2026-11-30'));
  });

  it('includes the 29th of a leap February', async () => {
    tx({ id: 'feb_28', transaction_date: '2028-02-28' });
    tx({ id: 'feb_29', transaction_date: '2028-02-29' });
    tx({ id: 'mar_01', transaction_date: '2028-03-01' });

    const count = await getCategoryMonthTransactionCount(
      db,
      'cat_food',
      '2028-02-01',
      '2028-02-29',
    );

    expect(count).toBe(2);
    expect(count).toBe(await uncappedLength('2028-02-01', '2028-02-29'));
  });
});

describe('resolveSuggestedAmounts over getCategorySpendByMonth', () => {
  it('MA-288: counts an expense from a USD account at its EGP amount', async () => {
    tx({
      id: 'usd_expense',
      account_id: 'acc_usd',
      currency: 'USD',
      amount: 50,
      egp_amount: 2500,
      exchange_rate: 50,
      transaction_date: '2026-10-15',
    });
    const spend = await getCategorySpendByMonth(db, ['2026-10', '2026-09', '2026-08']);
    expect(resolveSuggestedAmounts('2026-11', spend['cat_food']).spentLastMonth).toBe(2500);
  });
});
