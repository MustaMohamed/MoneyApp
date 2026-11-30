import { create } from 'zustand';

import { withEntry, withoutEntry, type KeyedEntries } from '@/utils/keyed_entries';
import { createMoneyAppSelectors } from '@/utils/zustand_selectors';

export type SpendingPlanDetailLoadStatus = 'loading' | 'ready' | 'firstLoadError';

interface SpendingPlanDetailUiEntry {
  activeId: string | undefined;
  status: SpendingPlanDetailLoadStatus;
  refreshError: boolean;
  removeOpen: boolean;
  removeBusy: boolean;
  removeFailed: boolean;
  spendingExpanded: boolean;
}

type SpendingPlanDetailStateShape = KeyedEntries<SpendingPlanDetailUiEntry>;

type SpendingPlanDetailState = SpendingPlanDetailStateShape & {
  beginLoad: (owner: string, planId: string, preserveData: boolean) => void;
  resolve: (owner: string, planId: string) => void;
  failLoad: (owner: string, planId: string, preserveData: boolean) => void;
  openRemove: (owner: string) => void;
  cancelRemove: (owner: string) => void;
  beginRemove: (owner: string) => void;
  failRemove: (owner: string) => void;
  succeedRemove: (owner: string) => void;
  toggleSpendingExpanded: (owner: string) => void;
  release: (owner: string) => void;
  reset: () => void;
};

export const INITIAL_UI_ENTRY: SpendingPlanDetailUiEntry = Object.freeze({
  activeId: undefined,
  status: 'loading',
  refreshError: false,
  removeOpen: false,
  removeBusy: false,
  removeFailed: false,
  spendingExpanded: false,
});

const initialState = (): SpendingPlanDetailStateShape => ({ entries: {} });

// A settle for a plan the copy no longer loads, or for a released copy, must not write.
function settleEntry(
  state: SpendingPlanDetailStateShape,
  owner: string,
  planId: string,
  patch: Partial<SpendingPlanDetailUiEntry>,
): SpendingPlanDetailStateShape {
  if (!(owner in state.entries)) return state;
  const entry = state.entries[owner];
  if (entry.activeId !== planId) return state;
  return withEntry(state, owner, { ...entry, ...patch });
}

// A Remove flag or expanded flag write for a released copy must not recreate its entry.
function patchEntry(
  state: SpendingPlanDetailStateShape,
  owner: string,
  patch: (entry: SpendingPlanDetailUiEntry) => Partial<SpendingPlanDetailUiEntry> | undefined,
): SpendingPlanDetailStateShape {
  if (!(owner in state.entries)) return state;
  const entry = state.entries[owner];
  const next = patch(entry);
  if (next === undefined) return state;
  return withEntry(state, owner, { ...entry, ...next });
}

export const useSpendingPlanDetailState = createMoneyAppSelectors(
  create<SpendingPlanDetailState>((set) => ({
    ...initialState(),
    beginLoad: (owner, planId, preserveData) =>
      set((state) => {
        const prior = owner in state.entries ? state.entries[owner] : undefined;
        // A reload of the same plan keeps an open, busy or failed Remove dialog as it was.
        return withEntry(state, owner, {
          ...(prior?.activeId === planId ? prior : INITIAL_UI_ENTRY),
          activeId: planId,
          status: preserveData ? 'ready' : 'loading',
          refreshError: false,
        });
      }),
    resolve: (owner, planId) =>
      set((state) => settleEntry(state, owner, planId, { status: 'ready', refreshError: false })),
    failLoad: (owner, planId, preserveData) =>
      set((state) =>
        settleEntry(
          state,
          owner,
          planId,
          preserveData ? { refreshError: true } : { status: 'firstLoadError' },
        ),
      ),
    openRemove: (owner) =>
      set((state) => patchEntry(state, owner, () => ({ removeOpen: true, removeFailed: false }))),
    cancelRemove: (owner) =>
      set((state) =>
        patchEntry(state, owner, (entry) =>
          entry.removeBusy ? undefined : { removeOpen: false, removeFailed: false },
        ),
      ),
    beginRemove: (owner) =>
      set((state) => patchEntry(state, owner, () => ({ removeBusy: true, removeFailed: false }))),
    failRemove: (owner) =>
      set((state) => patchEntry(state, owner, () => ({ removeBusy: false, removeFailed: true }))),
    succeedRemove: (owner) =>
      set((state) => patchEntry(state, owner, () => ({ removeBusy: false, removeOpen: false }))),
    toggleSpendingExpanded: (owner) =>
      set((state) =>
        patchEntry(state, owner, (entry) => ({ spendingExpanded: !entry.spendingExpanded })),
      ),
    release: (owner) => set((state) => withoutEntry(state, owner)),
    reset: () => set(initialState()),
  })),
);
