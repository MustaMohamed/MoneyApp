import { Platform } from 'react-native';

import { Size, Spacing, Type, lineHeightFor } from '@/constants/theme';
import {
  BUNDLED_TAB_BAR_HEIGHT,
  type BudgetTabFabInput,
  resolveTabLabelStyle,
  resolveTabsFabAction,
  resolveTabsGeometry,
} from '@/modules/navigation/screens/tabs/tabs.helpers';

// The bundled cell above its label: 5 dp top padding (BottomTabItem.js) and a 28 dp icon (TabBarIcon.js).
const BUNDLED_CELL_ABOVE_LABEL = 5 + 28;

type AndroidTabs = { Size: typeof Size; resolveTabsGeometry: typeof resolveTabsGeometry };

// jest-expo runs the iOS branch of Platform.select; the app ships Android's.
function loadAndroidTabs(): AndroidTabs {
  let tabs: AndroidTabs | undefined;
  jest.isolateModules(() => {
    const isolated = jest.requireActual<{ Platform: typeof Platform }>('react-native');
    const selectAndroid = (spec: { android?: unknown; default?: unknown }) =>
      spec.android ?? spec.default;
    jest
      .spyOn(isolated.Platform, 'select')
      .mockImplementation(selectAndroid as typeof Platform.select);
    const theme = jest.requireActual<{ Size: typeof Size }>('@/constants/theme');
    const helpers = jest.requireActual<{ resolveTabsGeometry: typeof resolveTabsGeometry }>(
      '@/modules/navigation/screens/tabs/tabs.helpers',
    );
    tabs = { Size: theme.Size, resolveTabsGeometry: helpers.resolveTabsGeometry };
  });
  if (tabs === undefined) throw new Error('tabs helpers did not load');
  return tabs;
}

describe('resolveTabLabelStyle', () => {
  it('draws the label at Type.pillLabel at font scale 1.0', () => {
    expect(resolveTabLabelStyle(1)).toEqual({
      fontSize: Type.pillLabel,
      lineHeight: lineHeightFor(Type.pillLabel),
    });
  });

  it.each([1.3, 1.5, 2])(
    'holds the label at Type.pillLabel × 1.3 on the 16 dp the cell leaves at font scale %s',
    (scale) => {
      expect(resolveTabLabelStyle(scale)).toEqual({
        fontSize: Type.pillLabel * 1.3,
        lineHeight: 16,
      });
    },
  );

  it.each([1, 1.3, 1.5, 2])(
    'fits the label line inside the bundled cell at font scale %s',
    (scale) => {
      const { lineHeight } = resolveTabLabelStyle(scale);

      expect(BUNDLED_CELL_ABOVE_LABEL + lineHeight).toBeLessThanOrEqual(BUNDLED_TAB_BAR_HEIGHT);
    },
  );
});

describe('the tab screens clear the + button', () => {
  it("ends each tab list at or above the + button's reach over the Android bar", () => {
    const android = loadAndroidTabs();
    const { fabBottomOffset } = android.resolveTabsGeometry(0, false);
    const reach = fabBottomOffset + android.Size.fab - BUNDLED_TAB_BAR_HEIGHT;

    expect(fabBottomOffset).not.toBe(resolveTabsGeometry(0, false).fabBottomOffset);
    expect(android.Size.tabScreenBottomClearance).toBeGreaterThanOrEqual(reach);
  });
});

describe('resolveTabsGeometry', () => {
  it.each([false, true])(
    'lifts the + button above the tab bar by the safe-area bottom, add button hidden %s',
    (addButtonHidden) => {
      expect(resolveTabsGeometry(0, addButtonHidden).fabBottomOffset).toBe(
        Size.tabBarHeight + Spacing.md,
      );
      expect(resolveTabsGeometry(34, addButtonHidden).fabBottomOffset).toBe(
        34 + Size.tabBarHeight + Spacing.md,
      );
    },
  );

  it('clears the toast past the top of the + button with a gap where the button shows', () => {
    const { fabBottomOffset, toastClearance } = resolveTabsGeometry(34, false);

    expect(toastClearance).toBe(fabBottomOffset + Size.fab + Spacing.md);
  });

  it('sits the toast at the + button offset where the path hides the button', () => {
    const hidden = resolveTabsGeometry(34, true);

    expect(hidden.toastClearance).toBe(34 + Size.tabBarHeight + Spacing.md);
    expect(hidden.toastClearance).toBe(hidden.fabBottomOffset);
  });

  it.each([false, true])(
    'grows both values by exactly the safe-area delta, add button hidden %s',
    (addButtonHidden) => {
      const flush = resolveTabsGeometry(0, addButtonHidden);
      const inset = resolveTabsGeometry(34, addButtonHidden);

      expect(inset.fabBottomOffset - flush.fabBottomOffset).toBe(34);
      expect(inset.toastClearance - flush.toastClearance).toBe(34);
    },
  );
});

describe('resolveTabsFabAction (MA-300)', () => {
  const ready: BudgetTabFabInput = {
    lensTab: 'categories',
    emptyMonthPreviewShown: false,
    hasExpenseCategory: true,
    coldLoadErrorShown: false,
  };

  it('adds a budget on the Budgets segment once an expense category is loaded', () => {
    expect(resolveTabsFabAction('/budget', ready)).toBe('addBudget');
  });

  it('hides the + button on the Budgets segment while the empty-month preview shows', () => {
    expect(
      resolveTabsFabAction('/budget', { ...ready, emptyMonthPreviewShown: true }),
    ).toBeUndefined();
  });

  it('hides the + button on the Budgets segment while no expense category is loaded', () => {
    expect(
      resolveTabsFabAction('/budget', { ...ready, hasExpenseCategory: false }),
    ).toBeUndefined();
  });

  it.each([
    { emptyMonthPreviewShown: false, hasExpenseCategory: true },
    { emptyMonthPreviewShown: true, hasExpenseCategory: true },
    { emptyMonthPreviewShown: false, hasExpenseCategory: false },
  ])('adds a plan on the Plans segment, preview and categories aside: %o', (slots) => {
    expect(resolveTabsFabAction('/budget', { ...ready, lensTab: 'plans', ...slots })).toBe(
      'addPlan',
    );
  });

  it('hides the + button on the 50/30/20 segment', () => {
    expect(resolveTabsFabAction('/budget', { ...ready, lensTab: 'fiftythirty' })).toBeUndefined();
  });

  it.each(['categories', 'plans', 'fiftythirty'] as const)(
    'hides the + button on the %s segment while the tab shows its failed first load (S02)',
    (lensTab) => {
      expect(
        resolveTabsFabAction('/budget', { ...ready, lensTab, coldLoadErrorShown: true }),
      ).toBeUndefined();
    },
  );

  it.each(['/budget/abc', '/settings'])(
    'hides the + button on %s, a path that hides it, whatever the segment',
    (pathname) => {
      expect(resolveTabsFabAction(pathname, { ...ready, lensTab: 'plans' })).toBeUndefined();
      expect(resolveTabsFabAction(pathname, { ...ready, lensTab: 'fiftythirty' })).toBeUndefined();
    },
  );

  it.each(['/dashboard', '/transactions', '/commitments'])(
    'adds a transaction on %s, the budget segment aside',
    (pathname) => {
      expect(resolveTabsFabAction(pathname, { ...ready, lensTab: 'fiftythirty' })).toBe(
        'addTransaction',
      );
      expect(
        resolveTabsFabAction(pathname, {
          lensTab: 'categories',
          emptyMonthPreviewShown: true,
          hasExpenseCategory: false,
          coldLoadErrorShown: true,
        }),
      ).toBe('addTransaction');
    },
  );
});
