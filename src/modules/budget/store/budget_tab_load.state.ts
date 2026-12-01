import { create } from 'zustand';

interface BudgetTabLoadStateShape {
  coldLoadErrorShown: boolean;
}

type BudgetTabLoadState = BudgetTabLoadStateShape & {
  setColdLoadErrorShown: (shown: boolean) => void;
  reset: () => void;
};

const INITIAL_STATE: BudgetTabLoadStateShape = { coldLoadErrorShown: false };

export const useBudgetTabLoadState = create<BudgetTabLoadState>((set) => ({
  ...INITIAL_STATE,
  setColdLoadErrorShown: (shown) => set({ coldLoadErrorShown: shown }),
  reset: () => set(INITIAL_STATE),
}));
