import { useBudgetFilterStore } from '@/modules/budget/screens/budget/filter/filter.store';

const START = useBudgetFilterStore.getState();

beforeEach(() => useBudgetFilterStore.setState(START, true));

function filterOf() {
  const { stateChip, searchQuery } = useBudgetFilterStore.getState();
  return { stateChip, searchQuery };
}

describe('useBudgetFilterStore (MA-302)', () => {
  it('starts with All on and the search empty', () => {
    expect(filterOf()).toEqual({ stateChip: undefined, searchQuery: '' });
  });

  it('setStateChip writes the chip alone', () => {
    useBudgetFilterStore.getState().setStateChip('watch');
    expect(filterOf()).toEqual({ stateChip: 'watch', searchQuery: '' });

    useBudgetFilterStore.getState().setStateChip(undefined);
    expect(filterOf()).toEqual({ stateChip: undefined, searchQuery: '' });
  });

  it('setSearchQuery writes the raw text alone', () => {
    useBudgetFilterStore.getState().setStateChip('over');
    useBudgetFilterStore.getState().setSearchQuery('  Gear ');

    expect(filterOf()).toEqual({ stateChip: 'over', searchQuery: '  Gear ' });
  });

  it('resetFilters after a chip and a search returns to All and an empty search', () => {
    useBudgetFilterStore.getState().setStateChip('withinLimit');
    useBudgetFilterStore.getState().setSearchQuery('fuel');

    useBudgetFilterStore.getState().resetFilters();

    expect(filterOf()).toEqual({ stateChip: undefined, searchQuery: '' });
  });
});
