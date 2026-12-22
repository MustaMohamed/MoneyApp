import { render } from '@testing-library/react-native';
import { createElement } from 'react';

import { HERO_PILL_HEIGHT, SelectablePill } from '@/components/ui/chip';
import {
  CHIP_MD_PADDING_BLOCK,
  SELECTABLE_PILL_ADORNED_PADDING_BLOCK,
  SELECTABLE_PILL_PADDING_BLOCK,
  resolveHeroPillGeometry,
  resolveSelectablePillHeight,
  resolveSuccessChipGeometry,
} from '@/components/ui/chip.geometry';
import { scaledTextStyle } from '@/components/ui/text_scale.geometry';
import { HIT_SLOP_UNCLIPPED_STYLE, Size, Spacing, Type, lineHeightFor } from '@/constants/theme';

const CAPTION_AT_ONE = { fontSize: Type.caption, lineHeight: lineHeightFor(Type.caption) };

describe('resolveSuccessChipGeometry', () => {
  it('MA-162: at font scale 1 the chip is Size.compactChipHeight with the Type.caption pair', () => {
    expect(resolveSuccessChipGeometry(1)).toEqual({
      height: Size.compactChipHeight,
      label: CAPTION_AT_ONE,
    });
  });

  it('MA-162: at font scale 2 the chip is its scaled label line inside the md padding', () => {
    const g = resolveSuccessChipGeometry(2);
    const label = scaledTextStyle(Type.caption, 2);

    expect(g.label).toEqual(label);
    expect(g.height).toBe(label.lineHeight + 2 * CHIP_MD_PADDING_BLOCK);
    expect(g.height).toBeGreaterThan(Size.compactChipHeight);
  });
});

describe('resolveHeroPillGeometry', () => {
  it('MA-162: at font scale 1 the pill is HERO_PILL_HEIGHT with the Type.caption pair', () => {
    expect(resolveHeroPillGeometry(1)).toEqual({
      height: HERO_PILL_HEIGHT,
      label: CAPTION_AT_ONE,
    });
  });

  it('MA-162: at font scale 2 the pill is its scaled label line inside its own padding', () => {
    const g = resolveHeroPillGeometry(2);
    const label = scaledTextStyle(Type.caption, 2);

    expect(g.label).toEqual(label);
    expect(g.height).toBe(2 * Spacing.xxs + label.lineHeight);
  });

  it('MA-173: a floor above the line box is the height, a floor below it leaves the line box', () => {
    const lineBox = 2 * Spacing.xxs + scaledTextStyle(Type.caption, 2).lineHeight;

    expect(resolveHeroPillGeometry(2, lineBox + 1).height).toBe(lineBox + 1);
    expect(resolveHeroPillGeometry(2, lineBox - 1).height).toBe(lineBox);
  });
});

describe('resolveSelectablePillHeight', () => {
  it.each([1, 2])(
    'MA-360: at font scale %p an adorned pill is 4 dp taller than a bare one',
    (fontScale) => {
      const adorned = resolveSelectablePillHeight(fontScale, SELECTABLE_PILL_ADORNED_PADDING_BLOCK);
      const bare = resolveSelectablePillHeight(fontScale, SELECTABLE_PILL_PADDING_BLOCK);

      expect(adorned - bare).toBeCloseTo(4, 5);
    },
  );

  it('MA-360: the pill grows with the font scale', () => {
    expect(resolveSelectablePillHeight(2, SELECTABLE_PILL_PADDING_BLOCK)).toBeGreaterThan(
      resolveSelectablePillHeight(1, SELECTABLE_PILL_PADDING_BLOCK),
    );
  });
});

describe('SelectablePill', () => {
  it('MA-236: unclips its root only when it takes a hit slop, so RNGH reaches a slop past its box', async () => {
    const props = { label: 'Days', selected: false, onPress: jest.fn() };
    const view = await render(createElement(SelectablePill, { ...props, hitSlop: { top: 4 } }));

    expect(view.getByLabelText('Days')).toHaveStyle(HIT_SLOP_UNCLIPPED_STYLE);

    await view.rerender(createElement(SelectablePill, props));

    expect(view.getByLabelText('Days')).not.toHaveStyle(HIT_SLOP_UNCLIPPED_STYLE);
  });
});
