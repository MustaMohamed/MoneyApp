import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  LongPressGestureHandler,
  State,
  type HandlerStateChangeEvent,
  type LongPressGestureHandlerEventPayload,
} from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
} from 'react-native-reanimated';

import { useFabMenuBack } from '@/components/ui/fab_menu_back.hook';
import { Text } from '@/components/ui/text';
import { Strings } from '@/constants/strings';
import { Colors, FontFamily, Radius, Size, Spacing, Type, lineHeightFor } from '@/constants/theme';
import { GoldTokens } from '@/constants/theme_tokens';
import { toIconName } from '@/utils/icon_name_guard';
import { ms } from '@/utils/responsive';

export interface FABPrimaryAction {
  label: string;
  onPress: () => void;
}

export interface FABProps {
  onAddTransaction: () => void;
  onAddAccount: () => void;
  onAddCommitment: () => void;
  /** Pass true when pathname starts with `/settings`. */
  hidden?: boolean;
  /** Bottom offset from the bottom of the screen in dp. Caller provides tab bar height + 16. */
  bottomOffset?: number;
  /** Replaces the tap's add transaction and the button's label; the long-press menu stays. */
  primaryAction?: FABPrimaryAction;
}

// Duration for close animation: 3 items × 40ms stagger + ~150ms anim + 10ms buffer.
const CLOSE_DURATION_MS = 280;

// Mounted only by `app/(app)/(tabs)/_layout.tsx`; a screen must never mount its own.
// TODO(S2): migrate `LongPressGestureHandler` to the RNGH v2 `Gesture.LongPress()` API.
export function FAB({
  onAddTransaction,
  onAddAccount,
  onAddCommitment,
  hidden = false,
  bottomOffset = ms(80),
  primaryAction,
}: FABProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuClosing, setMenuClosing] = useState(false);

  const rotation = useSharedValue(0);
  const scrimOpacity = useSharedValue(0);

  // Declared one by one at top level: no hooks in loops or conditionals.
  const item0TranslateY = useSharedValue(20);
  const item0Opacity = useSharedValue(0);
  const item1TranslateY = useSharedValue(20);
  const item1Opacity = useSharedValue(0);
  const item2TranslateY = useSharedValue(20);
  const item2Opacity = useSharedValue(0);

  const rotateStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: scrimOpacity.value,
  }));

  const item0Style = useAnimatedStyle(() => ({
    transform: [{ translateY: item0TranslateY.value }],
    opacity: item0Opacity.value,
  }));

  const item1Style = useAnimatedStyle(() => ({
    transform: [{ translateY: item1TranslateY.value }],
    opacity: item1Opacity.value,
  }));

  const item2Style = useAnimatedStyle(() => ({
    transform: [{ translateY: item2TranslateY.value }],
    opacity: item2Opacity.value,
  }));

  const itemAnimValues = [
    { translateY: item0TranslateY, opacity: item0Opacity, animStyle: item0Style },
    { translateY: item1TranslateY, opacity: item1Opacity, animStyle: item1Style },
    { translateY: item2TranslateY, opacity: item2Opacity, animStyle: item2Style },
  ];

  const openMenu = useCallback(() => {
    setMenuOpen(true);
    rotation.value = withTiming(45, { duration: 200 });
    scrimOpacity.value = withTiming(0.5, { duration: 200 });
    itemAnimValues.forEach(({ translateY, opacity }, index) => {
      translateY.value = withDelay(index * 40, withSpring(0, { mass: 0.8, stiffness: 180 }));
      opacity.value = withDelay(index * 40, withTiming(1, { duration: 150 }));
    });
    // `useSharedValue` values are stable refs, so an empty deps array is correct.
  }, []); // oxlint-disable-line react-hooks/exhaustive-deps

  const closeMenu = useCallback(() => {
    setMenuClosing(true);
    rotation.value = withTiming(0, { duration: 200 });
    scrimOpacity.value = withTiming(0, { duration: 200 });
    itemAnimValues.forEach(({ translateY, opacity }, index) => {
      const reverseIndex = 2 - index;
      translateY.value = withDelay(
        reverseIndex * 40,
        withSpring(20, { mass: 0.8, stiffness: 180 }),
      );
      opacity.value = withDelay(reverseIndex * 40, withTiming(0, { duration: 150 }));
    });
    // Delay state change to let close animation finish (see `CLOSE_DURATION_MS`).
    setTimeout(() => {
      setMenuOpen(false);
      setMenuClosing(false);
    }, CLOSE_DURATION_MS);
    // `useSharedValue` values are stable refs, so an empty deps array is correct.
  }, []); // oxlint-disable-line react-hooks/exhaustive-deps

  // Back closes only a visible menu that is not already closing, so the next Back navigates.
  useFabMenuBack(menuOpen && !menuClosing && !hidden, closeMenu);

  const onLongPress = useCallback(
    (event: HandlerStateChangeEvent<LongPressGestureHandlerEventPayload>) => {
      if (event.nativeEvent.state === State.ACTIVE) {
        if (!menuOpen) openMenu();
      }
    },
    [menuOpen, openMenu],
  );

  const onFABPress = useCallback(() => {
    if (menuOpen) {
      closeMenu();
    } else if (primaryAction) {
      primaryAction.onPress();
    } else {
      onAddTransaction();
    }
  }, [menuOpen, closeMenu, onAddTransaction, primaryAction]);

  interface MenuItem {
    testID: string;
    label: string;
    icon: string;
    onPress: () => void;
  }

  const menuItems: MenuItem[] = [
    {
      testID: 'fab-menu-item-0',
      label: Strings.fabMenuAddTransaction,
      icon: 'swap-horizontal',
      onPress: onAddTransaction,
    },
    {
      testID: 'fab-menu-item-1',
      label: Strings.fabMenuAddAccount,
      icon: 'bank',
      onPress: onAddAccount,
    },
    {
      testID: 'fab-menu-item-2',
      label: Strings.fabMenuAddCommitment,
      icon: 'calendar-check',
      onPress: onAddCommitment,
    },
  ];

  return (
    // `box-none` lets touches through to the tabs when closed; the scrim captures them when open.
    <View
      testID="fab-root"
      style={[StyleSheet.absoluteFill, hidden && styles.hidden]}
      pointerEvents={hidden ? 'none' : 'box-none'}
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.scrim, scrimStyle]}
        pointerEvents={menuOpen ? 'auto' : 'none'}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={closeMenu} />
      </Animated.View>

      <View
        testID="fab-container"
        style={[styles.container, { bottom: bottomOffset }]}
        pointerEvents="box-none"
      >
        {menuOpen &&
          menuItems.map((item, index) => {
            const { animStyle } = itemAnimValues[index];
            return (
              <Animated.View key={item.testID} style={[styles.menuItem, animStyle]}>
                <Pressable
                  testID={item.testID}
                  onPress={() => {
                    closeMenu();
                    item.onPress();
                  }}
                  style={styles.menuPill}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                >
                  <MaterialCommunityIcons
                    name={toIconName(item.icon, 'dots-horizontal')}
                    size={ms(18)}
                    color={Colors.dark.text1}
                  />
                  <Text style={styles.menuLabel}>{item.label}</Text>
                </Pressable>
              </Animated.View>
            );
          })}

        {/* oxlint-disable-next-line typescript/no-deprecated -- Gesture.LongPress() requires GestureDetector which conflicts with the nested Pressable onPress handler; full migration deferred to §9 RNGH cleanup */}
        <LongPressGestureHandler onHandlerStateChange={onLongPress} minDurationMs={500}>
          <Pressable
            testID="fab-button"
            onPress={onFABPress}
            style={styles.fab}
            accessibilityRole="button"
            accessibilityLabel={primaryAction?.label ?? Strings.fabAddAccessibility}
          >
            <LinearGradient
              colors={[GoldTokens[500], GoldTokens[600]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
            <Animated.View style={rotateStyle}>
              <MaterialCommunityIcons
                name="plus"
                size={ms(28)}
                color={Colors.shared.midnightBlue}
              />
            </Animated.View>
          </Pressable>
        </LongPressGestureHandler>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: {
    opacity: 0,
  },
  scrim: {
    backgroundColor: Colors.shared.midnightBlue,
  },
  container: {
    position: 'absolute',
    alignSelf: 'center',
    alignItems: 'center',
  },
  menuItem: {
    marginBottom: Spacing.xs,
  },
  menuPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surfaceEl,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    gap: Spacing.xs,
  },
  menuLabel: {
    color: Colors.dark.text1,
    fontSize: Type.body,
    lineHeight: lineHeightFor(Type.body),
    fontFamily: FontFamily.interMedium,
  },
  fab: {
    width: Size.fab,
    height: Size.fab,
    borderRadius: Size.fab / 2,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    elevation: 4,
    shadowColor: Colors.shared.midnightBlue,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
});
