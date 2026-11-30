import { PressableFeedback, Skeleton, Typography } from 'heroui-native';
import React from 'react';
import { View, useWindowDimensions } from 'react-native';

import { FLOW_CLASS, type PolaritySignal } from '@/components/ui/flow_polarity';
import { HeroShell } from '@/components/ui/hero_shell';
import { HERO_SHELL_MARGIN_BOTTOM } from '@/components/ui/hero_shell.geometry';
import {
  resolveListHeroColorStyle,
  resolveListHeroRailFillStyle,
  resolveListHeroRailTickStyle,
} from '@/components/ui/list_hero.helpers';
import { type ListHeroGeometry, resolveListHeroGeometry } from '@/components/ui/list_text.geometry';
import { StatusCounter, type StatusCounterProps } from '@/components/ui/status_counter';
import {
  HIT_SLOP_UNCLIPPED_STYLE,
  Size,
  Spacing,
  lineHeightFor,
  touchFloorHitSlop,
} from '@/constants/theme';

export type ListHeroMode = 'skeleton' | 'loaded';

export type ListHeroColumnAlign = 'left' | 'center' | 'right';

export type ListHeroRailTone = 'success' | 'danger' | 'gold';

export interface ListHeroColumnModel {
  label: string;
  value: string;
  align: ListHeroColumnAlign;
  polarity: PolaritySignal;
  /** A hex; absent, the polarity class colours the value. */
  valueColor?: string;
  /** Present, the column is a button. */
  onPress?: () => void;
  /** Absent, the column reads its label and value. */
  accessibilityLabel?: string;
}

/** A hex `color` replaces the tone class. */
export type ListHeroRailModel = {
  /** 0 to 100. */
  pct: number;
  accessibilityLabel: string;
  /** 0 to 100; absent, the rail draws no tick. */
  tickPct?: number;
} & ({ tone: ListHeroRailTone; color?: undefined } | { color: string; tone?: undefined });

export interface ListHeroCounterModel {
  icon: StatusCounterProps['icon'];
  color: string;
  value: string;
  accessibilityLabel: string;
}

export interface ListHeroModel {
  mode: ListHeroMode;
  title: string;
  monthLabel: string;
  amount: string;
  currencyCode: string;
  amountAccessibilityLabel: string;
  /** A hex for the amount alone; absent, the amount draws in the foreground. */
  amountColor?: string;
  columns: readonly ListHeroColumnModel[];
  rail: ListHeroRailModel;
  /** Absent, the hero draws no counters row. */
  counters?: readonly ListHeroCounterModel[];
}

// The tab's month row owns the space above the hero; 0 and not dropped, since `HeroShell`'s frame defaults to a top margin.
const HERO_SHELL_STYLE = { marginTop: 0, marginBottom: HERO_SHELL_MARGIN_BOTTOM } as const;
const HERO_BODY_STYLE = { gap: Spacing.sm } as const;
const COLUMNS_ROW_STYLE = { flexDirection: 'row', gap: Spacing.xs } as const;
const COUNTERS_ROW_STYLE = {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
} as const;

// Aligned by the column, not `textAlign`: Android draws a right-aligned ellipsised line past its box's leading edge.
const COLUMN_ALIGN: Record<ListHeroColumnAlign, 'flex-start' | 'center' | 'flex-end'> = {
  left: 'flex-start',
  center: 'center',
  right: 'flex-end',
};

const RAIL_FILL_CLASS: Record<ListHeroRailTone, string> = {
  success: 'bg-success rounded-full',
  danger: 'bg-danger rounded-full',
  gold: 'bg-gold-600 rounded-full',
};

function HeroColumn({
  column,
  geometry,
}: {
  column: ListHeroColumnModel;
  geometry: ListHeroGeometry;
}): React.ReactElement {
  const accessibilityLabel = column.accessibilityLabel ?? `${column.label} ${column.value}`;
  const style = { flex: 1, gap: Spacing.xxxs, alignItems: COLUMN_ALIGN[column.align] };
  const content = (
    <>
      <Typography
        allowFontScaling={false}
        numberOfLines={1}
        className="font-inter text-foreground/55"
        style={{ fontSize: geometry.micro, lineHeight: lineHeightFor(geometry.micro) }}
      >
        {column.label}
      </Typography>
      <Typography
        allowFontScaling={false}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        className={`font-sora-semibold tabular-nums ${FLOW_CLASS[column.polarity]}`}
        style={{
          fontSize: geometry.body,
          lineHeight: lineHeightFor(geometry.body),
          ...resolveListHeroColorStyle(column.valueColor),
        }}
      >
        {column.value}
      </Typography>
    </>
  );
  if (column.onPress === undefined) {
    return (
      <View accessible accessibilityLabel={accessibilityLabel} style={style}>
        {content}
      </View>
    );
  }
  return (
    <PressableFeedback
      onPress={column.onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={touchFloorHitSlop(geometry.columns)}
      style={{ ...style, ...HIT_SLOP_UNCLIPPED_STYLE }}
    >
      {content}
    </PressableFeedback>
  );
}

function HeroRail({
  rail,
  geometry,
}: {
  rail: ListHeroRailModel;
  geometry: ListHeroGeometry;
}): React.ReactElement {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={rail.accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: rail.pct }}
      className="bg-default/40 overflow-hidden rounded-full"
      style={{ height: geometry.rail }}
    >
      <View
        className={rail.color === undefined ? RAIL_FILL_CLASS[rail.tone] : 'rounded-full'}
        style={resolveListHeroRailFillStyle(rail.pct, rail.color, geometry.rail)}
      />
    </View>
  );
}

function HeroSkeleton({
  columns,
  counters,
  geometry,
  testID,
}: {
  columns: readonly ListHeroColumnModel[];
  counters: readonly ListHeroCounterModel[] | undefined;
  geometry: ListHeroGeometry;
  testID: string;
}): React.ReactElement {
  return (
    <View testID={testID} className="px-4 py-4" style={HERO_BODY_STYLE}>
      <Skeleton className="w-2/5 rounded-md" style={{ height: geometry.header }} />
      <Skeleton className="w-1/2 rounded-md" style={{ height: geometry.amount }} />
      <View style={COLUMNS_ROW_STYLE}>
        {columns.map((_column, index) => (
          <Skeleton
            key={index}
            className="rounded-md"
            style={{ flex: 1, height: geometry.columns }}
          />
        ))}
      </View>
      <Skeleton className="w-full rounded-full" style={{ height: geometry.rail }} />
      {counters !== undefined && (
        <View style={[COUNTERS_ROW_STYLE, { height: geometry.counters }]}>
          {counters.map((counter, index) => (
            <View key={index} accessible accessibilityLabel={counter.accessibilityLabel}>
              <Skeleton
                className="rounded-md"
                style={{
                  width: Size.statusCounterIcon + Spacing.xxs + geometry.micro,
                  height: geometry.counters,
                }}
              />
            </View>
          ))}
        </View>
      )}
      <Skeleton className="w-3/5 rounded-md" style={{ height: geometry.caption }} />
    </View>
  );
}

export function ListHeroCaptionFitLine({
  geometry,
  children,
}: {
  geometry: ListHeroGeometry;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <Typography
      allowFontScaling={false}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.75}
      className="font-inter text-foreground/55"
      style={{ flex: 1, fontSize: geometry.chip, lineHeight: lineHeightFor(geometry.chip) }}
    >
      {children}
    </Typography>
  );
}

export function ListHeroCaptionFixedLine({
  geometry,
  children,
}: {
  geometry: ListHeroGeometry;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <Typography
      allowFontScaling={false}
      numberOfLines={1}
      className="font-inter text-foreground/55"
      style={{
        flexShrink: 0,
        fontSize: geometry.chip,
        lineHeight: lineHeightFor(geometry.chip),
      }}
    >
      {children}
    </Typography>
  );
}

export function ListHero({
  model,
  renderCaption,
  testID,
}: {
  model: ListHeroModel;
  renderCaption: (geometry: ListHeroGeometry) => React.ReactNode;
  testID: string;
}): React.ReactElement {
  const geometry = resolveListHeroGeometry(useWindowDimensions().fontScale);
  const railTickStyle = resolveListHeroRailTickStyle(model.rail.tickPct, geometry.rail);
  if (model.mode === 'skeleton') {
    return (
      <HeroShell style={HERO_SHELL_STYLE}>
        <HeroSkeleton
          columns={model.columns}
          counters={model.counters}
          geometry={geometry}
          testID={`${testID}-skeleton`}
        />
      </HeroShell>
    );
  }

  return (
    <HeroShell style={HERO_SHELL_STYLE}>
      <View testID={testID} className="px-4 py-4" style={HERO_BODY_STYLE}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: Spacing.xs,
            height: geometry.header,
          }}
        >
          <Typography
            allowFontScaling={false}
            numberOfLines={1}
            className="font-sora-semibold text-foreground/70"
            style={{
              flex: 1,
              fontSize: geometry.overline,
              lineHeight: lineHeightFor(geometry.overline),
            }}
          >
            {model.title}
          </Typography>
          <Typography
            allowFontScaling={false}
            numberOfLines={1}
            className="font-sora-semibold text-foreground/70"
            style={{ fontSize: geometry.overline, lineHeight: lineHeightFor(geometry.overline) }}
          >
            {model.monthLabel}
          </Typography>
        </View>

        {/* A container `gap`, not a `marginLeft` on a nested Text: RN Android drops margins on inline text. */}
        <View
          accessible
          accessibilityLabel={model.amountAccessibilityLabel}
          style={{
            flexDirection: 'row',
            alignItems: 'baseline',
            gap: Spacing.xs,
            height: geometry.amount,
          }}
        >
          <Typography
            allowFontScaling={false}
            numberOfLines={1}
            className="font-sora-bold text-foreground tabular-nums"
            style={{
              flexShrink: 1,
              fontSize: geometry.hero,
              lineHeight: lineHeightFor(geometry.hero),
              ...resolveListHeroColorStyle(model.amountColor),
            }}
          >
            {model.amount}
          </Typography>
          <Typography
            allowFontScaling={false}
            className="font-sora-semibold text-foreground/70"
            style={{
              flexShrink: 0,
              fontSize: geometry.subhead,
              lineHeight: lineHeightFor(geometry.subhead),
            }}
          >
            {model.currencyCode}
          </Typography>
        </View>

        <View style={[COLUMNS_ROW_STYLE, { height: geometry.columns }]}>
          {model.columns.map((column, index) => (
            <HeroColumn key={index} column={column} geometry={geometry} />
          ))}
        </View>

        {railTickStyle === undefined ? (
          <HeroRail rail={model.rail} geometry={geometry} />
        ) : (
          <View style={{ height: geometry.rail }}>
            <HeroRail rail={model.rail} geometry={geometry} />
            <View
              className="bg-foreground/80"
              style={railTickStyle}
              testID={`${testID}-rail-tick`}
            />
          </View>
        )}

        {model.counters !== undefined && (
          <View style={[COUNTERS_ROW_STYLE, { height: geometry.counters }]}>
            {model.counters.map((counter, index) => (
              <StatusCounter
                key={index}
                icon={counter.icon}
                color={counter.color}
                value={counter.value}
                fontSize={geometry.micro}
                accessibilityLabel={counter.accessibilityLabel}
              />
            ))}
          </View>
        )}

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: Spacing.xs,
            height: geometry.caption,
          }}
        >
          {renderCaption(geometry)}
        </View>
      </View>
    </HeroShell>
  );
}
