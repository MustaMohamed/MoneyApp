import type { IBudgetRepository } from '@/modules/budget/repositories/budget.repository';
import {
  categorySpendingKey,
  createCategorySpendingStore,
  type CategorySpendingLoadInput,
} from '@/modules/budget/screens/budget/category_detail/category_detail.store';
import type { Transaction } from '@/modules/transactions/entities/transaction.entity';
import { deferred, type Deferred } from '@/test_helpers/deferred';
import { makeTestTransaction } from '@/test_helpers/transaction';

type Read = IBudgetRepository['getCategoryMonthTransactions'];

const BASE: CategorySpendingLoadInput = {
  categoryId: 'cat_food',
  yearMonth: '2026-11',
  mutationVersion: 0,
};

function input(overrides: Partial<CategorySpendingLoadInput> = {}): CategorySpendingLoadInput {
  return { ...BASE, ...overrides };
}

function rows(...ids: string[]): Transaction[] {
  return ids.map((id) => makeTestTransaction({ id, category_id: 'cat_food' }));
}

function queuedRepository(): {
  read: jest.MockedFunction<Read>;
  next: () => Deferred<Transaction[]>;
} {
  const pending: Deferred<Transaction[]>[] = [];
  const read = jest.fn<ReturnType<Read>, Parameters<Read>>(() => {
    const call = deferred<Transaction[]>();
    pending.push(call);
    return call.promise;
  });
  return {
    read,
    next: () => {
      const call = pending.shift();
      if (!call) throw new Error('no pending read');
      return call;
    },
  };
}

const ids = (list: readonly Transaction[]) => list.map((row) => row.id);

let consoleError: jest.SpyInstance;

beforeEach(() => {
  consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  consoleError.mockRestore();
});

describe('createCategorySpendingStore', () => {
  it('starts idle with no key and no rows', () => {
    const store = createCategorySpendingStore({ getCategoryMonthTransactions: jest.fn() });

    expect(store.getState().status).toBe('idle');
    expect(store.getState().requestedKey).toBeUndefined();
    expect(store.getState().transactions).toEqual([]);
  });

  it('goes loading then ready with the rows, reading the category and month only', async () => {
    const repo = queuedRepository();
    const store = createCategorySpendingStore({ getCategoryMonthTransactions: repo.read });

    const pending = store.getState().ensure(input());
    expect(store.getState().status).toBe('loading');
    expect(store.getState().requestedKey).toBe(categorySpendingKey(input()));
    expect(store.getState().transactions).toEqual([]);

    repo.next().resolve(rows('tx_b', 'tx_a'));
    await pending;

    expect(store.getState().status).toBe('ready');
    expect(ids(store.getState().transactions)).toEqual(['tx_b', 'tx_a']);
    expect(repo.read).toHaveBeenCalledTimes(1);
    expect(repo.read).toHaveBeenCalledWith('cat_food', '2026-11');
  });

  it('makes no second read for the same key while loading or once ready', async () => {
    const repo = queuedRepository();
    const store = createCategorySpendingStore({ getCategoryMonthTransactions: repo.read });

    const first = store.getState().ensure(input());
    const duplicate = store.getState().ensure(input());
    expect(duplicate).toBe(first);
    expect(repo.read).toHaveBeenCalledTimes(1);

    repo.next().resolve(rows('tx_a'));
    await Promise.all([first, duplicate]);
    await store.getState().ensure(input());

    expect(repo.read).toHaveBeenCalledTimes(1);
    expect(store.getState().status).toBe('ready');
    expect(ids(store.getState().transactions)).toEqual(['tx_a']);
  });

  it('settles a same-key ensure during loading with the read it joined', async () => {
    const repo = queuedRepository();
    const store = createCategorySpendingStore({ getCategoryMonthTransactions: repo.read });
    const first = store.getState().ensure(input());

    const joined = store.getState().ensure(input());
    let settled = false;
    void joined.then(() => {
      settled = true;
    });
    await Promise.resolve();

    expect(joined).toBe(first);
    expect(settled).toBe(false);
    expect(store.getState().status).toBe('loading');

    repo.next().resolve(rows('tx_a'));
    await joined;

    expect(store.getState().status).toBe('ready');
    expect(ids(store.getState().transactions)).toEqual(['tx_a']);
  });

  it('makes no second read on a same-key retry during loading', async () => {
    const repo = queuedRepository();
    const store = createCategorySpendingStore({ getCategoryMonthTransactions: repo.read });
    const first = store.getState().ensure(input());

    const retried = store.getState().retry(input());
    expect(repo.read).toHaveBeenCalledTimes(1);
    repo.next().resolve(rows('tx_a'));
    await Promise.all([first, retried]);

    expect(store.getState().status).toBe('ready');
    expect(ids(store.getState().transactions)).toEqual(['tx_a']);
  });

  it.each([
    ['a new mutation version', { mutationVersion: 1 }],
    ['a new month', { yearMonth: '2026-12' }],
    ['a new category', { categoryId: 'cat_bills' }],
  ])('reads again for %s and clears the old rows while loading', async (_label, change) => {
    const repo = queuedRepository();
    const store = createCategorySpendingStore({ getCategoryMonthTransactions: repo.read });
    const first = store.getState().ensure(input());
    repo.next().resolve(rows('tx_old'));
    await first;

    const next = input(change);
    const second = store.getState().ensure(next);

    expect(repo.read).toHaveBeenCalledTimes(2);
    expect(repo.read).toHaveBeenLastCalledWith(next.categoryId, next.yearMonth);
    expect(store.getState().status).toBe('loading');
    expect(store.getState().requestedKey).toBe(categorySpendingKey(next));
    expect(store.getState().transactions).toEqual([]);

    repo.next().resolve(rows('tx_new'));
    await second;

    expect(store.getState().status).toBe('ready');
    expect(ids(store.getState().transactions)).toEqual(['tx_new']);
  });

  it('gives each of category, month and mutation version its own key', () => {
    const keys = new Set([
      categorySpendingKey(input()),
      categorySpendingKey(input({ mutationVersion: 1 })),
      categorySpendingKey(input({ yearMonth: '2026-12' })),
      categorySpendingKey(input({ categoryId: 'cat_bills' })),
    ]);

    expect(keys.size).toBe(4);
  });

  it('lands error with no rows on a rejection, and the action resolves', async () => {
    const repo = queuedRepository();
    const store = createCategorySpendingStore({ getCategoryMonthTransactions: repo.read });

    const pending = store.getState().ensure(input());
    repo.next().reject(new Error('read failed'));

    await expect(pending).resolves.toBeUndefined();
    expect(store.getState().status).toBe('error');
    expect(store.getState().transactions).toEqual([]);
    expect(consoleError).toHaveBeenCalled();
  });

  it('lands error when the repository throws synchronously, and the action resolves', async () => {
    const store = createCategorySpendingStore({
      getCategoryMonthTransactions: () => {
        throw new Error('sync failure');
      },
    });

    await expect(store.getState().ensure(input())).resolves.toBeUndefined();
    expect(store.getState().status).toBe('error');
    expect(store.getState().transactions).toEqual([]);
  });

  it('reads again on retry after an error and lands ready', async () => {
    const repo = queuedRepository();
    const store = createCategorySpendingStore({ getCategoryMonthTransactions: repo.read });
    const failed = store.getState().ensure(input());
    repo.next().reject(new Error('read failed'));
    await failed;

    const retried = store.getState().retry(input());
    expect(store.getState().status).toBe('loading');
    repo.next().resolve(rows('tx_a'));
    await retried;

    expect(repo.read).toHaveBeenCalledTimes(2);
    expect(store.getState().status).toBe('ready');
    expect(ids(store.getState().transactions)).toEqual(['tx_a']);
  });

  it('reads again on retry with the same key while ready', async () => {
    const repo = queuedRepository();
    const store = createCategorySpendingStore({ getCategoryMonthTransactions: repo.read });
    const first = store.getState().ensure(input());
    repo.next().resolve(rows('tx_a'));
    await first;

    const retried = store.getState().retry(input());
    expect(repo.read).toHaveBeenCalledTimes(2);
    repo.next().resolve(rows('tx_b', 'tx_a'));
    await retried;

    expect(store.getState().status).toBe('ready');
    expect(ids(store.getState().transactions)).toEqual(['tx_b', 'tx_a']);
  });

  it('drops an older response that resolves after a newer ensure', async () => {
    const repo = queuedRepository();
    const store = createCategorySpendingStore({ getCategoryMonthTransactions: repo.read });
    const older = store.getState().ensure(input());
    const olderRead = repo.next();
    const newer = store.getState().ensure(input({ yearMonth: '2026-12' }));
    const newerRead = repo.next();

    newerRead.resolve(rows('tx_december'));
    await newer;
    olderRead.resolve(rows('tx_november'));
    await older;

    expect(store.getState().status).toBe('ready');
    expect(store.getState().requestedKey).toBe(
      categorySpendingKey(input({ yearMonth: '2026-12' })),
    );
    expect(ids(store.getState().transactions)).toEqual(['tx_december']);
  });

  it('leaves ready when an older read rejects after a newer success', async () => {
    const repo = queuedRepository();
    const store = createCategorySpendingStore({ getCategoryMonthTransactions: repo.read });
    const older = store.getState().ensure(input());
    const olderRead = repo.next();
    const newer = store.getState().ensure(input({ mutationVersion: 1 }));
    const newerRead = repo.next();

    newerRead.resolve(rows('tx_new'));
    await newer;
    olderRead.reject(new Error('stale failure'));
    await expect(older).resolves.toBeUndefined();

    expect(store.getState().status).toBe('ready');
    expect(ids(store.getState().transactions)).toEqual(['tx_new']);
  });

  it('drops a read in flight on reset and stays idle', async () => {
    const repo = queuedRepository();
    const store = createCategorySpendingStore({ getCategoryMonthTransactions: repo.read });
    const pending = store.getState().ensure(input());

    store.getState().reset();
    repo.next().resolve(rows('tx_a'));
    await pending;

    expect(store.getState().status).toBe('idle');
    expect(store.getState().requestedKey).toBeUndefined();
    expect(store.getState().transactions).toEqual([]);
  });
});
