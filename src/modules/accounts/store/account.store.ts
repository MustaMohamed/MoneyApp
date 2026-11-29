import { create } from 'zustand';

import { useCommitmentStore } from '@/modules/commitments/store/commitment.store';
import { createMoneyAppSelectors } from '@/utils/zustand_selectors';

import type { Account } from '../entities/account.entity';
import {
  accountRepository,
  type IAccountRepository,
  type NewAccountInput,
  type UpdateAccountInput,
} from '../repositories/account.repository';
import {
  dropCopiesReadBeforeDelete,
  findMissingAccountIds,
  readAccountsById,
} from './account_lookup.helpers';

export type { Account, NewAccountInput, UpdateAccountInput };

export const EMPTY_ACCOUNTS: Account[] = [];
Object.freeze(EMPTY_ACCOUNTS);

export const EMPTY_ACCOUNT_LOOKUP: Readonly<Record<string, Account>> = Object.freeze({});

export const EMPTY_ACCOUNT_LOOKUP_FAILURES: Readonly<Record<string, true>> = Object.freeze({});

const INITIAL_STATE = {
  accounts: EMPTY_ACCOUNTS,
  archivedAccounts: EMPTY_ACCOUNTS,
  accountLookupById: EMPTY_ACCOUNT_LOOKUP,
  accountLookupFailedIds: EMPTY_ACCOUNT_LOOKUP_FAILURES,
  archivedCount: 0,
  hasLoaded: false,
  loadError: false,
};

export type AccountStore = typeof INITIAL_STATE & {
  loadAccounts: () => Promise<void>;
  loadAccountLookup: (ids: string[]) => Promise<void>;
  addAccount: (data: NewAccountInput) => Promise<Account>;
  updateAccount: (id: string, data: UpdateAccountInput) => Promise<void>;
  archiveAccount: (id: string) => Promise<void>;
  unarchiveAccount: (id: string) => Promise<void>;
  reorderAccounts: (orderedIds: string[]) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  deleteAccountMovingCommitments: (id: string, replacementAccountId: string) => Promise<void>;
  adjustBalance: (id: string, newBalance: number) => Promise<void>;
  confirmBalanceReviewed: (id: string) => Promise<void>;
  reset: () => void;
};

export function createAccountStore(
  repo: IAccountRepository,
  announceCommitmentWrite: () => void = () => useCommitmentStore.getState().announceExternalWrite(),
) {
  let loadRequestId = 0;
  // Never rewound, so a lookup left over from before a reset cannot match a stamp made after it.
  let lookupAskCount = 0;
  // The newest lookup asking each id; only that lookup may mark the id failed.
  const latestAskOf = new Map<string, number>();
  // Only a reset discards a lookup in flight; a list reload that overtakes one keeps what it read.
  let lifecycleGeneration = 0;
  // Ids this store soft-deleted; a lookup drops a copy of one it read before the delete, so every soft-delete path must add here.
  const deletedAccountIds = new Set<string>();

  return createMoneyAppSelectors(
    create<AccountStore>((set, get) => {
      // A landed write must not read as a failed one because the reload after it failed; `loadAccounts` publishes `loadError`.
      const writeThenReload = async <T>(
        tag: string,
        write: () => Promise<T>,
        { reloadOnFailure = false }: { reloadOnFailure?: boolean } = {},
      ): Promise<T> => {
        const reload = () =>
          get()
            .loadAccounts()
            .catch(() => undefined);
        let result: T;
        try {
          result = await write();
        } catch (err) {
          console.error(`[accountStore] ${tag} failed:`, err);
          if (reloadOnFailure) await reload();
          throw err;
        }
        await reload();
        return result;
      };

      const refreshDeletedLookup = async (id: string): Promise<void> => {
        deletedAccountIds.add(id);
        // A cached copy keeps the id known, so the lookup would never fetch the deleted row.
        set((s) =>
          id in s.accountLookupById
            ? {
                accountLookupById: Object.fromEntries(
                  Object.entries(s.accountLookupById).filter(([key]) => key !== id),
                ),
              }
            : s,
        );
        // A failed lookup marks the id in `accountLookupFailedIds`, which every screen showing it unresolved renders.
        await get()
          .loadAccountLookup([id])
          .catch(() => undefined);
      };

      return {
        ...INITIAL_STATE,

        // `loadError` means the last *settled* read failed, so a reload in flight keeps it up.
        loadAccounts: async () => {
          const requestId = ++loadRequestId;

          try {
            const [accounts, archivedAccounts] = await Promise.all([
              repo.getAll(),
              repo.getArchived(),
            ]);
            if (requestId === loadRequestId) {
              set({
                accounts,
                archivedAccounts,
                archivedCount: archivedAccounts.length,
                hasLoaded: true,
                loadError: false,
              });
            }
          } catch (err) {
            if (requestId === loadRequestId) set({ loadError: true });
            console.error('[accountStore] loadAccounts failed:', err);
            throw err;
          }
        },

        loadAccountLookup: async (ids) => {
          const ownerLifecycle = lifecycleGeneration;
          const state = get();
          const missing = findMissingAccountIds([...new Set(ids)], readAccountsById(state));
          if (missing.length === 0) return;
          const thisAsk = ++lookupAskCount;
          for (const id of missing) latestAskOf.set(id, thisAsk);
          if (missing.some((id) => Object.hasOwn(state.accountLookupFailedIds, id))) {
            set({
              accountLookupFailedIds: Object.fromEntries(
                Object.entries(state.accountLookupFailedIds).filter(
                  ([id]) => !missing.includes(id),
                ),
              ),
            });
          }
          // Ids no newer lookup has asked since; this call settles them and only these may be marked.
          const settleOwnAsks = () => {
            const own = missing.filter((id) => latestAskOf.get(id) === thisAsk);
            for (const id of own) latestAskOf.delete(id);
            return own;
          };

          try {
            const rows = await repo.getByIdsIncludingArchived(missing);
            settleOwnAsks();
            if (ownerLifecycle !== lifecycleGeneration) return;
            const kept = dropCopiesReadBeforeDelete(rows, deletedAccountIds);
            set((s) => ({
              accountLookupById: {
                ...s.accountLookupById,
                ...Object.fromEntries(kept.map((row) => [row.id, row])),
              },
            }));
          } catch (err) {
            const own = settleOwnAsks();
            if (ownerLifecycle === lifecycleGeneration && own.length > 0) {
              set((s) => ({
                accountLookupFailedIds: {
                  ...s.accountLookupFailedIds,
                  ...Object.fromEntries(own.map((id) => [id, true as const])),
                },
              }));
            }
            console.error('[accountStore] loadAccountLookup failed:', err);
            throw err;
          }
        },

        addAccount: (data) => writeThenReload('addAccount', () => repo.add(data)),

        updateAccount: (id, data) => writeThenReload('updateAccount', () => repo.update(id, data)),

        archiveAccount: (id) => writeThenReload('archiveAccount', () => repo.archive(id)),

        unarchiveAccount: (id) => writeThenReload('unarchiveAccount', () => repo.unarchive(id)),

        // A refused order means the list it was built from is stale, so the failure path reloads too.
        reorderAccounts: (orderedIds) =>
          writeThenReload('reorderAccounts', () => repo.reorder(orderedIds), {
            reloadOnFailure: true,
          }),

        deleteAccount: async (id) => {
          await writeThenReload('deleteAccount', async () => {
            await repo.delete(id);
            announceCommitmentWrite();
          });
          await refreshDeletedLookup(id);
        },

        deleteAccountMovingCommitments: async (id, replacementAccountId) => {
          await writeThenReload('deleteAccountMovingCommitments', async () => {
            await repo.delete(id, replacementAccountId);
            announceCommitmentWrite();
          });
          await refreshDeletedLookup(id);
        },

        adjustBalance: (id, newBalance) =>
          writeThenReload('adjustBalance', () => repo.adjustBalance(id, newBalance)),

        confirmBalanceReviewed: (id) =>
          writeThenReload('confirmBalanceReviewed', () => repo.confirmBalanceReviewed(id)),

        reset: () => {
          loadRequestId += 1;
          lifecycleGeneration += 1;
          latestAskOf.clear();
          deletedAccountIds.clear();
          set(INITIAL_STATE);
        },
      };
    }),
  );
}

export const useAccountStore = createAccountStore(accountRepository);
