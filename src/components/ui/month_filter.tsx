import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { PressableFeedback } from 'heroui-native';
import { type Insets, View, type ViewStyle, useWindowDimensions } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, HIT_SLOP_UNCLIPPED_STYLE, Size, Spacing } from '@/constants/theme';

import {
  MONTH_PICKER_CELL_GAP,
  MONTH_PICKER_GRID_EDGE,
  MONTH_PICKER_GRID_GAP,
  MONTH_PICKER_YEAR_ROW_GAP,
  MONTH_ROW_GAP,
  resolveMonthPillGeometry,
  resolveMonthStepHitSlop,
} from './month_filter.geometry';
import { type MonthFilterProps, useMonthFilter } from './month_filter.hook';
import { Sheet } from './sheet';
import { Text } from './text';
import { useTouchFloorGridHitSlop } from './touch_floor.hook';

interface IconButtonProps {
  icon: 'chevron-left' | 'chevron-right';
  accessibilityLabel: string;
  onPress: () => void;
  testID?: string;
  size: number;
  hitSlop: Insets;
  style?: ViewStyle;
}

function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  testID,
  size,
  hitSlop,
  style,
}: IconButtonProps) {
  return (
    <PressableFeedback
      testID={testID}
      onPress={onPress}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className="bg-default/60 items-center justify-center rounded-full"
      style={[{ height: size, width: size }, style]}
    >
      <MaterialCommunityIcons name={icon} size={20} color={Colors.dark.text1} />
    </PressableFeedback>
  );
}

export function MonthFilter(props: MonthFilterProps) {
  const monthFilter = useMonthFilter(props);
  const showStepButtons = props.showStepButtons ?? true;
  const pill = resolveMonthPillGeometry(useWindowDimensions().fontScale);
  const cellTouch = useTouchFloorGridHitSlop(MONTH_PICKER_GRID_GAP, MONTH_PICKER_GRID_EDGE);

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: MONTH_ROW_GAP }}>
        {showStepButtons && (
          <IconButton
            testID="month-filter-previous"
            icon="chevron-left"
            accessibilityLabel={Strings.monthFilterPreviousA11y}
            onPress={monthFilter.onPreviousMonth}
            size={pill.height}
            hitSlop={resolveMonthStepHitSlop(props.rowHitSlop, pill.height, 'previous')}
            style={HIT_SLOP_UNCLIPPED_STYLE}
          />
        )}
        <PressableFeedback
          testID="month-filter-open"
          onPress={monthFilter.onOpenPicker}
          hitSlop={props.rowHitSlop}
          accessibilityRole="button"
          accessibilityLabel={monthFilter.state.openPickerAccessibilityLabel}
          className="bg-accent flex-1 items-center justify-center rounded-full px-2.5"
          style={{ height: pill.height }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xxs }}>
            <Text
              numberOfLines={1}
              allowFontScaling={false}
              className="font-sora-bold text-accent-foreground"
              style={{ ...pill.label, flexShrink: 1 }}
            >
              {monthFilter.state.selectedLabel}
            </Text>
            <MaterialCommunityIcons
              name="chevron-down"
              size={14}
              color={Colors.shared.midnightBlue}
            />
          </View>
        </PressableFeedback>
        {showStepButtons && (
          <IconButton
            testID="month-filter-next"
            icon="chevron-right"
            accessibilityLabel={Strings.monthFilterNextA11y}
            onPress={monthFilter.onNextMonth}
            size={pill.height}
            hitSlop={resolveMonthStepHitSlop(props.rowHitSlop, pill.height, 'next')}
            style={HIT_SLOP_UNCLIPPED_STYLE}
          />
        )}
      </View>

      <Sheet
        isOpen={monthFilter.state.isPickerOpen}
        onOpenChange={monthFilter.onPickerOpenChange}
        title={Strings.monthPickerTitle}
        fitContent
      >
        <View style={{ paddingHorizontal: Spacing.md, paddingBottom: Spacing.lg }}>
          <View
            testID="month-picker-year-row"
            onLayout={monthFilter.onYearRowLayout}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: MONTH_PICKER_YEAR_ROW_GAP,
            }}
          >
            <IconButton
              icon="chevron-left"
              accessibilityLabel={Strings.monthPickerPreviousYearA11y}
              onPress={monthFilter.onPreviousPickerYear}
              size={Size.monthYearStepTrack}
              hitSlop={monthFilter.state.yearStepHitSlop.previous}
              style={HIT_SLOP_UNCLIPPED_STYLE}
            />
            <Text className="font-sora-bold text-foreground text-[17px]">
              {monthFilter.state.pickerYear}
            </Text>
            <IconButton
              icon="chevron-right"
              accessibilityLabel={Strings.monthPickerNextYearA11y}
              onPress={monthFilter.onNextPickerYear}
              size={Size.monthYearStepTrack}
              hitSlop={monthFilter.state.yearStepHitSlop.next}
              style={HIT_SLOP_UNCLIPPED_STYLE}
            />
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: MONTH_PICKER_CELL_GAP }}>
            {monthFilter.state.pickerMonths.map((month) => (
              <PressableFeedback
                key={month.key}
                {...cellTouch.item(month.key)}
                onPress={month.onPress}
                accessibilityRole="button"
                accessibilityLabel={month.accessibilityLabel}
                accessibilityState={month.accessibilityState}
                style={{ width: '31.5%', ...HIT_SLOP_UNCLIPPED_STYLE }}
                className={month.buttonClassName}
              >
                <Text className={month.labelClassName}>{month.label}</Text>
              </PressableFeedback>
            ))}
          </View>
        </View>
      </Sheet>
    </>
  );
}

export type { MonthFilterProps };
