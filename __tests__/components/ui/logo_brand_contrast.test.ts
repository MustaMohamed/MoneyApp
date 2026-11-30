import { BrandTokens, CoreTokens } from '@/constants/theme_tokens';
import {
  NON_TEXT_MIN_CONTRAST_RATIO,
  contrastRatio,
} from '@/modules/accounts/constants/account_palette';

// Read in each case, so a missing token fails its own case instead of the suite.
const FILLS: readonly [string, () => string][] = [
  ['the header background', () => CoreTokens.bg],
  ["About's card", () => CoreTokens.surface],
  ["About's tile", () => BrandTokens.tile],
];

const INKS: readonly [string, () => string][] = [
  ['cream', () => BrandTokens.cream],
  ['gold', () => BrandTokens.gold],
];

const CASES = INKS.flatMap(([ink, inkOf]) =>
  FILLS.map(([fill, fillOf]) => ({ ink, fill, inkOf, fillOf })),
);

describe('logo brand inks', () => {
  it.each(CASES)('draws $ink at 3:1 or more on $fill', ({ inkOf, fillOf }) => {
    const ink = inkOf();
    const fill = fillOf();
    expect(ink).toMatch(/^#[0-9A-F]{6}$/i);
    expect(fill).toMatch(/^#[0-9A-F]{6}$/i);
    expect(contrastRatio(ink, fill)).toBeGreaterThanOrEqual(NON_TEXT_MIN_CONTRAST_RATIO);
  });
});
