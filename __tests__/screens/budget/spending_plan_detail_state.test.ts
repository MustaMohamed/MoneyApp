import { useSpendingPlanDetailState } from '@/modules/budget/screens/budget/spending_plan_detail/spending_plan_detail.state';

beforeEach(() => {
  useSpendingPlanDetailState.getState().reset();
});

const entryOf = (owner: string) => useSpendingPlanDetailState.getState().entries[owner];

describe('useSpendingPlanDetailState', () => {
  it('two owners loading two plans hold separate entries', () => {
    useSpendingPlanDetailState.getState().beginLoad('owner-a', 'plan-1', false);
    useSpendingPlanDetailState.getState().beginLoad('owner-b', 'plan-2', false);

    useSpendingPlanDetailState.getState().failLoad('owner-b', 'plan-2', false);
    useSpendingPlanDetailState.getState().resolve('owner-a', 'plan-1');

    expect(entryOf('owner-a')).toEqual({
      activeId: 'plan-1',
      status: 'ready',
      refreshError: false,
      removeOpen: false,
      removeBusy: false,
      removeFailed: false,
      spendingExpanded: false,
    });
    expect(entryOf('owner-b')).toEqual({
      activeId: 'plan-2',
      status: 'firstLoadError',
      refreshError: false,
      removeOpen: false,
      removeBusy: false,
      removeFailed: false,
      spendingExpanded: false,
    });
  });

  it('a resolve for a plan the entry no longer holds writes nothing', () => {
    useSpendingPlanDetailState.getState().beginLoad('owner-a', 'plan-1', false);
    useSpendingPlanDetailState.getState().beginLoad('owner-a', 'plan-2', false);
    const before = entryOf('owner-a');

    useSpendingPlanDetailState.getState().resolve('owner-a', 'plan-1');

    expect(entryOf('owner-a')).toBe(before);
    expect(entryOf('owner-a').status).toBe('loading');
  });

  it('a resolve after release creates no entry', () => {
    useSpendingPlanDetailState.getState().beginLoad('owner-a', 'plan-1', false);
    useSpendingPlanDetailState.getState().release('owner-a');

    useSpendingPlanDetailState.getState().resolve('owner-a', 'plan-1');

    expect(useSpendingPlanDetailState.getState().entries).toEqual({});
  });

  it('a failLoad preserving data sets the refresh error and keeps ready', () => {
    useSpendingPlanDetailState.getState().beginLoad('owner-a', 'plan-1', false);
    useSpendingPlanDetailState.getState().resolve('owner-a', 'plan-1');
    useSpendingPlanDetailState.getState().beginLoad('owner-a', 'plan-1', true);

    useSpendingPlanDetailState.getState().failLoad('owner-a', 'plan-1', true);

    expect(entryOf('owner-a').status).toBe('ready');
    expect(entryOf('owner-a').refreshError).toBe(true);
  });

  it('a failLoad without preserved data sets firstLoadError', () => {
    useSpendingPlanDetailState.getState().beginLoad('owner-a', 'plan-1', false);

    useSpendingPlanDetailState.getState().failLoad('owner-a', 'plan-1', false);

    expect(entryOf('owner-a').status).toBe('firstLoadError');
    expect(entryOf('owner-a').refreshError).toBe(false);
  });
});

describe('useSpendingPlanDetailState Remove dialog flags (MA-335)', () => {
  const flagsOf = (owner: string) => {
    const { removeOpen, removeBusy, removeFailed } = entryOf(owner);
    return { removeOpen, removeBusy, removeFailed };
  };

  beforeEach(() => {
    useSpendingPlanDetailState.getState().beginLoad('owner-a', 'plan-1', false);
    useSpendingPlanDetailState.getState().resolve('owner-a', 'plan-1');
  });

  it('a new entry starts with the dialog closed, idle and not failed', () => {
    expect(flagsOf('owner-a')).toEqual({
      removeOpen: false,
      removeBusy: false,
      removeFailed: false,
    });
  });

  it('open, begin, fail leaves the entry open and failed, not busy', () => {
    const { openRemove, beginRemove, failRemove } = useSpendingPlanDetailState.getState();

    openRemove('owner-a');
    expect(flagsOf('owner-a')).toEqual({
      removeOpen: true,
      removeBusy: false,
      removeFailed: false,
    });
    beginRemove('owner-a');
    expect(flagsOf('owner-a')).toEqual({ removeOpen: true, removeBusy: true, removeFailed: false });
    failRemove('owner-a');

    expect(flagsOf('owner-a')).toEqual({ removeOpen: true, removeBusy: false, removeFailed: true });
  });

  it('opening again after a failure clears the failure', () => {
    const { openRemove, beginRemove, failRemove } = useSpendingPlanDetailState.getState();
    openRemove('owner-a');
    beginRemove('owner-a');
    failRemove('owner-a');

    openRemove('owner-a');

    expect(flagsOf('owner-a')).toEqual({
      removeOpen: true,
      removeBusy: false,
      removeFailed: false,
    });
  });

  it('cancel closes an idle dialog and clears its failure', () => {
    const { openRemove, beginRemove, failRemove, cancelRemove } =
      useSpendingPlanDetailState.getState();
    openRemove('owner-a');
    beginRemove('owner-a');
    failRemove('owner-a');

    cancelRemove('owner-a');

    expect(flagsOf('owner-a')).toEqual({
      removeOpen: false,
      removeBusy: false,
      removeFailed: false,
    });
  });

  it('cancel while busy changes nothing', () => {
    const { openRemove, beginRemove, cancelRemove } = useSpendingPlanDetailState.getState();
    openRemove('owner-a');
    beginRemove('owner-a');
    const before = entryOf('owner-a');

    cancelRemove('owner-a');

    expect(entryOf('owner-a')).toEqual(before);
    expect(flagsOf('owner-a')).toEqual({ removeOpen: true, removeBusy: true, removeFailed: false });
  });

  it('succeed closes the dialog and ends busy', () => {
    const { openRemove, beginRemove, succeedRemove } = useSpendingPlanDetailState.getState();
    openRemove('owner-a');
    beginRemove('owner-a');

    succeedRemove('owner-a');

    expect(flagsOf('owner-a')).toEqual({
      removeOpen: false,
      removeBusy: false,
      removeFailed: false,
    });
  });

  it('a beginLoad for the same plan with the dialog open and failed keeps both', () => {
    const { openRemove, beginRemove, failRemove, beginLoad } =
      useSpendingPlanDetailState.getState();
    openRemove('owner-a');
    beginRemove('owner-a');
    failRemove('owner-a');

    beginLoad('owner-a', 'plan-1', true);

    expect(flagsOf('owner-a')).toEqual({ removeOpen: true, removeBusy: false, removeFailed: true });
  });

  it('a beginLoad for the same plan while busy keeps the dialog open and busy', () => {
    const { openRemove, beginRemove, beginLoad } = useSpendingPlanDetailState.getState();
    openRemove('owner-a');
    beginRemove('owner-a');

    beginLoad('owner-a', 'plan-1', true);

    expect(flagsOf('owner-a')).toEqual({ removeOpen: true, removeBusy: true, removeFailed: false });
  });

  it('a beginLoad for another plan clears the flags', () => {
    const { openRemove, beginRemove, failRemove, beginLoad } =
      useSpendingPlanDetailState.getState();
    openRemove('owner-a');
    beginRemove('owner-a');
    failRemove('owner-a');

    beginLoad('owner-a', 'plan-2', false);

    expect(flagsOf('owner-a')).toEqual({
      removeOpen: false,
      removeBusy: false,
      removeFailed: false,
    });
  });

  it('resolve and failLoad keep the flags', () => {
    const { openRemove, beginRemove, failRemove, beginLoad, resolve, failLoad } =
      useSpendingPlanDetailState.getState();
    openRemove('owner-a');
    beginRemove('owner-a');
    failRemove('owner-a');
    beginLoad('owner-a', 'plan-1', true);

    failLoad('owner-a', 'plan-1', true);
    expect(flagsOf('owner-a')).toEqual({ removeOpen: true, removeBusy: false, removeFailed: true });
    resolve('owner-a', 'plan-1');

    expect(flagsOf('owner-a')).toEqual({ removeOpen: true, removeBusy: false, removeFailed: true });
  });

  it("two owners' flags stay apart", () => {
    const { beginLoad, openRemove, beginRemove, failRemove } =
      useSpendingPlanDetailState.getState();
    beginLoad('owner-b', 'plan-1', false);

    openRemove('owner-a');
    beginRemove('owner-a');
    failRemove('owner-a');

    expect(flagsOf('owner-a')).toEqual({ removeOpen: true, removeBusy: false, removeFailed: true });
    expect(flagsOf('owner-b')).toEqual({
      removeOpen: false,
      removeBusy: false,
      removeFailed: false,
    });
  });

  it.each(['openRemove', 'cancelRemove', 'beginRemove', 'failRemove', 'succeedRemove'] as const)(
    '%s on a released owner leaves entries empty',
    (action) => {
      useSpendingPlanDetailState.getState().release('owner-a');

      useSpendingPlanDetailState.getState()[action]('owner-a');

      expect(useSpendingPlanDetailState.getState().entries).toEqual({});
    },
  );
});

describe('useSpendingPlanDetailState spending expanded flag (MA-336)', () => {
  const expandedOf = (owner: string) => entryOf(owner).spendingExpanded;

  beforeEach(() => {
    useSpendingPlanDetailState.getState().beginLoad('owner-a', 'plan-1', false);
    useSpendingPlanDetailState.getState().resolve('owner-a', 'plan-1');
  });

  it('a new entry starts collapsed', () => {
    expect(expandedOf('owner-a')).toBe(false);
  });

  it('a toggle expands the card and a second toggle collapses it', () => {
    const { toggleSpendingExpanded } = useSpendingPlanDetailState.getState();

    toggleSpendingExpanded('owner-a');
    expect(expandedOf('owner-a')).toBe(true);
    toggleSpendingExpanded('owner-a');

    expect(expandedOf('owner-a')).toBe(false);
  });

  it('a beginLoad for the same plan keeps the card expanded', () => {
    const { toggleSpendingExpanded, beginLoad } = useSpendingPlanDetailState.getState();
    toggleSpendingExpanded('owner-a');

    beginLoad('owner-a', 'plan-1', true);

    expect(expandedOf('owner-a')).toBe(true);
  });

  it('a beginLoad for another plan starts it collapsed', () => {
    const { toggleSpendingExpanded, beginLoad } = useSpendingPlanDetailState.getState();
    toggleSpendingExpanded('owner-a');

    beginLoad('owner-a', 'plan-2', false);

    expect(expandedOf('owner-a')).toBe(false);
  });

  it('resolve and failLoad keep the card expanded', () => {
    const { toggleSpendingExpanded, beginLoad, resolve, failLoad } =
      useSpendingPlanDetailState.getState();
    toggleSpendingExpanded('owner-a');
    beginLoad('owner-a', 'plan-1', true);

    failLoad('owner-a', 'plan-1', true);
    expect(expandedOf('owner-a')).toBe(true);
    resolve('owner-a', 'plan-1');

    expect(expandedOf('owner-a')).toBe(true);
  });

  it('a toggle on a released owner leaves entries empty', () => {
    useSpendingPlanDetailState.getState().release('owner-a');

    useSpendingPlanDetailState.getState().toggleSpendingExpanded('owner-a');

    expect(useSpendingPlanDetailState.getState().entries).toEqual({});
  });

  it("two owners' flags stay apart", () => {
    const { beginLoad, toggleSpendingExpanded } = useSpendingPlanDetailState.getState();
    beginLoad('owner-b', 'plan-1', false);

    toggleSpendingExpanded('owner-a');

    expect(expandedOf('owner-a')).toBe(true);
    expect(expandedOf('owner-b')).toBe(false);
  });
});
