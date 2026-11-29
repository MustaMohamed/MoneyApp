import { router } from 'expo-router';

import { jumpToTab } from '@/modules/navigation/utils/jump_to_tab';

jest.mock('expo-router', () => ({ router: { dismissTo: jest.fn() } }));

type JumpNavigation = Parameters<typeof jumpToTab>[0];
type TabName = Parameters<typeof jumpToTab>[1];

const TAB_NAMES = ['dashboard', 'transactions', 'commitments'] as const;
const STACK_KEY = 'tab-stack';
const PUSHED_STACK = {
  key: STACK_KEY,
  routes: [{ name: 'index' }, { name: 'detail/[id]/index' }],
};
const ROOT_STACK = { key: STACK_KEY, routes: [{ name: 'index' }] };

function appStackOver(focused: string, tabName: TabName, tabStack: typeof ROOT_STACK) {
  return {
    routes: [
      {
        name: '(tabs)',
        state: {
          index: TAB_NAMES.findIndex((name) => name === focused),
          routes: TAB_NAMES.map((name) => ({
            name,
            state: name === tabName ? tabStack : undefined,
          })),
        },
      },
      { name: 'accounts/[id]/index' },
    ],
  };
}

function navigationOver(state: object): { navigation: JumpNavigation; dispatch: jest.Mock } {
  const dispatch = jest.fn();
  const navigation = { getState: () => state, dispatch } as unknown as JumpNavigation;
  return { navigation, dispatch };
}

describe('jumpToTab', () => {
  const dismissTo = jest.mocked(router.dismissTo);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each(['transactions', 'commitments'] as const)(
    'pops a background %s tab with a pushed screen on its key before both dismissals',
    (tabName) => {
      const { navigation, dispatch } = navigationOver(
        appStackOver('dashboard', tabName, PUSHED_STACK),
      );

      jumpToTab(navigation, tabName);

      expect(dispatch).toHaveBeenCalledTimes(1);
      expect(dispatch).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'POP_TO_TOP', target: STACK_KEY }),
      );
      expect(dispatch.mock.invocationCallOrder[0]).toBeLessThan(
        dismissTo.mock.invocationCallOrder[0],
      );
      const href = `/(app)/(tabs)/${tabName}`;
      expect(dismissTo.mock.calls).toEqual([[href], [href]]);
    },
  );

  it.each([
    ['the selected tab', appStackOver('transactions', 'transactions', PUSHED_STACK)],
    ['a tab at its root', appStackOver('dashboard', 'transactions', ROOT_STACK)],
    ['a navigator with no (tabs) route', { routes: [{ name: 'accounts/[id]/index' }] }],
  ])('dispatches nothing on %s and makes two dismissals', (_name, state) => {
    const { navigation, dispatch } = navigationOver(state);

    jumpToTab(navigation, 'transactions');

    expect(dispatch).not.toHaveBeenCalled();
    expect(dismissTo.mock.calls).toEqual([
      ['/(app)/(tabs)/transactions'],
      ['/(app)/(tabs)/transactions'],
    ]);
  });
});

describe('jumpToTab from a tab’s own Stack', () => {
  const dismissTo = jest.mocked(router.dismissTo);
  const TABS_WITH_BUDGET = ['dashboard', 'transactions', 'budget', 'commitments'] as const;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  function appStackWithBudget(focused: string, tabName: TabName, tabStack: typeof ROOT_STACK) {
    return {
      routes: [
        {
          name: '(tabs)',
          state: {
            index: TABS_WITH_BUDGET.findIndex((name) => name === focused),
            routes: TABS_WITH_BUDGET.map((name) => ({
              name,
              state: name === tabName ? tabStack : undefined,
            })),
          },
        },
      ],
    };
  }

  function nestedNavigation(focused: string, tabName: TabName) {
    const appDispatch = jest.fn();
    const tabsDispatch = jest.fn();
    const ownDispatch = jest.fn();
    const appGetState = jest.fn(() => appStackWithBudget(focused, tabName, PUSHED_STACK));
    const appStack = {
      getState: appGetState,
      dispatch: appDispatch,
      getParent: () => undefined,
    };
    const tabsNavigator = {
      getState: () => ({ routes: TABS_WITH_BUDGET.map((name) => ({ name })) }),
      dispatch: tabsDispatch,
      getParent: () => appStack,
    };
    const own = {
      getState: () => ({ routes: [{ name: 'index' }, { name: '[id]/index' }] }),
      dispatch: ownDispatch,
      getParent: () => tabsNavigator,
    } as unknown as JumpNavigation;
    return { navigation: own, appDispatch, appGetState, tabsDispatch, ownDispatch };
  }

  it('walks to the grandparent holding (tabs) and pops the background transactions Stack there before both dismissals', () => {
    const { navigation, appDispatch, tabsDispatch, ownDispatch } = nestedNavigation(
      'budget',
      'transactions',
    );

    jumpToTab(navigation, 'transactions');

    expect(ownDispatch).not.toHaveBeenCalled();
    expect(tabsDispatch).not.toHaveBeenCalled();
    expect(appDispatch).toHaveBeenCalledTimes(1);
    expect(appDispatch).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'POP_TO_TOP', target: STACK_KEY }),
    );
    expect(appDispatch.mock.invocationCallOrder[0]).toBeLessThan(
      dismissTo.mock.invocationCallOrder[0],
    );
    expect(dismissTo.mock.calls).toEqual([
      ['/(app)/(tabs)/transactions'],
      ['/(app)/(tabs)/transactions'],
    ]);
  });

  it('dispatches nothing when the grandparent’s selected tab is the target, and makes two dismissals', () => {
    const { navigation, appDispatch, appGetState, tabsDispatch, ownDispatch } = nestedNavigation(
      'commitments',
      'commitments',
    );

    jumpToTab(navigation, 'commitments');

    // The walk reaches the (app) Stack; the no-op comes from the target being the selected tab.
    expect(appGetState).toHaveBeenCalled();
    expect(ownDispatch).not.toHaveBeenCalled();
    expect(tabsDispatch).not.toHaveBeenCalled();
    expect(appDispatch).not.toHaveBeenCalled();
    expect(dismissTo.mock.calls).toEqual([
      ['/(app)/(tabs)/commitments'],
      ['/(app)/(tabs)/commitments'],
    ]);
  });
});
