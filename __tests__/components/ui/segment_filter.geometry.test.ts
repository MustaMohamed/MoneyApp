import { resolveSegmentFilterWidth } from '@/components/ui/segment_filter.geometry';
import { TABS_LIST_PADDING } from '@/components/ui/tabs.geometry';
import { Size } from '@/constants/theme';

const BUDGET_TRACK = 392.4;

describe('resolveSegmentFilterWidth', () => {
  it('at font scale 1 keeps the compact segment width', () => {
    expect(resolveSegmentFilterWidth(1)).toBe(Size.filterSegmentCompactWidth);
  });

  it('below font scale 1 never narrows the segment', () => {
    expect(resolveSegmentFilterWidth(0.85)).toBe(Size.filterSegmentCompactWidth);
  });

  it('at font scale 2 doubles the compact segment width', () => {
    expect(resolveSegmentFilterWidth(2)).toBe(2 * Size.filterSegmentCompactWidth);
  });

  it('at font scale 2 fits a three-tab rail inside its track, and at 1 keeps the compact width', () => {
    const inner = BUDGET_TRACK - 2 * TABS_LIST_PADDING;
    const width = resolveSegmentFilterWidth(2, 3, BUDGET_TRACK);

    expect(width).toBe(Math.floor(inner / 3));
    expect(3 * width).toBeLessThanOrEqual(inner);
    expect(resolveSegmentFilterWidth(1, 3, BUDGET_TRACK)).toBe(Size.filterSegmentCompactWidth);
  });

  it('keeps a five-tab rail scrolling at twice its width when its track misses five compact widths by 1 dp', () => {
    const short = 5 * Size.filterSegmentCompactWidth + 2 * TABS_LIST_PADDING - 1;
    const fits = 5 * Math.ceil(Size.filterSegmentCompactWidth) + 2 * TABS_LIST_PADDING;

    expect(resolveSegmentFilterWidth(2, 5, short)).toBe(2 * Size.filterSegmentCompactWidth);
    expect(resolveSegmentFilterWidth(2, 5, fits)).toBe(Math.ceil(Size.filterSegmentCompactWidth));
  });

  it('at font scale 1.5 takes the scaled width on a wide track and the fitted width on a narrower one', () => {
    const scaled = 1.5 * Size.filterSegmentCompactWidth;
    const wide = 3 * scaled + 2 * TABS_LIST_PADDING + 10;
    const narrow = 3 * Size.filterSegmentCompactWidth + 2 * TABS_LIST_PADDING + 60;

    expect(resolveSegmentFilterWidth(1.5, 3, wide)).toBe(scaled);
    expect(resolveSegmentFilterWidth(1.5, 3, narrow)).toBe(
      Math.floor((narrow - 2 * TABS_LIST_PADDING) / 3),
    );
  });

  it('with fill stretches a three-tab rail across its track at font scale 1 and 2', () => {
    const fitted = Math.floor((BUDGET_TRACK - 2 * TABS_LIST_PADDING) / 3);

    expect(fitted).toBeGreaterThan(Size.filterSegmentCompactWidth);
    expect(resolveSegmentFilterWidth(1, 3, BUDGET_TRACK, true)).toBe(fitted);
    expect(resolveSegmentFilterWidth(2, 3, BUDGET_TRACK, true)).toBe(fitted);
  });

  it('with fill keeps the scaled width when its track misses three compact widths', () => {
    const short = 3 * Size.filterSegmentCompactWidth + 2 * TABS_LIST_PADDING - 1;

    expect(resolveSegmentFilterWidth(1, 3, short, true)).toBe(Size.filterSegmentCompactWidth);
    expect(resolveSegmentFilterWidth(2, 3, short, true)).toBe(2 * Size.filterSegmentCompactWidth);
  });
});
