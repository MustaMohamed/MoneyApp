import { renderHook } from '@testing-library/react-native';

import type { Account } from '@/modules/accounts/entities/account.entity';
import { useAccountStore } from '@/modules/accounts/store/account.store';
import { useAccountsById } from '@/modules/accounts/store/use_accounts_by_id.hook';
import { attachMockSelectorStore } from '@/test_helpers/mock_zustand_selectors';
import { makeTestAccount } from '@/test_helpers/transaction';

jest.mock('@/modules/accounts/store/account.store', () => ({ useAccountStore: jest.fn() }));

interface MockAccountState {
  accounts: Account[];
  archivedAccounts: Account[];
  accountLookupById: Record<string, Account>;
  accountLookupFailedIds: Readonly<Record<string, true>>;
}

const active = makeTestAccount({ id: 'acc-active', name: 'Cash' });
const archived = makeTestAccount({ id: 'acc-archived', name: 'Old savings', is_archived: 1 });
const deleted = makeTestAccount({ id: 'acc-deleted', name: 'Closed card', is_deleted: 1 });

const NO_FAILURES: Readonly<Record<string, true>> = Object.freeze({});

let mockState: MockAccountState;

beforeEach(() => {
  mockState = {
    accounts: [active],
    archivedAccounts: [archived],
    accountLookupById: { [deleted.id]: deleted },
    accountLookupFailedIds: NO_FAILURES,
  };
  attachMockSelectorStore(useAccountStore as unknown as jest.Mock, () => mockState);
});

describe('useAccountsById', () => {
  it('resolves the active, the archived and the cache-only id', async () => {
    const { result } = await renderHook(() => useAccountsById());

    expect(result.current.accountsById.get(active.id)).toBe(active);
    expect(result.current.accountsById.get(archived.id)).toBe(archived);
    expect(result.current.accountsById.get(deleted.id)).toBe(deleted);
  });

  it('keeps the identity of accountsById across a render where only the failed-lookup record changes', async () => {
    const hook = await renderHook(() => useAccountsById());
    const before = hook.result.current.accountsById;
    const marked = { [deleted.id]: true as const };

    mockState = { ...mockState, accountLookupFailedIds: marked };
    await hook.rerender({});

    expect(hook.result.current.lookupFailedIds).toBe(marked);
    expect(hook.result.current.accountsById).toBe(before);
  });

  it('reads the lists again when one of them changes', async () => {
    const hook = await renderHook(() => useAccountsById());
    const before = hook.result.current.accountsById;
    const added = makeTestAccount({ id: 'acc-added', name: 'Wallet' });

    mockState = { ...mockState, accounts: [active, added] };
    await hook.rerender({});

    expect(hook.result.current.accountsById).not.toBe(before);
    expect(hook.result.current.accountsById.get(added.id)).toBe(added);
  });

  it("lookupFailedIds is the store's record", async () => {
    const hook = await renderHook(() => useAccountsById());
    expect(hook.result.current.lookupFailedIds).toBe(NO_FAILURES);

    const marked = { 'acc-missing': true as const };
    mockState = { ...mockState, accountLookupFailedIds: marked };
    await hook.rerender({});
    expect(hook.result.current.lookupFailedIds).toBe(marked);
    expect(hook.result.current).not.toHaveProperty('lookupFailed');
  });
});
