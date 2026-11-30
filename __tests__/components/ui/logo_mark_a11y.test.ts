import { resolveLogoMarkA11y } from '@/components/ui/logo_mark.a11y';
import { Strings } from '@/constants/strings';

describe('logo mark accessibility', () => {
  it('names the mark with the caller-supplied label at role image', () => {
    const a11y = resolveLogoMarkA11y(Strings.logoMarkA11y);
    expect(a11y.container.accessible).toBe(true);
    expect(a11y.container.accessibilityRole).toBe('image');
    expect(a11y.container.accessibilityLabel).toBe(Strings.logoMarkA11y);
  });

  it('names the mark at role header when the caller asks for it', () => {
    const a11y = resolveLogoMarkA11y(Strings.logoMarkA11y, 'header');
    expect(a11y.container.accessible).toBe(true);
    expect(a11y.container.accessibilityRole).toBe('header');
    expect(a11y.container.accessibilityLabel).toBe(Strings.logoMarkA11y);
    expect(a11y.graphic.importantForAccessibility).toBe('no-hide-descendants');
    expect(a11y.graphic.accessibilityElementsHidden).toBe(true);
  });

  it('is silent by default', () => {
    const a11y = resolveLogoMarkA11y();
    expect(a11y.container.accessible).toBe(false);
    expect(a11y.container).not.toHaveProperty('accessibilityLabel');
    expect(a11y.container.importantForAccessibility).toBe('no-hide-descendants');
    expect(a11y.container.accessibilityElementsHidden).toBe(true);
  });

  it('never lets the drawing surface a second node', () => {
    for (const a11y of [resolveLogoMarkA11y(), resolveLogoMarkA11y(Strings.logoMarkA11y)]) {
      expect(a11y.graphic.importantForAccessibility).toBe('no-hide-descendants');
      expect(a11y.graphic.accessibilityElementsHidden).toBe(true);
    }
  });
});
