import {
  DETAIL_HERO_BAR_TICK_OVERHANG,
  DETAIL_HERO_BAR_TICK_RADIUS,
  DETAIL_HERO_BAR_TICK_WIDTH,
  resolveDetailHeroBarShare,
} from '@/components/ui/detail_hero.geometry';

export interface ListHeroRailTickStyle {
  position: 'absolute';
  left: `${number}%`;
  transform: [{ translateX: number }];
  top: number;
  width: number;
  height: number;
  borderRadius: number;
}

/** A set hex colours the text; absent, the key stays out, since `color: undefined` drops the class colour. */
export function resolveListHeroColorStyle(color: string | undefined): { color?: string } {
  if (color === undefined) return {};
  return { color };
}

/** The rail fill at `pct`, with a set hex as its background; absent, the tone class colours it. */
export function resolveListHeroRailFillStyle(
  pct: number,
  color: string | undefined,
  height: number,
): { height: number; width: `${number}%`; backgroundColor?: string } {
  if (color === undefined) return { height, width: `${pct}%` };
  return { height, width: `${pct}%`, backgroundColor: color };
}

/** `DetailHero`'s tick at `tickPct` of the rail, clamped to it; absent, the rail draws no tick. */
export function resolveListHeroRailTickStyle(
  tickPct: number | undefined,
  railHeight: number,
): ListHeroRailTickStyle | undefined {
  if (tickPct === undefined) return undefined;
  const share = resolveDetailHeroBarShare(tickPct / 100);
  return {
    position: 'absolute',
    left: `${share * 100}%`,
    // Slides back by its share of its own width, so it stays on the track at 0 and 100.
    transform: [{ translateX: -DETAIL_HERO_BAR_TICK_WIDTH * share }],
    top: -DETAIL_HERO_BAR_TICK_OVERHANG,
    width: DETAIL_HERO_BAR_TICK_WIDTH,
    height: railHeight + 2 * DETAIL_HERO_BAR_TICK_OVERHANG,
    borderRadius: DETAIL_HERO_BAR_TICK_RADIUS,
  };
}
