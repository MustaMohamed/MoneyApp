import { AccountType, Currency } from '@/constants/enums';
import type { Account } from '@/database/entities/account.entity';
import {
  createAccountStore,
  EMPTY_ACCOUNT_LOOKUP,
  EMPTY_ACCOUNT_LOOKUP_FAILURES,
  EMPTY_ACCOUNTS,
} from '@/modules/accounts/store/account.store';
import {
  lookupLeavesUnresolved,
  readAccountsById,
} from '@/modules/accounts/store/account_lookup.helpers';
import { useCommitmentStore } from '@/modules/commitments/store/commitment.store';
import type {
  IAccountRepository,
  NewAccountInput,
  UpdateAccountInput,
} from '@/repositories/account.repository';
import { deferred, type Deferred } from '@/test_helpers/deferred';

const mockAccount: Account = {
  id: 'test-id',
  name: 'CIB Savings',
  type: AccountType.Bank,
  currency: Currency.EGP,
  opening_balance: 5000,
  current_balance: 5000,
  color: '#1B2B4B',
  credit_limit: null,
  revolving_balance: null,
  minimum_payment: null,
  statement_due_day: null,
  interest_tracking: 0,
  apr: null,
  balance_review_required: 0,
  is_deleted: 0,
  is_archived: 0,
  sort_order: 0,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

const baseInput: NewAccountInput = {
  name: 'CIB Savings',
  type: AccountType.Bank,
  currency: Currency.EGP,
  opening_balance: 5000,
  color: '#1B2B4B',
  credit_limit: null,
  revolving_balance: null,
  minimum_payment: null,
  statement_due_day: null,
  interest_tracking: 0,
  apr: null,
  sort_order: 0,
};

function makeRepo(overrides: Partial<IAccountRepository> = {}): IAccountRepository {
  return {
    getAll: jest.fn().mockResolvedValue([]),
    getArchived: jest.fn().mockResolvedValue([]),
    getByIdIncludingArchived: jest.fn().mockResolvedValue(undefined),
    getByIdsIncludingArchived: jest.fn().mockResolvedValue([]),
    add: jest.fn().mockResolvedValue(mockAccount),
    update: jest.fn().mockResolvedValue(undefined),
    archive: jest.fn().mockResolvedValue(undefined),
    unarchive: jest.fn().mockResolvedValue(undefined),
    reorder: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn().mockResolvedValue(undefined),
    adjustBalance: jest.fn().mockResolvedValue(undefined),
    confirmBalanceReviewed: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function expectNoMarkedIds(store: ReturnType<typeof createAccountStore>) {
  expect(store.getState().accountLookupFailedIds).toEqual({});
  expect(store.getState().accountLookupFailedIds).toBe(EMPTY_ACCOUNT_LOOKUP_FAILURES);
}

const flushMicrotasks = () => new Promise<void>((resolve) => setImmediate(resolve));

let consoleErrorSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('accountStore.loadAccountLookup', () => {
  const archivedA: Account = { ...mockAccount, id: 'archived-a', is_archived: 1 };
  const deletedB: Account = { ...mockAccount, id: 'deleted-b', name: '', is_deleted: 1 };

  it('keeps the rows of an earlier load when a later load resolves different ids', async () => {
    const repo = makeRepo({
      getByIdsIncludingArchived: jest
        .fn()
        .mockResolvedValueOnce([archivedA])
        .mockResolvedValueOnce([deletedB]),
    });
    const store = createAccountStore(repo);

    await store.getState().loadAccountLookup([archivedA.id, archivedA.id]);
    await store.getState().loadAccountLookup([deletedB.id]);

    expect(repo.getByIdsIncludingArchived).toHaveBeenNthCalledWith(1, [archivedA.id]);
    expect(repo.getByIdsIncludingArchived).toHaveBeenNthCalledWith(2, [deletedB.id]);
    expect(store.getState().accountLookupById).toEqual({
      [archivedA.id]: archivedA,
      [deletedB.id]: deletedB,
    });
    expect(store.getState().accounts).toBe(EMPTY_ACCOUNTS);
  });

  it('makes no query for ids the active list, the archived list or the cache already hold', async () => {
    const repo = makeRepo({
      getAll: jest.fn().mockResolvedValue([mockAccount]),
      getArchived: jest.fn().mockResolvedValue([archivedA]),
      getByIdsIncludingArchived: jest.fn().mockResolvedValue([deletedB]),
    });
    const store = createAccountStore(repo);
    await store.getState().loadAccounts();
    await store.getState().loadAccountLookup([deletedB.id]);
    const cached = store.getState().accountLookupById;

    await store.getState().loadAccountLookup([mockAccount.id, archivedA.id, deletedB.id]);

    expect(repo.getByIdsIncludingArchived).toHaveBeenCalledTimes(1);
    expect(store.getState().accountLookupById).toBe(cached);
  });

  it('queries nothing and removes nothing when no ids are requested', async () => {
    const repo = makeRepo({
      getByIdsIncludingArchived: jest.fn().mockResolvedValue([deletedB]),
    });
    const store = createAccountStore(repo);
    await store.getState().loadAccountLookup([deletedB.id]);
    const cached = store.getState().accountLookupById;

    await store.getState().loadAccountLookup([]);

    expect(repo.getByIdsIncludingArchived).toHaveBeenCalledTimes(1);
    expect(store.getState().accountLookupById).toBe(cached);
    expect(cached).toEqual({ [deletedB.id]: deletedB });
  });

  it('keeps every row of a lookup that an account reload still in flight overtook', async () => {
    const lookup = deferred<Account[]>();
    const activeList = deferred<Account[]>();
    const repo = makeRepo({
      getAll: jest.fn().mockReturnValueOnce(activeList.promise),
      getByIdsIncludingArchived: jest.fn().mockReturnValueOnce(lookup.promise),
    });
    const store = createAccountStore(repo);

    const request = store.getState().loadAccountLookup([deletedB.id, archivedA.id]);
    const reload = store.getState().loadAccounts();
    lookup.resolve([deletedB, archivedA]);
    await request;

    expect(repo.getByIdsIncludingArchived).toHaveBeenCalledTimes(1);
    expect(store.getState().accountLookupById).toEqual({
      [deletedB.id]: deletedB,
      [archivedA.id]: archivedA,
    });

    activeList.resolve([mockAccount]);
    await reload;
    const known = readAccountsById(store.getState());

    expect(known.get(deletedB.id)).toBe(deletedB);
    expect(known.get(archivedA.id)).toBe(archivedA);
    expect(known.get(mockAccount.id)).toBe(mockAccount);
  });

  it('marks the id when an overtaken lookup fails, and the next ask for it unmarks it and queries', async () => {
    const failure = new Error('lookup failed');
    const lookup = deferred<Account[]>();
    const retryLookup = deferred<Account[]>();
    const repo = makeRepo({
      getByIdsIncludingArchived: jest
        .fn()
        .mockReturnValueOnce(lookup.promise)
        .mockReturnValueOnce(retryLookup.promise),
    });
    const store = createAccountStore(repo);

    const request = store.getState().loadAccountLookup([deletedB.id]);
    await store.getState().loadAccounts();
    lookup.reject(failure);
    await expect(request).rejects.toBe(failure);

    expect(store.getState().accountLookupFailedIds).toEqual({ [deletedB.id]: true });

    const retry = store.getState().loadAccountLookup([deletedB.id]);
    expect(store.getState().accountLookupFailedIds).toEqual({});
    expect(repo.getByIdsIncludingArchived).toHaveBeenNthCalledWith(2, [deletedB.id]);

    retryLookup.resolve([deletedB]);
    await retry;

    expect(store.getState().accountLookupFailedIds).toEqual({});
    expect(store.getState().accountLookupById).toEqual({ [deletedB.id]: deletedB });
  });

  it('keeps a failure of deleted-e marked while a lookup of deleted-b runs and after it lands', async () => {
    const deletedE: Account = { ...mockAccount, id: 'deleted-e', name: '', is_deleted: 1 };
    const lookup = deferred<Account[]>();
    const repo = makeRepo({
      getByIdsIncludingArchived: jest
        .fn()
        .mockRejectedValueOnce(new Error('lookup failed'))
        .mockReturnValueOnce(lookup.promise),
    });
    const store = createAccountStore(repo);
    await expect(store.getState().loadAccountLookup([deletedE.id])).rejects.toThrow();

    const request = store.getState().loadAccountLookup([deletedB.id]);
    expect(store.getState().accountLookupFailedIds).toEqual({ [deletedE.id]: true });
    await store.getState().loadAccounts();
    lookup.resolve([deletedB]);
    await request;

    expect(store.getState().accountLookupById).toEqual({ [deletedB.id]: deletedB });
    expect(store.getState().accountLookupFailedIds).toEqual({ [deletedE.id]: true });
  });

  it('reads an id no row holds once per ask, with no second read on behalf of an overtaken ask', async () => {
    const lookup = deferred<Account[]>();
    const repo = makeRepo({
      getByIdsIncludingArchived: jest
        .fn()
        .mockReturnValueOnce(lookup.promise)
        .mockResolvedValueOnce([]),
    });
    const store = createAccountStore(repo);

    const request = store.getState().loadAccountLookup(['missing-z', deletedB.id]);
    await store.getState().loadAccounts();
    lookup.resolve([deletedB]);
    await request;

    expect(repo.getByIdsIncludingArchived).toHaveBeenCalledTimes(1);
    expect(store.getState().accountLookupById).toEqual({ [deletedB.id]: deletedB });

    await store.getState().loadAccountLookup(['missing-z']);

    expect(repo.getByIdsIncludingArchived).toHaveBeenCalledTimes(2);
    expect(repo.getByIdsIncludingArchived).toHaveBeenNthCalledWith(2, ['missing-z']);
    expectNoMarkedIds(store);
  });

  it.each<[string, (pending: Deferred<Account[]>) => void]>([
    ['fulfils', (pending) => pending.resolve([archivedA])],
    ['rejects', (pending) => pending.reject(new Error('before reset'))],
  ])(
    'a lookup pending across reset that %s writes nothing, while a later lookup a reload overtook still publishes',
    async (_outcome, settle) => {
      const beforeReset = deferred<Account[]>();
      const afterReset = deferred<Account[]>();
      const repo = makeRepo({
        getByIdsIncludingArchived: jest
          .fn()
          .mockReturnValueOnce(beforeReset.promise)
          .mockReturnValueOnce(afterReset.promise),
      });
      const store = createAccountStore(repo);

      const acrossReset = store.getState().loadAccountLookup([archivedA.id]);
      store.getState().reset();
      const request = store.getState().loadAccountLookup([deletedB.id]);
      await store.getState().loadAccounts();
      settle(beforeReset);
      await Promise.allSettled([acrossReset]);

      expect(store.getState().accountLookupById).toBe(EMPTY_ACCOUNT_LOOKUP);
      expectNoMarkedIds(store);

      afterReset.resolve([deletedB]);
      await request;

      expect(store.getState().accountLookupById).toEqual({ [deletedB.id]: deletedB });
      expectNoMarkedIds(store);
    },
  );

  it('a lookup of an id pending across reset that rejects marks nothing, and the later lookup of that id still marks it', async () => {
    const beforeReset = deferred<Account[]>();
    const afterReset = deferred<Account[]>();
    const repo = makeRepo({
      getByIdsIncludingArchived: jest
        .fn()
        .mockReturnValueOnce(beforeReset.promise)
        .mockReturnValueOnce(afterReset.promise),
    });
    const store = createAccountStore(repo);

    const acrossReset = store.getState().loadAccountLookup([deletedB.id]);
    store.getState().reset();
    const request = store.getState().loadAccountLookup([deletedB.id]);
    beforeReset.reject(new Error('before reset'));
    await Promise.allSettled([acrossReset]);

    expectNoMarkedIds(store);

    afterReset.reject(new Error('after reset'));
    await expect(request).rejects.toThrow('after reset');

    expect(store.getState().accountLookupFailedIds).toEqual({ [deletedB.id]: true });
  });

  it('marks the id on a failed lookup and unmarks it when the retry queries', async () => {
    const failure = new Error('lookup failed');
    const retryLookup = deferred<Account[]>();
    const repo = makeRepo({
      getByIdsIncludingArchived: jest
        .fn()
        .mockRejectedValueOnce(failure)
        .mockReturnValueOnce(retryLookup.promise),
    });
    const store = createAccountStore(repo);

    await expect(store.getState().loadAccountLookup([deletedB.id])).rejects.toBe(failure);
    expect(store.getState().accountLookupFailedIds).toEqual({ [deletedB.id]: true });

    const retry = store.getState().loadAccountLookup([deletedB.id]);
    expect(store.getState().accountLookupFailedIds).toEqual({});
    expect(repo.getByIdsIncludingArchived).toHaveBeenCalledTimes(2);

    retryLookup.resolve([deletedB]);
    await retry;

    expect(store.getState().accountLookupFailedIds).toEqual({});
    expect(store.getState().accountLookupById).toEqual({ [deletedB.id]: deletedB });
  });

  it("marks the id again when the retry's lookup fails too", async () => {
    const retryLookup = deferred<Account[]>();
    const repo = makeRepo({
      getByIdsIncludingArchived: jest
        .fn()
        .mockRejectedValueOnce(new Error('lookup failed'))
        .mockReturnValueOnce(retryLookup.promise),
    });
    const store = createAccountStore(repo);
    await expect(store.getState().loadAccountLookup([deletedB.id])).rejects.toThrow();

    const retry = store.getState().loadAccountLookup([deletedB.id]);
    expect(store.getState().accountLookupFailedIds).toEqual({});

    retryLookup.reject(new Error('retry failed'));
    await expect(retry).rejects.toThrow('retry failed');

    expect(store.getState().accountLookupFailedIds).toEqual({ [deletedB.id]: true });
  });

  it('takes only its own ids out of the record when a lookup starts, synchronously', async () => {
    const deletedE: Account = { ...mockAccount, id: 'deleted-e', name: '', is_deleted: 1 };
    const failure = new Error('lookup failed');
    const lookupE = deferred<Account[]>();
    const repo = makeRepo({
      getByIdsIncludingArchived: jest
        .fn()
        .mockRejectedValueOnce(failure)
        .mockReturnValueOnce(lookupE.promise),
    });
    const store = createAccountStore(repo);
    await expect(store.getState().loadAccountLookup([deletedB.id, deletedE.id])).rejects.toBe(
      failure,
    );
    expect(store.getState().accountLookupFailedIds).toEqual({
      [deletedB.id]: true,
      [deletedE.id]: true,
    });

    const request = store.getState().loadAccountLookup([deletedE.id]);

    expect(repo.getByIdsIncludingArchived).toHaveBeenNthCalledWith(2, [deletedE.id]);
    expect(store.getState().accountLookupFailedIds).toEqual({ [deletedB.id]: true });

    lookupE.resolve([deletedE]);
    await request;

    expect(store.getState().accountLookupFailedIds).toEqual({ [deletedB.id]: true });
  });

  it('marks nothing when an older lookup of an id rejects after a newer lookup of it started', async () => {
    const older = deferred<Account[]>();
    const newer = deferred<Account[]>();
    const repo = makeRepo({
      getByIdsIncludingArchived: jest
        .fn()
        .mockReturnValueOnce(older.promise)
        .mockReturnValueOnce(newer.promise),
    });
    const store = createAccountStore(repo);

    const olderRequest = store.getState().loadAccountLookup([deletedB.id]);
    const newerRequest = store.getState().loadAccountLookup([deletedB.id]);
    expect(repo.getByIdsIncludingArchived).toHaveBeenCalledTimes(2);

    older.reject(new Error('older failed'));
    await expect(olderRequest).rejects.toThrow('older failed');

    expectNoMarkedIds(store);

    newer.resolve([deletedB]);
    await newerRequest;

    expectNoMarkedIds(store);
  });

  it.each<[string, (pending: Deferred<Account[]>) => void]>([
    ['resolves', (pending) => pending.resolve([])],
    ['rejects', (pending) => pending.reject(new Error('older failed'))],
  ])(
    'an older lookup of an id that %s after a newer lookup of it started leaves the id marked when the newer one rejects',
    async (_outcome, settle) => {
      const older = deferred<Account[]>();
      const newer = deferred<Account[]>();
      const repo = makeRepo({
        getByIdsIncludingArchived: jest
          .fn()
          .mockReturnValueOnce(older.promise)
          .mockReturnValueOnce(newer.promise),
      });
      const store = createAccountStore(repo);

      const olderRequest = store.getState().loadAccountLookup([deletedB.id]);
      const newerRequest = store.getState().loadAccountLookup([deletedB.id]);
      settle(older);
      await Promise.allSettled([olderRequest]);
      newer.reject(new Error('newer failed'));
      await expect(newerRequest).rejects.toThrow('newer failed');

      expect(store.getState().accountLookupFailedIds).toEqual({ [deletedB.id]: true });
    },
  );

  it('reads no failure for a marked id the lists have resolved since, and queries only the id still missing', async () => {
    const repo = makeRepo({
      getArchived: jest.fn().mockResolvedValue([archivedA]),
      getByIdsIncludingArchived: jest
        .fn()
        .mockRejectedValueOnce(new Error('lookup failed'))
        .mockResolvedValueOnce([deletedB]),
    });
    const store = createAccountStore(repo);
    await expect(store.getState().loadAccountLookup([archivedA.id, deletedB.id])).rejects.toThrow();
    await store.getState().loadAccounts();
    const readOf = () => ({
      accountsById: readAccountsById(store.getState()),
      lookupFailedIds: store.getState().accountLookupFailedIds,
    });

    const retry = store.getState().loadAccountLookup([archivedA.id, deletedB.id]);
    expect(repo.getByIdsIncludingArchived).toHaveBeenNthCalledWith(2, [deletedB.id]);
    expect(lookupLeavesUnresolved(readOf(), [archivedA.id, deletedB.id])).toBe(false);
    await retry;

    expect(lookupLeavesUnresolved(readOf(), [archivedA.id, deletedB.id])).toBe(false);
  });

  it('forgets the marked ids on reset', async () => {
    const deletedE: Account = { ...mockAccount, id: 'deleted-e', name: '', is_deleted: 1 };
    const repo = makeRepo({
      getByIdsIncludingArchived: jest
        .fn()
        .mockRejectedValueOnce(new Error('before reset'))
        .mockRejectedValueOnce(new Error('after reset'))
        .mockResolvedValueOnce([deletedE]),
    });
    const store = createAccountStore(repo);
    await expect(store.getState().loadAccountLookup([deletedB.id])).rejects.toThrow();
    store.getState().reset();
    expectNoMarkedIds(store);
    await expect(store.getState().loadAccountLookup([deletedE.id])).rejects.toThrow();
    expect(store.getState().accountLookupFailedIds).toEqual({ [deletedE.id]: true });

    await store.getState().loadAccountLookup([deletedE.id]);

    expect(store.getState().accountLookupFailedIds).toEqual({});
  });

  it('leaves the record as it is on a load that queries nothing', async () => {
    const repo = makeRepo({
      getAll: jest.fn().mockResolvedValue([mockAccount]),
      getByIdsIncludingArchived: jest.fn().mockRejectedValueOnce(new Error('lookup failed')),
    });
    const store = createAccountStore(repo);
    await store.getState().loadAccounts();
    await expect(store.getState().loadAccountLookup([deletedB.id])).rejects.toThrow();
    const marked = store.getState().accountLookupFailedIds;
    expect(marked).toEqual({ [deletedB.id]: true });

    await store.getState().loadAccountLookup([mockAccount.id]);
    await store.getState().loadAccountLookup([]);

    expect(repo.getByIdsIncludingArchived).toHaveBeenCalledTimes(1);
    expect(store.getState().accountLookupFailedIds).toBe(marked);
  });
});

afterEach(() => {
  consoleErrorSpy.mockRestore();
});

describe('accountStore.loadAccounts', () => {
  it('starts with an empty account list', () => {
    const repo = makeRepo();
    const store = createAccountStore(repo);

    expect(store.getState().accounts).toBe(EMPTY_ACCOUNTS);
    expect(store.getState().archivedAccounts).toBe(EMPTY_ACCOUNTS);
    expect(store.getState().accountLookupById).toBe(EMPTY_ACCOUNT_LOOKUP);
    expectNoMarkedIds(store);
    expect(store.getState().archivedCount).toBe(0);
    expect(store.getState().hasLoaded).toBe(false);
    expect(store.getState().loadError).toBe(false);
  });

  it('publishes the archived list alongside the active one, in one pass', async () => {
    const archived: Account = { ...mockAccount, id: 'archived', is_archived: 1 };
    const repo = makeRepo({
      getAll: jest.fn().mockResolvedValue([mockAccount]),
      getArchived: jest.fn().mockResolvedValue([archived]),
    });
    const store = createAccountStore(repo);

    await store.getState().loadAccounts();

    expect(repo.getArchived).toHaveBeenCalledTimes(1);
    expect(store.getState().archivedAccounts).toEqual([archived]);
    expect(store.getState().accounts).toEqual([mockAccount]);
  });

  it('sets loadError and keeps every slot when the archived list rejects', async () => {
    const repo = makeRepo({
      getAll: jest.fn().mockResolvedValue([mockAccount]),
      getArchived: jest.fn().mockRejectedValue(new Error('archived list failed')),
    });
    const store = createAccountStore(repo);

    await expect(store.getState().loadAccounts()).rejects.toThrow('archived list failed');

    expect(store.getState().loadError).toBe(true);
    expect(store.getState().accounts).toBe(EMPTY_ACCOUNTS);
    expect(store.getState().archivedAccounts).toBe(EMPTY_ACCOUNTS);
    expect(store.getState().archivedCount).toBe(0);
    expect(store.getState().hasLoaded).toBe(false);
  });

  it('publishes the archived count as the length of the archived list', async () => {
    const repo = makeRepo({
      getAll: jest.fn().mockResolvedValue([mockAccount]),
      getArchived: jest.fn().mockResolvedValue([
        { ...mockAccount, id: 'archived-1', is_archived: 1 },
        { ...mockAccount, id: 'archived-2', is_archived: 1 },
      ]),
    });
    const store = createAccountStore(repo);

    await store.getState().loadAccounts();

    expect(repo.getArchived).toHaveBeenCalledTimes(1);
    expect(store.getState().archivedCount).toBe(2);
  });

  it('calls repo.getAll and sets accounts in state', async () => {
    const repo = makeRepo({ getAll: jest.fn().mockResolvedValue([mockAccount]) });
    const store = createAccountStore(repo);
    await store.getState().loadAccounts();
    expect(repo.getAll).toHaveBeenCalledTimes(1);
    expect(store.getState().accounts).toEqual([mockAccount]);
    expect(store.getState().hasLoaded).toBe(true);
  });

  it('propagates errors thrown by repo.getAll', async () => {
    const repo = makeRepo({ getAll: jest.fn().mockRejectedValue(new Error('db error')) });
    const store = createAccountStore(repo);
    await expect(store.getState().loadAccounts()).rejects.toThrow('db error');
    expect(store.getState().loadError).toBe(true);
  });

  it('clears a previous load error when retry succeeds', async () => {
    const repo = makeRepo({
      getAll: jest
        .fn()
        .mockRejectedValueOnce(new Error('db error'))
        .mockResolvedValueOnce([mockAccount]),
    });
    const store = createAccountStore(repo);

    await expect(store.getState().loadAccounts()).rejects.toThrow('db error');
    await store.getState().loadAccounts();

    expect(store.getState()).toMatchObject({
      accounts: [mockAccount],
      hasLoaded: true,
      loadError: false,
    });
  });

  it('keeps loadError up while the reload after a failure is in flight', async () => {
    const secondLoad = deferred<Account[]>();
    const repo = makeRepo({
      getAll: jest
        .fn()
        .mockRejectedValueOnce(new Error('db error'))
        .mockReturnValueOnce(secondLoad.promise),
    });
    const store = createAccountStore(repo);

    await expect(store.getState().loadAccounts()).rejects.toThrow('db error');
    const retry = store.getState().loadAccounts();
    expect(store.getState().loadError).toBe(true);

    secondLoad.resolve([mockAccount]);
    await retry;

    expect(store.getState()).toMatchObject({
      accounts: [mockAccount],
      hasLoaded: true,
      loadError: false,
    });
  });

  it('a failed reload keeps the rows already loaded', async () => {
    const repo = makeRepo({
      getAll: jest
        .fn()
        .mockResolvedValueOnce([mockAccount])
        .mockRejectedValueOnce(new Error('db error')),
    });
    const store = createAccountStore(repo);

    await store.getState().loadAccounts();
    await expect(store.getState().loadAccounts()).rejects.toThrow('db error');

    expect(store.getState()).toMatchObject({
      accounts: [mockAccount],
      hasLoaded: true,
      loadError: true,
    });
    expect(repo.getAll).toHaveBeenCalledTimes(2);
    expect(repo.add).not.toHaveBeenCalled();
    expect(repo.update).not.toHaveBeenCalled();
    expect(repo.adjustBalance).not.toHaveBeenCalled();
  });

  it('does not let an older load overwrite a newer load result', async () => {
    const firstLoad = deferred<Account[]>();
    const secondLoad = deferred<Account[]>();
    const repo = makeRepo({
      getAll: jest
        .fn()
        .mockReturnValueOnce(firstLoad.promise)
        .mockReturnValueOnce(secondLoad.promise),
    });
    const store = createAccountStore(repo);

    const firstRequest = store.getState().loadAccounts();
    const secondRequest = store.getState().loadAccounts();

    const newerAccount = { ...mockAccount, id: 'newer' };
    secondLoad.resolve([newerAccount]);
    await secondRequest;
    expect(store.getState().accounts).toEqual([newerAccount]);
    expect(store.getState().hasLoaded).toBe(true);

    const olderAccount = { ...mockAccount, id: 'older' };
    firstLoad.resolve([olderAccount]);
    await firstRequest;

    expect(store.getState().accounts).toEqual([newerAccount]);
  });

  it('does not let an older load publish its archived list or count either', async () => {
    const firstLoad = deferred<Account[]>();
    const secondLoad = deferred<Account[]>();
    const stale: Account = { ...mockAccount, id: 'stale-archived', is_archived: 1 };
    const staler: Account = { ...mockAccount, id: 'staler-archived', is_archived: 1 };
    const fresh: Account = { ...mockAccount, id: 'fresh-archived', is_archived: 1 };
    const repo = makeRepo({
      getAll: jest
        .fn()
        .mockReturnValueOnce(firstLoad.promise)
        .mockReturnValueOnce(secondLoad.promise),
      getArchived: jest.fn().mockResolvedValueOnce([stale, staler]).mockResolvedValueOnce([fresh]),
    });
    const store = createAccountStore(repo);

    const firstRequest = store.getState().loadAccounts();
    const secondRequest = store.getState().loadAccounts();

    secondLoad.resolve([]);
    await secondRequest;
    expect(store.getState().archivedAccounts).toEqual([fresh]);
    expect(store.getState().archivedCount).toBe(1);

    firstLoad.resolve([mockAccount]);
    await firstRequest;

    expect(store.getState().archivedAccounts).toEqual([fresh]);
    expect(store.getState().archivedCount).toBe(1);
  });
});

describe('accountStore.addAccount', () => {
  it('delegates to repo.add with the provided input', async () => {
    const repo = makeRepo();
    const store = createAccountStore(repo);
    const result = await store.getState().addAccount(baseInput);
    expect(repo.add).toHaveBeenCalledWith(baseInput);
    expect(result).toEqual(mockAccount);
  });

  it('reloads accounts state after adding', async () => {
    const repo = makeRepo({ getAll: jest.fn().mockResolvedValue([mockAccount]) });
    const store = createAccountStore(repo);
    await store.getState().addAccount(baseInput);
    expect(repo.getAll).toHaveBeenCalledTimes(1);
    expect(store.getState().accounts).toEqual([mockAccount]);
    expect(store.getState().hasLoaded).toBe(true);
  });

  it('propagates errors thrown by repo.add', async () => {
    const repo = makeRepo({ add: jest.fn().mockRejectedValue(new Error('insert failed')) });
    const store = createAccountStore(repo);
    await expect(store.getState().addAccount(baseInput)).rejects.toThrow('insert failed');
    expect(repo.getAll).not.toHaveBeenCalled();
  });

  it('resolves when the write lands and only the reload after it fails', async () => {
    const repo = makeRepo({ getAll: jest.fn().mockRejectedValue(new Error('reload failed')) });
    const store = createAccountStore(repo);

    await expect(store.getState().addAccount(baseInput)).resolves.toEqual(mockAccount);

    expect(repo.add).toHaveBeenCalledWith(baseInput);
    expect(store.getState().loadError).toBe(true);
  });
});

describe('accountStore.updateAccount', () => {
  const change: UpdateAccountInput = {
    name: 'New Name',
    color: '#C9973A',
    credit_limit: 7000,
    minimum_payment: 700,
    statement_due_day: 20,
    interest_tracking: 1,
    apr: 24.99,
  };

  it('delegates to repo.update with id and exactly the seven-field payload', async () => {
    const repo = makeRepo();
    const store = createAccountStore(repo);
    await store.getState().updateAccount('test-id', change);
    expect(jest.mocked(repo.update).mock.calls).toEqual([['test-id', change]]);
  });

  it('reloads accounts after updating', async () => {
    const repo = makeRepo({ getAll: jest.fn().mockResolvedValue([mockAccount]) });
    const store = createAccountStore(repo);
    await store.getState().updateAccount('test-id', { ...change, color: null });
    expect(repo.getAll).toHaveBeenCalledTimes(1);
    expect(store.getState().accounts).toEqual([mockAccount]);
  });

  it('propagates errors from repo.update', async () => {
    const repo = makeRepo({ update: jest.fn().mockRejectedValue(new Error('update failed')) });
    const store = createAccountStore(repo);
    await expect(
      store.getState().updateAccount('test-id', { ...change, name: 'x', color: null }),
    ).rejects.toThrow('update failed');
    expect(repo.getAll).not.toHaveBeenCalled();
  });

  it('resolves when the write lands and only the reload after it fails', async () => {
    const repo = makeRepo({ getAll: jest.fn().mockRejectedValue(new Error('reload failed')) });
    const store = createAccountStore(repo);

    await expect(
      store.getState().updateAccount('test-id', { ...change, color: null }),
    ).resolves.toBeUndefined();

    expect(repo.update).toHaveBeenCalledWith('test-id', { ...change, color: null });
    expect(store.getState().loadError).toBe(true);
  });
});

describe('accountStore.archiveAccount', () => {
  it('delegates to repo.archive with the account id', async () => {
    const repo = makeRepo();
    const store = createAccountStore(repo);
    await store.getState().archiveAccount('test-id');
    expect(repo.archive).toHaveBeenCalledWith('test-id');
  });

  it('reloads accounts after archiving', async () => {
    const repo = makeRepo({ getAll: jest.fn().mockResolvedValue([]) });
    const store = createAccountStore(repo);
    await store.getState().archiveAccount('test-id');
    expect(repo.getAll).toHaveBeenCalledTimes(1);
  });

  it('publishes the archived count the post-archive reload returns', async () => {
    const repo = makeRepo({
      getAll: jest.fn().mockResolvedValueOnce([mockAccount]).mockResolvedValueOnce([]),
      getArchived: jest
        .fn()
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ ...mockAccount, is_archived: 1 }]),
    });
    const store = createAccountStore(repo);
    await store.getState().loadAccounts();
    expect(store.getState().archivedCount).toBe(0);

    await store.getState().archiveAccount('test-id');

    expect(store.getState().accounts).toEqual([]);
    expect(store.getState().archivedCount).toBe(1);
  });

  it('propagates errors from repo.archive', async () => {
    const repo = makeRepo({ archive: jest.fn().mockRejectedValue(new Error('archive failed')) });
    const store = createAccountStore(repo);
    await expect(store.getState().archiveAccount('test-id')).rejects.toThrow('archive failed');
  });

  it('resolves when the write lands and only the reload after it fails', async () => {
    const repo = makeRepo({ getAll: jest.fn().mockRejectedValue(new Error('reload failed')) });
    const store = createAccountStore(repo);

    await expect(store.getState().archiveAccount('test-id')).resolves.toBeUndefined();

    expect(repo.archive).toHaveBeenCalledWith('test-id');
    expect(store.getState().loadError).toBe(true);
  });
});

describe('accountStore.unarchiveAccount', () => {
  it('delegates to repo.unarchive and republishes all three slots', async () => {
    const archived: Account = { ...mockAccount, id: 'archived', is_archived: 1 };
    const repo = makeRepo({
      getAll: jest.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([mockAccount]),
      getArchived: jest.fn().mockResolvedValueOnce([archived]).mockResolvedValueOnce([]),
    });
    const store = createAccountStore(repo);
    await store.getState().loadAccounts();
    expect(store.getState().archivedAccounts).toEqual([archived]);

    await store.getState().unarchiveAccount('archived');

    expect(repo.unarchive).toHaveBeenCalledWith('archived');
    expect(store.getState().accounts).toEqual([mockAccount]);
    expect(store.getState().archivedAccounts).toEqual([]);
    expect(store.getState().archivedCount).toBe(0);
  });

  it('rejects with the repository error and leaves every loaded slot alone', async () => {
    const archived: Account = { ...mockAccount, id: 'archived', is_archived: 1 };
    const failure = new Error('unarchive failed');
    const repo = makeRepo({
      getAll: jest.fn().mockResolvedValue([mockAccount]),
      getArchived: jest.fn().mockResolvedValue([archived]),
      unarchive: jest.fn().mockRejectedValue(failure),
    });
    const store = createAccountStore(repo);
    await store.getState().loadAccounts();

    await expect(store.getState().unarchiveAccount('archived')).rejects.toBe(failure);

    expect(repo.getAll).toHaveBeenCalledTimes(1);
    expect(repo.getArchived).toHaveBeenCalledTimes(1);
    expect(store.getState()).toMatchObject({
      accounts: [mockAccount],
      archivedAccounts: [archived],
      archivedCount: 1,
      loadError: false,
    });
  });

  it('resolves when the write lands and only the reload after it fails', async () => {
    const archived: Account = { ...mockAccount, id: 'archived', is_archived: 1 };
    const repo = makeRepo({
      getAll: jest.fn().mockResolvedValueOnce([]).mockRejectedValueOnce(new Error('reload failed')),
      getArchived: jest.fn().mockResolvedValue([archived]),
    });
    const store = createAccountStore(repo);
    await store.getState().loadAccounts();

    await expect(store.getState().unarchiveAccount('archived')).resolves.toBeUndefined();

    expect(repo.unarchive).toHaveBeenCalledWith('archived');
    expect(store.getState().loadError).toBe(true);
    expect(store.getState().archivedAccounts).toEqual([archived]);
  });
});

describe('accountStore.reorderAccounts', () => {
  const first: Account = { ...mockAccount, id: 'first', name: 'First', sort_order: 0 };
  const second: Account = { ...mockAccount, id: 'second', name: 'Second', sort_order: 1 };
  const third: Account = { ...mockAccount, id: 'third', name: 'Third', sort_order: 2 };

  it('delegates to repo.reorder with the ids and publishes the list the reload reads', async () => {
    const reordered = [
      { ...second, sort_order: 0 },
      { ...first, sort_order: 1 },
    ];
    const repo = makeRepo({
      getAll: jest.fn().mockResolvedValueOnce([first, second]).mockResolvedValueOnce(reordered),
    });
    const store = createAccountStore(repo);
    await store.getState().loadAccounts();

    await expect(store.getState().reorderAccounts(['second', 'first'])).resolves.toBeUndefined();

    expect(repo.reorder).toHaveBeenCalledWith(['second', 'first']);
    expect(repo.getAll).toHaveBeenCalledTimes(2);
    expect(store.getState().accounts).toEqual(reordered);
    expect(store.getState().loadError).toBe(false);
  });

  it('rejects with the repository error after re-reading the saved order', async () => {
    const failure = new Error('reorder refused');
    const saved = [first, second, third];
    const repo = makeRepo({
      getAll: jest.fn().mockResolvedValueOnce([first, second]).mockResolvedValueOnce(saved),
      reorder: jest.fn().mockRejectedValue(failure),
    });
    const store = createAccountStore(repo);
    await store.getState().loadAccounts();

    await expect(store.getState().reorderAccounts(['second', 'first'])).rejects.toBe(failure);

    expect(repo.getAll).toHaveBeenCalledTimes(2);
    expect(store.getState().accounts).toEqual(saved);
    expect(store.getState().loadError).toBe(false);
  });

  it('resolves when the write lands and only the reload after it fails', async () => {
    const repo = makeRepo({
      getAll: jest
        .fn()
        .mockResolvedValueOnce([first, second])
        .mockRejectedValueOnce(new Error('reload failed')),
    });
    const store = createAccountStore(repo);
    await store.getState().loadAccounts();

    await expect(store.getState().reorderAccounts(['second', 'first'])).resolves.toBeUndefined();

    expect(repo.reorder).toHaveBeenCalledWith(['second', 'first']);
    expect(store.getState().loadError).toBe(true);
  });

  it('rejects with the write error, not the reload error, when both fail', async () => {
    const writeFailure = new Error('reorder failed');
    const repo = makeRepo({
      getAll: jest
        .fn()
        .mockResolvedValueOnce([first, second])
        .mockRejectedValueOnce(new Error('reload failed')),
      reorder: jest.fn().mockRejectedValue(writeFailure),
    });
    const store = createAccountStore(repo);
    await store.getState().loadAccounts();

    await expect(store.getState().reorderAccounts(['second', 'first'])).rejects.toBe(writeFailure);

    expect(repo.getAll).toHaveBeenCalledTimes(2);
    expect(store.getState().loadError).toBe(true);
  });
});

function itAnnouncesTheCommitmentWrite(
  write: (store: ReturnType<typeof createAccountStore>) => Promise<void>,
) {
  it('announces the commitment write once, before the reload', async () => {
    const announce = jest.fn();
    const repo = makeRepo();

    await write(createAccountStore(repo, announce));

    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce.mock.invocationCallOrder[0]).toBeLessThan(
      jest.mocked(repo.getAll).mock.invocationCallOrder[0],
    );
  });

  it('announces nothing for a rejected write, and once for the write that lands', async () => {
    const failure = new Error('delete failed');
    const announce = jest.fn();
    const repo = makeRepo({
      delete: jest.fn().mockRejectedValueOnce(failure).mockResolvedValue(undefined),
    });
    const store = createAccountStore(repo, announce);

    await expect(write(store)).rejects.toBe(failure);
    expect(announce).not.toHaveBeenCalled();

    await write(store);
    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('announces once when only the reload after the write fails', async () => {
    const announce = jest.fn();
    const repo = makeRepo({ getAll: jest.fn().mockRejectedValue(new Error('reload failed')) });

    await expect(write(createAccountStore(repo, announce))).resolves.toBeUndefined();

    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('raises the commitment store generation by default', async () => {
    const before = useCommitmentStore.getState().generation;

    await write(createAccountStore(makeRepo()));

    expect(useCommitmentStore.getState().generation).toBe(before + 1);
  });
}

describe('accountStore.deleteAccount', () => {
  const deletedRow: Account = { ...mockAccount, is_archived: 1, is_deleted: 1, name: '' };

  itAnnouncesTheCommitmentWrite((store) => store.getState().deleteAccount('test-id'));

  it('delegates to repo.delete with the account id', async () => {
    const repo = makeRepo();
    const store = createAccountStore(repo);
    await store.getState().deleteAccount('test-id');
    expect(repo.delete).toHaveBeenCalledWith('test-id');
  });

  it('reloads both lists once after deleting', async () => {
    const repo = makeRepo();
    const store = createAccountStore(repo);
    await store.getState().deleteAccount('test-id');
    expect(repo.getAll).toHaveBeenCalledTimes(1);
    expect(repo.getArchived).toHaveBeenCalledTimes(1);
  });

  it('propagates a failed delete and reads nothing after it', async () => {
    const failure = new Error('delete failed');
    const repo = makeRepo({ delete: jest.fn().mockRejectedValue(failure) });
    const store = createAccountStore(repo);

    await expect(store.getState().deleteAccount('test-id')).rejects.toBe(failure);

    expect(repo.getAll).not.toHaveBeenCalled();
    expect(repo.getByIdsIncludingArchived).not.toHaveBeenCalled();
  });

  it('resolves when the write lands and only the reload after it fails', async () => {
    const repo = makeRepo({ getAll: jest.fn().mockRejectedValue(new Error('reload failed')) });
    const store = createAccountStore(repo);

    await expect(store.getState().deleteAccount('test-id')).resolves.toBeUndefined();

    expect(repo.delete).toHaveBeenCalledWith('test-id');
    expect(store.getState().loadError).toBe(true);
  });

  it('publishes the deleted row to the lookup, so a mounted list reads Deleted Account', async () => {
    const repo = makeRepo({
      getByIdsIncludingArchived: jest.fn().mockResolvedValue([deletedRow]),
    });
    const store = createAccountStore(repo);

    await store.getState().deleteAccount('test-id');

    expect(repo.getByIdsIncludingArchived).toHaveBeenCalledWith(['test-id']);
    expect(store.getState().accountLookupById['test-id']?.is_deleted).toBe(1);
  });

  it('leaves the deleted id marked when the follow-up lookup rejects', async () => {
    const repo = makeRepo({
      getByIdsIncludingArchived: jest.fn().mockRejectedValue(new Error('lookup failed')),
    });
    const store = createAccountStore(repo);

    await expect(store.getState().deleteAccount('test-id')).resolves.toBeUndefined();

    expect(repo.getByIdsIncludingArchived).toHaveBeenCalledWith(['test-id']);
    expect(store.getState().accountLookupFailedIds).toEqual({ 'test-id': true });
  });

  it('drops a cached copy before the lookup, so the pre-delete row does not stay known', async () => {
    const repo = makeRepo({
      getByIdsIncludingArchived: jest
        .fn()
        .mockResolvedValueOnce([mockAccount])
        .mockResolvedValueOnce([deletedRow]),
    });
    const store = createAccountStore(repo);
    await store.getState().loadAccountLookup(['test-id']);
    expect(store.getState().accountLookupById['test-id']?.is_deleted).toBe(0);

    await store.getState().deleteAccount('test-id');

    expect(repo.getByIdsIncludingArchived).toHaveBeenCalledTimes(2);
    expect(repo.getByIdsIncludingArchived).toHaveBeenLastCalledWith(['test-id']);
    expect(store.getState().accountLookupById['test-id']?.is_deleted).toBe(1);
  });

  const LANDING_ORDERS = [
    'before the delete write lands',
    'after the write, while the reload is in flight',
    'after the delete read lands',
  ] as const;

  it.each(LANDING_ORDERS)(
    'a pending lookup whose archived copy lands %s ends on the deleted row and keeps its other row',
    async (order) => {
      const otherArchived: Account = { ...mockAccount, id: 'other-archived', is_archived: 1 };
      const copyBeforeDelete: Account = { ...mockAccount, is_archived: 1 };
      const pendingLookup = deferred<Account[]>();
      const write = deferred<void>();
      const reloadList = deferred<Account[]>();
      const deleteRead = deferred<Account[]>();
      const repo = makeRepo({
        getAll: jest.fn().mockReturnValueOnce(reloadList.promise),
        delete: jest.fn().mockReturnValueOnce(write.promise),
        getByIdsIncludingArchived: jest
          .fn()
          .mockReturnValueOnce(pendingLookup.promise)
          .mockReturnValueOnce(deleteRead.promise),
      });
      const store = createAccountStore(repo);

      const lookup = store.getState().loadAccountLookup([mockAccount.id, otherArchived.id]);
      const landCopy = async () => {
        pendingLookup.resolve([copyBeforeDelete, otherArchived]);
        await lookup;
      };
      const deletion = store.getState().deleteAccount(mockAccount.id);
      if (order === LANDING_ORDERS[0]) await landCopy();
      write.resolve();
      await flushMicrotasks();
      expect(repo.getAll).toHaveBeenCalledTimes(1);
      if (order === LANDING_ORDERS[1]) await landCopy();
      reloadList.resolve([]);
      await flushMicrotasks();
      expect(repo.getByIdsIncludingArchived).toHaveBeenCalledTimes(2);
      expect(repo.getByIdsIncludingArchived).toHaveBeenLastCalledWith([mockAccount.id]);
      deleteRead.resolve([deletedRow]);
      await deletion;
      if (order === LANDING_ORDERS[2]) await landCopy();

      expect(store.getState().accountLookupById[mockAccount.id]).toMatchObject({
        is_deleted: 1,
        name: '',
      });
      expect(store.getState().accountLookupById[otherArchived.id]).toBe(otherArchived);
    },
  );

  it("publishes the deleted row when an account reload overtakes the delete's own read", async () => {
    const deleteRead = deferred<Account[]>();
    const repo = makeRepo({
      getByIdsIncludingArchived: jest.fn().mockReturnValueOnce(deleteRead.promise),
    });
    const store = createAccountStore(repo);

    const deletion = store.getState().deleteAccount(mockAccount.id);
    await flushMicrotasks();
    expect(repo.getByIdsIncludingArchived).toHaveBeenCalledWith([mockAccount.id]);
    await store.getState().loadAccounts();
    deleteRead.resolve([deletedRow]);
    await deletion;

    expect(store.getState().accountLookupById[mockAccount.id]).toMatchObject({
      is_deleted: 1,
      name: '',
    });
  });
});

describe('accountStore.deleteAccountMovingCommitments', () => {
  const deletedRow: Account = { ...mockAccount, is_archived: 1, is_deleted: 1, name: '' };

  itAnnouncesTheCommitmentWrite((store) =>
    store.getState().deleteAccountMovingCommitments('test-id', 'replacement-id'),
  );

  it('delegates to repo.delete with the account id and the replacement id', async () => {
    const repo = makeRepo();
    const store = createAccountStore(repo);
    await store.getState().deleteAccountMovingCommitments('test-id', 'replacement-id');
    expect(repo.delete).toHaveBeenCalledWith('test-id', 'replacement-id');
  });

  it('reloads both lists once after the move and delete', async () => {
    const repo = makeRepo();
    const store = createAccountStore(repo);
    await store.getState().deleteAccountMovingCommitments('test-id', 'replacement-id');
    expect(repo.getAll).toHaveBeenCalledTimes(1);
    expect(repo.getArchived).toHaveBeenCalledTimes(1);
  });

  it('propagates a failed write and reads nothing after it', async () => {
    const failure = new Error('move failed');
    const repo = makeRepo({ delete: jest.fn().mockRejectedValue(failure) });
    const store = createAccountStore(repo);

    await expect(
      store.getState().deleteAccountMovingCommitments('test-id', 'replacement-id'),
    ).rejects.toBe(failure);

    expect(repo.getAll).not.toHaveBeenCalled();
    expect(repo.getByIdsIncludingArchived).not.toHaveBeenCalled();
  });

  it('publishes the deleted row to the lookup', async () => {
    const repo = makeRepo({
      getByIdsIncludingArchived: jest.fn().mockResolvedValue([deletedRow]),
    });
    const store = createAccountStore(repo);

    await store.getState().deleteAccountMovingCommitments('test-id', 'replacement-id');

    expect(repo.getByIdsIncludingArchived).toHaveBeenCalledWith(['test-id']);
    expect(store.getState().accountLookupById['test-id']?.is_deleted).toBe(1);
  });
});

describe('accountStore.adjustBalance', () => {
  it('delegates to repo.adjustBalance with id and balance', async () => {
    const repo = makeRepo();
    const store = createAccountStore(repo);
    await store.getState().adjustBalance('test-id', 9999);
    expect(repo.adjustBalance).toHaveBeenCalledWith('test-id', 9999);
  });

  it('reloads accounts after adjusting', async () => {
    const repo = makeRepo({ getAll: jest.fn().mockResolvedValue([mockAccount]) });
    const store = createAccountStore(repo);
    await store.getState().adjustBalance('test-id', 9999);
    expect(repo.getAll).toHaveBeenCalledTimes(1);
  });

  it('propagates errors from repo.adjustBalance', async () => {
    const repo = makeRepo({
      adjustBalance: jest.fn().mockRejectedValue(new Error('db error')),
    });
    const store = createAccountStore(repo);
    await expect(store.getState().adjustBalance('test-id', 0)).rejects.toThrow('db error');
    expect(repo.getAll).not.toHaveBeenCalled();
  });

  it('resolves when the write lands and only the reload after it fails', async () => {
    const repo = makeRepo({ getAll: jest.fn().mockRejectedValue(new Error('reload failed')) });
    const store = createAccountStore(repo);

    await expect(store.getState().adjustBalance('test-id', 9999)).resolves.toBeUndefined();

    expect(repo.adjustBalance).toHaveBeenCalledWith('test-id', 9999);
    expect(store.getState().loadError).toBe(true);
  });
});

describe('accountStore.confirmBalanceReviewed', () => {
  it('delegates to the repository and reloads accounts', async () => {
    const repo = makeRepo({ getAll: jest.fn().mockResolvedValue([mockAccount]) });
    const store = createAccountStore(repo);

    await store.getState().confirmBalanceReviewed('test-id');

    expect(repo.confirmBalanceReviewed).toHaveBeenCalledWith('test-id');
    expect(repo.getAll).toHaveBeenCalledTimes(1);
  });

  it('keeps the current state and propagates repository failures', async () => {
    const repo = makeRepo({
      confirmBalanceReviewed: jest.fn().mockRejectedValue(new Error('db error')),
    });
    const store = createAccountStore(repo);

    await expect(store.getState().confirmBalanceReviewed('test-id')).rejects.toThrow('db error');
    expect(repo.getAll).not.toHaveBeenCalled();
  });

  it('resolves when the write lands and only the reload after it fails', async () => {
    const repo = makeRepo({ getAll: jest.fn().mockRejectedValue(new Error('reload failed')) });
    const store = createAccountStore(repo);

    await expect(store.getState().confirmBalanceReviewed('test-id')).resolves.toBeUndefined();

    expect(repo.confirmBalanceReviewed).toHaveBeenCalledWith('test-id');
    expect(store.getState().loadError).toBe(true);
  });
});

describe('accountStore.reset', () => {
  it('restores the empty account lists and a zero archived count', async () => {
    const repo = makeRepo({
      getAll: jest.fn().mockResolvedValue([{ ...mockAccount, id: 'a1' }]),
      getArchived: jest.fn().mockResolvedValue([{ ...mockAccount, id: 'a2', is_archived: 1 }]),
    });
    const store = createAccountStore(repo);
    await store.getState().loadAccounts();
    expect(store.getState().accounts).toHaveLength(1);
    expect(store.getState().archivedAccounts).toHaveLength(1);
    expect(store.getState().archivedCount).toBe(1);
    expect(store.getState().hasLoaded).toBe(true);

    store.getState().reset();

    expect(store.getState().accounts).toBe(EMPTY_ACCOUNTS);
    expect(store.getState().archivedAccounts).toBe(EMPTY_ACCOUNTS);
    expect(store.getState().archivedCount).toBe(0);
    expect(store.getState().hasLoaded).toBe(false);
  });

  it('empties the lookup cache and the failed-lookup record', async () => {
    const deleted: Account = { ...mockAccount, id: 'deleted', is_deleted: 1 };
    const repo = makeRepo({
      getByIdsIncludingArchived: jest
        .fn()
        .mockResolvedValueOnce([deleted])
        .mockRejectedValueOnce(new Error('lookup failed')),
    });
    const store = createAccountStore(repo);
    await store.getState().loadAccountLookup([deleted.id]);
    await expect(store.getState().loadAccountLookup(['missing'])).rejects.toThrow();
    expect(store.getState().accountLookupFailedIds).toEqual({ missing: true });

    store.getState().reset();

    expect(store.getState().accountLookupById).toBe(EMPTY_ACCOUNT_LOOKUP);
    expectNoMarkedIds(store);
  });

  it('prevents pending loads from writing after reset', async () => {
    const load = deferred<Account[]>();
    const repo = makeRepo({ getAll: jest.fn().mockReturnValueOnce(load.promise) });
    const store = createAccountStore(repo);

    const request = store.getState().loadAccounts();
    store.getState().reset();

    load.resolve([mockAccount]);
    await request;

    expect(store.getState().accounts).toBe(EMPTY_ACCOUNTS);
    expect(store.getState().hasLoaded).toBe(false);
  });
});

describe('EMPTY_ACCOUNT_LOOKUP_FAILURES', () => {
  it('is immutable', () => {
    expect(Object.isFrozen(EMPTY_ACCOUNT_LOOKUP_FAILURES)).toBe(true);
  });
});

describe('EMPTY_ACCOUNTS', () => {
  it('is immutable', () => {
    expect(Object.isFrozen(EMPTY_ACCOUNTS)).toBe(true);
  });
});
