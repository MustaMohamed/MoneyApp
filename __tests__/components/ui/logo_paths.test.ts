import {
  LOGO_FULL_VIEWBOX,
  LOGO_UNIT_EM,
  resolveLogoFullBox,
  resolveLogoMarkWidth,
} from '@/components/ui/logo_paths';

describe('logo box math', () => {
  it("gives the H the sheet's width at a 44 dp height", () => {
    expect(resolveLogoMarkWidth(44)).toBeCloseTo(28.8, 1);
  });

  it('doubles both sides of the full logo when the em size doubles', () => {
    const one = resolveLogoFullBox(19);
    const two = resolveLogoFullBox(38);
    expect(two.width).toBeCloseTo(one.width * 2, 6);
    expect(two.height).toBeCloseTo(one.height * 2, 6);
  });

  it("keeps the full logo's aspect ratio equal to its viewBox's", () => {
    const box = resolveLogoFullBox(22);
    expect(box.width / box.height).toBeCloseTo(
      LOGO_FULL_VIEWBOX.width / LOGO_FULL_VIEWBOX.height,
      6,
    );
  });

  it('sizes the full logo at em size 1 to its viewBox height in em', () => {
    expect(resolveLogoFullBox(1).height).toBeCloseTo(LOGO_FULL_VIEWBOX.height * LOGO_UNIT_EM, 6);
  });
});
