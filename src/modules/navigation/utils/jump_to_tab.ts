import { router } from 'expo-router';
import {
  type NavigationProp,
  type NavigationState,
  StackActions,
} from 'expo-router/react-navigation';

import { backgroundTabPushedStackKey } from '../domain/stacked_route';

type AppStackNavigation = Pick<NavigationProp<ReactNavigation.RootParamList>, 'dispatch'> & {
  getState: () => NavigationState | undefined;
  getParent?: () => AppStackNavigation | undefined;
};

function appStackOf(navigation: AppStackNavigation): AppStackNavigation {
  for (let current: AppStackNavigation | undefined = navigation; current;) {
    if (current.getState()?.routes.some((route) => route.name === '(tabs)')) return current;
    current = current.getParent?.();
  }
  return navigation;
}

/** Lands on `tabName`'s list. Only the `(app)` Stack's state shows a background tab, so a screen inside a tab's own Stack reaches it through `getParent`. */
export function jumpToTab(
  navigation: AppStackNavigation,
  tabName: 'transactions' | 'commitments',
): void {
  const tabHref = `/(app)/(tabs)/${tabName}` as const;
  // From another tab the landing pushes a second list over the tab's own detail, so that Stack pops first.
  const appStack = appStackOf(navigation);
  const tabStack = backgroundTabPushedStackKey(appStack.getState(), tabName);
  if (tabStack !== undefined) {
    appStack.dispatch({ ...StackActions.popToTop(), target: tabStack });
  }
  const tabs = appStack.getState()?.routes.find((route) => route.name === '(tabs)')?.state;
  const onAnotherTab = tabs !== undefined && tabs.routes[tabs.index ?? 0]?.name !== tabName;
  // From inside another tab's own Stack the `POP_TO` targets the tab navigator, which ignores it, so the tab switches first.
  if (appStack !== navigation && onAnotherTab) router.navigate(tabHref);
  // The second `dismissTo` pops the landed tab's own Stack, where the href only diverges once the first has run.
  router.dismissTo(tabHref);
  router.dismissTo(tabHref);
}
