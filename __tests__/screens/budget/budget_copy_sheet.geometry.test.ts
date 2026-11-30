import {
  STATUS_BADGE_XS_LABEL_FONT_SIZE,
  STATUS_BADGE_XS_PADDING_VERTICAL,
} from '@/components/ui/status_badge';
import { resolveRowStacking, scaledLineHeight } from '@/components/ui/text_scale.geometry';
import { Size, Spacing, Type, lineHeightFor } from '@/constants/theme';
import { resolveBudgetCopyPreviewRowGeometry } from '@/modules/budget/screens/budget/components/budget_copy_sheet.helpers';

// C3 `.bg-row.sm`: padding, the line boxes of the app-scaled name and caption, the caption margin; stacked, the xs tag and its gap join under the name.
function copyRowHeight(fontScale: number): number {
  const lines =
    2 * Spacing.xs +
    scaledLineHeight(Type.bodyStrong, fontScale) +
    scaledLineHeight(Type.micro, fontScale) +
    Spacing.xxxs;
  if (resolveRowStacking(fontScale) !== 'stacked') return lines;
  return (
    lines +
    fontScale * lineHeightFor(STATUS_BADGE_XS_LABEL_FONT_SIZE) +
    2 * STATUS_BADGE_XS_PADDING_VERTICAL +
    Spacing.xxs
  );
}

describe('resolveBudgetCopyPreviewRowGeometry', () => {
  it('keeps the row at its token height at font scale 0.85', () => {
    expect(resolveBudgetCopyPreviewRowGeometry(0.85)).toEqual({
      minHeight: Size.budgetCopyPreviewRowHeight,
    });
  });

  it('stands at the C3 row sum at font scale 1, the floor never lifting it', () => {
    const { minHeight } = resolveBudgetCopyPreviewRowGeometry(1);

    expect(minHeight).toBeCloseTo(copyRowHeight(1), 10);
    expect(Size.budgetCopyPreviewRowHeight).toBeLessThanOrEqual(copyRowHeight(1));
  });

  it.each([2, 3])(
    'adds the stacked tag and its gap to the scaled lines at font scale %s',
    (fontScale) => {
      const { minHeight } = resolveBudgetCopyPreviewRowGeometry(fontScale);

      expect(minHeight).toBeCloseTo(copyRowHeight(fontScale), 10);
      expect(minHeight).toBeGreaterThan(Size.budgetCopyPreviewRowHeight);
    },
  );
});
