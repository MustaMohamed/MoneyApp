import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useRef } from 'react';
import { Pressable, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import type { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { type SharedValue } from 'react-native-reanimated';

import { Text } from '@/components/ui/text';
import { Colors, FontFamily, Spacing, Type } from '@/constants/theme';
import { ms } from '@/utils/responsive';
import {
  closeAllRows,
  closeRow,
  openRow,
  subscribeToRegistry,
} from '@/utils/swipeable_row_registry';
import { DRAG_CANCEL_DISTANCE } from '@/utils/use_drag_cancelled_press.hook';

import { useRestingActionsHidden } from './swipeable_row.anim';
import { resolveFitLineTextProps } from './text_scale.geometry';

type MaterialIconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export interface SwipeAction {
  key: string;
  label: string;
  icon: MaterialIconName;
  variant: 'neutral' | 'info' | 'destructive' | 'success';
  onPress: () => void;
}

export interface SwipeableRowProps {
  children: React.ReactNode;
  actions: SwipeAction[];
  /** Stable id for the one-open-at-a-time registry. Defaults to a random id. */
  rowId?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
  /** The swipe container's style; its corner radii clip the action tiles. */
  containerStyle?: StyleProp<ViewStyle>;
}

const ACTION_TILE_WIDTH = ms(72);
// Without a set width the label does not shrink at font scale 2.0 and "Remove" breaks mid-word.
const ACTION_LABEL_WIDTH = ACTION_TILE_WIDTH - Spacing.xxs * 2;

const TILE_WHITE = '#FFFFFF'; // White on the blue and red tiles is semantic, not a theme token.

export interface SwipeTileColors {
  background: string;
  icon: string;
  label: string;
}

export function resolveSwipeTileColors(variant: SwipeAction['variant']): SwipeTileColors {
  switch (variant) {
    case 'neutral':
      return {
        background: Colors.dark.surfaceEl,
        icon: Colors.dark.text1,
        label: Colors.dark.text1,
      };
    case 'info':
      return { background: Colors.shared.transferBlue, icon: TILE_WHITE, label: TILE_WHITE };
    case 'destructive':
      return { background: Colors.dark.negative, icon: TILE_WHITE, label: TILE_WHITE };
    case 'success':
      return { background: Colors.dark.positive, icon: Colors.dark.bg, label: Colors.dark.bg };
  }
}

interface SwipeTilesProps {
  actions: SwipeAction[];
  progress: SharedValue<number>;
  width: number;
  onActionPress: (action: SwipeAction) => void;
}

function SwipeTiles({ actions, progress, width, onActionPress }: SwipeTilesProps) {
  const hiddenAtRest = useRestingActionsHidden(progress);
  const { fontScale } = useWindowDimensions();
  const labelText = resolveFitLineTextProps(Type.micro, fontScale);
  return (
    <Animated.View style={[{ width, flexDirection: 'row' }, hiddenAtRest]}>
      {actions.map((action) => {
        const colors = resolveSwipeTileColors(action.variant);
        return (
          <Pressable
            key={action.key}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            onPress={() => onActionPress(action)}
            style={{
              width: ACTION_TILE_WIDTH,
              backgroundColor: colors.background,
              alignItems: 'center',
              justifyContent: 'center',
              gap: Spacing.xxs,
            }}
          >
            <MaterialCommunityIcons name={action.icon} size={ms(22)} color={colors.icon} />
            <Text
              {...labelText}
              style={{
                ...labelText.style,
                width: ACTION_LABEL_WIDTH,
                fontFamily: FontFamily.interMedium,
                textAlign: 'center',
                color: colors.label,
              }}
            >
              {action.label}
            </Text>
          </Pressable>
        );
      })}
    </Animated.View>
  );
}

let _idCounter = 0;
// Callers must pass a stable `rowId` for list rows; this fallback dies on reload or recycling.
function genId(): string {
  _idCounter += 1;
  return `swipeable-row-${_idCounter}`;
}

export function SwipeableRow({
  children,
  actions,
  rowId: rowIdProp,
  disabled = false,
  accessibilityLabel,
  containerStyle,
}: SwipeableRowProps): React.ReactElement {
  const rowId = useRef(rowIdProp ?? genId()).current;
  const swipeableRef = useRef<SwipeableMethods>(null);
  const totalWidth = actions.length * ACTION_TILE_WIDTH;

  useEffect(() => {
    const unsub = subscribeToRegistry((activeId) => {
      if (activeId !== rowId) swipeableRef.current?.close();
    });
    return unsub;
  }, [rowId]);

  const handleSwipeOpen = useCallback(() => {
    openRow(rowId);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [rowId]);

  const handleSwipeClose = useCallback(() => {
    closeRow(rowId);
  }, [rowId]);

  const handleActionPress = useCallback(
    (action: SwipeAction) => {
      swipeableRef.current?.close();
      closeRow(rowId);
      action.onPress();
    },
    [rowId],
  );

  const renderRightActions = useCallback(
    (progress: SharedValue<number>) => (
      <SwipeTiles
        actions={actions}
        progress={progress}
        width={totalWidth}
        onActionPress={handleActionPress}
      />
    ),
    [actions, handleActionPress, totalWidth],
  );

  // `ReanimatedSwipeable` does not forward accessibility props; the wrapper `View` carries them.
  return (
    <View
      accessible={true}
      accessibilityRole="none"
      accessibilityLabel={accessibilityLabel}
      accessibilityActions={actions.map((a) => ({ name: a.key, label: a.label }))}
      onAccessibilityAction={(event: { nativeEvent: { actionName: string } }) => {
        const action = actions.find((a) => a.key === event.nativeEvent.actionName);
        if (action) handleActionPress(action);
      }}
    >
      <ReanimatedSwipeable
        ref={swipeableRef}
        containerStyle={containerStyle}
        enabled={!disabled}
        renderRightActions={renderRightActions}
        rightThreshold={ACTION_TILE_WIDTH * 0.4}
        dragOffsetFromLeft={DRAG_CANCEL_DISTANCE}
        dragOffsetFromRight={-DRAG_CANCEL_DISTANCE}
        onSwipeableOpen={handleSwipeOpen}
        onSwipeableClose={handleSwipeClose}
        overshootRight={false}
        friction={2}
      >
        {children}
      </ReanimatedSwipeable>
    </View>
  );
}

/** Close every open row; call from a list's `onScrollBeginDrag`. */
export { closeAllRows };
