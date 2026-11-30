import {
  DETAIL_HERO_BAR_TICK_OVERHANG,
  DETAIL_HERO_BAR_TICK_RADIUS,
  DETAIL_HERO_BAR_TICK_WIDTH,
} from '@/components/ui/detail_hero.geometry';
import {
  resolveListHeroColorStyle,
  resolveListHeroRailFillStyle,
  resolveListHeroRailTickStyle,
} from '@/components/ui/list_hero.helpers';

const HEX = '#E0B341';
const RAIL_HEIGHT = 6;

describe('resolveListHeroColorStyle', () => {
  it('leaves the color key out when no colour is set', () => {
    expect(resolveListHeroColorStyle(undefined)).toStrictEqual({});
  });

  it('carries a set hex as the color', () => {
    expect(resolveListHeroColorStyle(HEX)).toStrictEqual({ color: HEX });
  });
});

describe('resolveListHeroRailFillStyle', () => {
  it.each([0, 62, 100])(
    'draws a %s%% fill with no backgroundColor key when no colour is set',
    (pct) => {
      expect(resolveListHeroRailFillStyle(pct, undefined, RAIL_HEIGHT)).toStrictEqual({
        height: RAIL_HEIGHT,
        width: `${pct}%`,
      });
    },
  );

  it('adds the set hex as the backgroundColor', () => {
    expect(resolveListHeroRailFillStyle(62, HEX, RAIL_HEIGHT)).toStrictEqual({
      height: RAIL_HEIGHT,
      width: '62%',
      backgroundColor: HEX,
    });
  });
});

describe('resolveListHeroRailTickStyle', () => {
  it('draws no tick when no tick share is set', () => {
    expect(resolveListHeroRailTickStyle(undefined, RAIL_HEIGHT)).toBeUndefined();
  });

  it.each([
    [0, '0%', 0],
    [47, '47%', 0.47],
    [100, '100%', 1],
    [130, '100%', 1],
    [Number.NaN, '0%', 0],
  ])('places a tick at %s as left %s, sliding back by its share %s', (tickPct, left, share) => {
    expect(resolveListHeroRailTickStyle(tickPct, RAIL_HEIGHT)).toStrictEqual({
      position: 'absolute',
      left,
      transform: [
        { translateX: expect.closeTo(-DETAIL_HERO_BAR_TICK_WIDTH * share, 6) as unknown },
      ],
      top: -DETAIL_HERO_BAR_TICK_OVERHANG,
      width: DETAIL_HERO_BAR_TICK_WIDTH,
      height: RAIL_HEIGHT + 2 * DETAIL_HERO_BAR_TICK_OVERHANG,
      borderRadius: DETAIL_HERO_BAR_TICK_RADIUS,
    });
  });

  it('sizes the tick from the rail height it is given', () => {
    const tall = RAIL_HEIGHT * 2;

    expect(resolveListHeroRailTickStyle(47, tall)?.height).toBe(
      tall + 2 * DETAIL_HERO_BAR_TICK_OVERHANG,
    );
  });
});
