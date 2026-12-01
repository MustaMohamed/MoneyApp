import { create } from 'zustand';

interface BudgetTabLoadState {
  coldLoadErrorShown: boolean;
  setColdLoadErrorShown: (shown: boolean) => void;
}

export const useBudgetTabLoadState = create<BudgetTabLoadState>((set) => ({
  coldLoadErrorShown: false,
  setColdLoadErrorShown: (shown) => set({ coldLoadErrorShown: shown }),
}));
