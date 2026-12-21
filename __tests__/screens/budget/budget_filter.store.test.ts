import { BudgetGroup } from '@/constants/enums';
import {
  BUDGET_NOT_GROUPED,
  useBudgetFilterStore,
} from '@/modules/budget/screens/budget/filter/filter.store';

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

describe('useBudgetFilterStore sheet filters (MA-353)', () => {
  const EMPTY = { categoryIds: [], groups: [] };
  const store = () => useBudgetFilterStore.getState();

  it('the draft toggles add a value, remove it on a second press and leave the applied sheet', () => {
    store().toggleDraftCategoryId('food');
    store().toggleDraftCategoryId('car');
    store().toggleDraftGroup(BudgetGroup.Need);
    store().toggleDraftGroup(BUDGET_NOT_GROUPED);
    expect(store().draft).toEqual({
      categoryIds: ['food', 'car'],
      groups: [BudgetGroup.Need, BUDGET_NOT_GROUPED],
    });

    store().toggleDraftCategoryId('food');
    store().toggleDraftGroup(BudgetGroup.Need);
    expect(store().draft).toEqual({ categoryIds: ['car'], groups: [BUDGET_NOT_GROUPED] });
    expect(store().sheet).toEqual(EMPTY);
  });

  it('applyDraft publishes the draft as the applied sheet', () => {
    store().toggleDraftCategoryId('food');
    store().toggleDraftGroup(BudgetGroup.Want);

    store().applyDraft();

    expect(store().sheet).toEqual({ categoryIds: ['food'], groups: [BudgetGroup.Want] });
  });

  it('seedDraft replaces abandoned picks with the applied sheet', () => {
    store().toggleDraftCategoryId('food');
    store().applyDraft();
    store().toggleDraftCategoryId('car');
    store().toggleDraftGroup(BudgetGroup.Savings);

    store().seedDraft();

    expect(store().draft).toEqual({ categoryIds: ['food'], groups: [] });
    expect(store().sheet).toEqual({ categoryIds: ['food'], groups: [] });
  });

  it('resetDraft empties the draft and leaves the applied sheet, the chip and the search', () => {
    store().setStateChip('over');
    store().setSearchQuery('fuel');
    store().toggleDraftCategoryId('food');
    store().toggleDraftGroup(BudgetGroup.Need);
    store().applyDraft();

    store().resetDraft();

    expect(store().draft).toEqual(EMPTY);
    expect(store().sheet).toEqual({ categoryIds: ['food'], groups: [BudgetGroup.Need] });
    expect(filterOf()).toEqual({ stateChip: 'over', searchQuery: 'fuel' });
  });

  it('resetFilters empties the chip, the search, the applied sheet and the draft', () => {
    store().setStateChip('over');
    store().setSearchQuery('fuel');
    store().toggleDraftCategoryId('food');
    store().applyDraft();
    store().toggleDraftGroup(BudgetGroup.Need);

    store().resetFilters();

    expect(filterOf()).toEqual({ stateChip: undefined, searchQuery: '' });
    expect(store().sheet).toEqual(EMPTY);
    expect(store().draft).toEqual(EMPTY);
  });
});
