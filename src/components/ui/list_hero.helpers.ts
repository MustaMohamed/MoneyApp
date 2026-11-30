import {
  type DetailHeroBarTickStyle,
  resolveDetailHeroBarTickStyle,
} from '@/components/ui/detail_hero.geometry';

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
): DetailHeroBarTickStyle | undefined {
  if (tickPct === undefined) return undefined;
  return resolveDetailHeroBarTickStyle(tickPct / 100, railHeight);
}
