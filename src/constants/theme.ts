import { Platform } from 'react-native';

import { ms, msFont } from '@/utils/responsive';

// Numeric tokens are scaled from the 390pt iPhone 14 baseline by `utils/responsive.ts`.

export const Colors = {
  dark: {
    bg: '#0F1923',
    surface: '#1A2535',
    surfaceEl: '#243044',
    border: '#2A3A4F',
    text1: '#F0EBE3',
    text2: '#6B7F99',
    text3: '#4A5568',
    gold: '#D4A44C',
    positive: '#4CAF82',
    negative: '#E05A42',
    warning: '#E8B130',
    dangerBg: 'rgba(224, 90, 66, 0.12)',
    warningBg: 'rgba(232, 177, 48, 0.12)',
    // `Colors.shared.cairoGold` at 13.3% alpha (`22` hex), mockup.html:672, tuned for the dark bg.
    goldTint: '#C9973A22',
    overlayWhite7: 'rgba(255, 255, 255, 0.07)',
    // Budget 5-band colour scale
    budgetUnder: '#6FA8DC',
    budgetSteady: '#4CAF82',
    budgetWatch: '#E0B341',
    budgetNear: '#E05A42',
    budgetOver: '#B23A28',
    // Outside the band scale: a month with no limit to colour against, frame B1's `--muted`.
    budgetNoLimit: '#4A5568',
  },
  light: {
    bg: '#F7F4EF',
    surface: '#FFFFFF',
    surfaceEl: '#F0EBE3',
    border: '#E3DDD5',
    text1: '#1B2B4B',
    text2: '#8A8178',
    text3: '#C4BDB7',
    gold: '#C9973A',
    positive: '#3D7A5F',
    negative: '#C0442A',
    warning: '#B86E08',
    // Budget 5-band colour scale (light analogues)
    budgetUnder: '#4A86C0',
    budgetSteady: '#3A8F65',
    budgetWatch: '#B8922A',
    budgetNear: '#C04030',
    budgetOver: '#8F2818',
    budgetNoLimit: '#C4BDB7',
  },
  shared: {
    cairoGold: '#C9973A',
    midnightBlue: '#1B2B4B',
    transferBlue: '#4A7ABF',
    ccPlum: '#5A2D55',
    heroGrad1: '#1A2948',
    heroGrad2: '#223060',
    heroGrad3: '#192A4A',
    transparent: 'transparent',
    // Alpha 1/255: Android Fabric reads a colour of 0 as unset (`HostPlatformColor.h:18`), so a `transparent` text draws in the platform default.
    hiddenText: '#00000001',
  },
} as const;

/** The alpha suffixes in use, as `#RRGGBBAA` hex pairs. New values are a deliberate edit here. */
export type AlphaHex = '1A' | '1F' | '22' | '2E' | '40' | '55' | '66' | '73' | '75' | '80' | 'CC';

/**
 * `#RRGGBB` token or runtime colour (account swatch, category colour) + alpha pair → `#RRGGBBAA`.
 * The one home for alpha composition — never hand-concatenate a suffix onto a hex (#333).
 */
export function withAlpha(hex: string, alpha: AlphaHex): string {
  return `${hex}${alpha}`;
}

export const FontFamily = {
  soraRegular: 'Sora_400Regular',
  soraSemi: 'Sora_600SemiBold',
  soraBold: 'Sora_700Bold',
  soraExtra: 'Sora_800ExtraBold',
  interRegular: 'Inter_400Regular',
  interMedium: 'Inter_500Medium',
  interSemi: 'Inter_600SemiBold',
  interBold: 'Inter_700Bold',
} as const;

/** Font sizes only; families are in `FontFamily`. */
export const Type = {
  chipMeta: msFont(7.5),
  chip: msFont(9),
  compactBadge: msFont(9.5),
  pillLabel: msFont(10),
  overline: msFont(10.5),
  micro: msFont(11),
  detail: msFont(11.5),
  caption: msFont(12),
  meta: msFont(13),
  body: msFont(14),
  bodyStrong: msFont(15),
  subhead: msFont(16),
  emptyTitle: msFont(17),
  title: msFont(18),
  headline: msFont(22),
  hero: msFont(28),
  summary: msFont(31),
  dashboardHero: msFont(32),
  detailHero: msFont(30),
  /** D2 `.dtile.lg .d`, the start-date tile's day. */
  dateTileDay: msFont(20),
  amountEntry: msFont(40),
  /** N1 headline, mockup § B, `.b-headline`, 42px. */
  display: msFont(42),
} as const;

// A `style` `fontSize` override keeps the className's line-height, so always pair `lineHeightFor`.
const TYPE_LINE_HEIGHT_RATIO = 1.3;
export function lineHeightFor(fontSize: number): number {
  return Math.round(fontSize * TYPE_LINE_HEIGHT_RATIO);
}

export const LetterSpacing = {
  eyebrow: ms(0.3),
} as const;

export const Spacing = {
  xxxxs: ms(1),
  xxxs: ms(2),
  xxs: ms(4),
  xs: ms(8),
  sm: ms(12),
  md: ms(16),
  lg: ms(20),
  xl: ms(24),
  xxl: ms(32),
} as const;

export const Radius = {
  xs: ms(2),
  sm: ms(8),
  md: ms(12),
  lg: ms(16),
  // Raw 16, never ms(): the detail rows card, matching the rounded-2xl cards beside it.
  detailCard: 16,
  xl: ms(28),
  pill: ms(11),
  cta: ms(13),
  // Raw 24, never ms(): HeroUI's size="sm" and size="md" root corners, --radius-3xl (button.css:47,54).
  heroButton: 24,
  // Raw 32 for the same reason: HeroUI's size="lg" root corners, --radius-4xl (button.css:61).
  heroButtonLg: 32,
} as const;

/** Touch targets use `TouchSize` instead, so they never fall below the platform floor. */
export const Size = {
  ctaHeight: ms(52),
  // Raw 48, never ms(): must equal HeroUI's .button__root--size-md height — CSS px don't width-scale.
  ctaFooterTrack: 48,
  // Raw 36 for the same reason: it overrides HeroUI's size="sm" track of 40 (button.css:43).
  compactCtaTrack: 36,
  // Raw 40 for the same reason: HeroUI's size="sm" root height (button.css:43).
  smallButtonTrack: 40,
  // Raw 28 for the same reason: the compact segment's `h-7` track at scale 1.
  compactSegmentTrack: 28,
  // Raw 36 for the same reason: HeroUI's default `.tabs__trigger` at scale 1, a 24 line and 6 padding-block each side (tabs.css).
  defaultSegmentTrack: 36,
  // Raw 32 for the same reason: the month pill's `h-8` track at scale 1.
  monthPillTrack: 32,
  // Raw 32 for the same reason: the month picker's year arrows, formerly `h-8 w-8`.
  monthYearStepTrack: 32,
  // Raw 32 for the same reason: HeroUI's sheet close button, `h-8` (close-button.css).
  sheetCloseTrack: 32,
  // Raw 36 for the same reason: the transaction form's type tab row, `h-9`, at scale 1.
  typeTabsTrack: 36,
  // Raw 36 for the same reason: every header action's and back button's box, formerly `h-9 w-9`, at scale 1.
  headerActionTrack: 36,
  // Raw 8, never ms(): the native back button's drawn padding past each side of that box.
  headerBackPadding: 8,
  // Raw 24, never ms(): HeroUI's search clear button, `w-6 h-6` (search-field.css).
  searchClearTrack: 24,
  // Raw 40 for the same reason: the spending plan sheet's name and total fields, formerly `h-10`, at scale 1.
  spendingPlanFieldTrack: 40,
  // Raw 36 for the same reason: the spending plan sheet's per-category field, formerly `h-9`, at scale 1.
  spendingPlanAllocationTrack: 36,
  // Raw 36 for the same reason: the budget tool rail's button, `min-h-9`, at scale 1.
  budgetToolTrack: 36,
  // Raw 128, never ms(): the per-category field slot, formerly `w-32`, at scale 1.
  spendingPlanAllocationSlot: 128,
  // Raw 84.5, never ms(): the empty field's Sora `No limit`, its gap and `EGP` at 12px, text only.
  spendingPlanAllocationSlotText: 84.5,
  // Raw 8, never ms(): the per-category field's `px-2` on each side.
  spendingPlanAllocationFieldPaddingX: 8,
  // The 6px gap and the 20px error line box under the per-category field; unscaled, never `ms()`.
  spendingPlanAllocationErrorRoom: 26,
  // The shared input's `py-2` on each edge (`src/components/ui/input.tsx`); unscaled, never `ms()`.
  inputPaddingY: 8,
  headerHeight: ms(56),
  // Estimate excluding the safe-area inset; ignores landscape collapse and scaled tab labels.
  tabBarHeight: Platform.select({ ios: ms(49), default: ms(56) }),
  fab: ms(56),
  // Space below Home's, Commitments' and Budget's content, at or above the + button's reach over the bundled bar.
  tabScreenBottomClearance: ms(96),
  backBtn: ms(40),
  /** Default height of the drawn H, the mockup § B header size. */
  logoMark: ms(30),
  // Em sizes of the full logo and About's tile, from `~/.ship/MoneyApp/canvas-brand/build_hirz_inplace.py`; never `msFont()`.
  logoFullCompact: ms(19),
  logoFull: ms(22),
  aboutLogoTile: ms(80),
  aboutLogoMark: ms(44),
  compactChipHeight: ms(28),
  spendingPlanChipHeight: ms(25),
  spendingPlanProgressTrack: ms(4),
  spendingPlanStatusHeight: ms(18),
  spendingPlanLimitTile: ms(28),
  spendingPlanLimitTrack: ms(3),
  spendingPlanLimitTick: ms(9),
  spendingPlanLimitRowHeight: ms(64),
  spendingPlanDetailRowHeight: ms(46),
  spendingPlanFlexibleRowHeight: ms(39),
  budgetToolHeight: ms(38),
  budgetCategoryColumn: ms(46),
  budgetCategoryRing: ms(42),
  budgetRuleValueColumn: ms(72),
  budgetRuleChevronColumn: ms(18),
  budgetRuleRowMinHeight: ms(62),
  budgetMonthlyBarMaxHeight: ms(100),
  budgetMonthlyBarMaxWidth: ms(30),
  budgetMonthlyBarRadius: ms(6),
  budgetMonthlyColumnGap: ms(10),
  budgetMonthlyBarMinHeight: ms(3),
  budgetMonthlyLimitDash: ms(3),
  // Raw 1, never ms(): B1's `.lim` 1px dashed line, one dp at every width.
  budgetMonthlyLimitStroke: 1,
  budgetNamedRing: ms(34),
  budgetRingStroke: ms(3),
  budgetDetailRing: ms(32),
  budgetDetailRowMinHeight: ms(64),
  budgetDetailAmountColumn: ms(76),
  budgetCardRing: ms(40),
  budgetNestedRowMinHeight: ms(52),
  listRowHeight: ms(58),
  budgetNamedRowHeight: ms(44),
  budgetColdContentHeight: ms(320),
  budgetCopyPreviewRowHeight: ms(48),
  statusRailMinHeight: ms(64),
  plansEmptyMinHeight: ms(300),
  plansEmptyIcon: ms(72),
  plansEmptyTextWidth: ms(280),
  compactBodyLineHeight: ms(20),
  iconMicro: ms(12),
  statusCounterIcon: ms(13),
  iconBack: ms(20),
  /** Same ms(20) as `iconBack` by design; a header action's glyph, not the back chevron. Do not dedupe. */
  headerActionIcon: ms(20),
  /** Same ms(20) as `iconBack` by design; the design's toast glyph (G3), not the back chevron. Do not dedupe. */
  toastIcon: ms(20),
  iconXs: ms(16),
  iconSm: ms(18),
  iconMd: ms(22),
  iconLg: ms(26),
  /** Same ms(30) as `logoMark` by design; icon vocabulary, not the brand mark. Do not dedupe. */
  iconXl: ms(30),
  emptyStateIcon: ms(56),
  /** Same ms(56) as `emptyStateIcon` by design; a circle diameter, not a glyph size. Do not dedupe. */
  activityEmptyCircle: ms(56),
  /** The activity card's inline empty block: the glyph drawn inside that circle. */
  activityEmptyGlyph: ms(28),
  iconHero: ms(64),
  filterSegmentWidth: ms(96),
  filterSegmentCompactWidth: ms(72),
  filterSegmentIcon: ms(14),
  typeIconBox: ms(36),
  securityIconBox: ms(40),
  flagBox: ms(36),
  shieldBox: ms(48),
  /** Transaction detail hero tile, frame C1 `.id-hero-tile`; the same ms(48) as `shieldBox` by design. */
  detailHeroTile: ms(48),
  colorDot: ms(20),
  /** Accounts list B1: colour tile, row minimum, the grip slot MA-016 fills, the See-all chevron. */
  accountTile: ms(28),
  /** Transactions A1: the category glyph before a row's title, and each dual tile's account glyph. */
  rowGlyph: ms(14),
  /** Transactions A1 `.dual`: each of the two overlapped tiles on a transfer or card payment row. */
  dualTile: ms(24),
  accountListRowMinHeight: ms(64),
  /** Accounts list B4 `.lg-acc` header and B5 `.ar-row` minimum. */
  archivedCardHeaderHeight: ms(52),
  archivedRowMinHeight: ms(56),
  paymentRowMinHeight: ms(48),
  reorderGripSlot: ms(16),
  /** Accounts list B6: the lifted row sits 6 in from the card's sides. */
  liftedRowInset: ms(6),
  inlineLinkChevron: ms(14),
  /** A1: "See all" sits 6 under the accounts count. */
  inlineLinkOffset: ms(6),
  progressTrack: ms(8),
  progressThin: ms(3),
  progressDot: ms(4),
  paymentRowDot: ms(8),
  checkCircle: ms(20),
  sheetHandle: { width: ms(36), height: ms(4) },
  dialogButton: ms(44),
  hairline: ms(1),
  // Fixed tracks that must not change height when their contents swap.
  fieldMessageTrack: ms(20), // helper <-> error rail under every field
  summaryValueSlot: ms(52), // N4 value slot, sized for `Type.amountEntry` (40)
  summaryCaptionSlot: ms(34), // N4 two-line caption
  summaryPillTrack: ms(24), // N4 pill row, one line
  statusTrack: ms(34), // footer footnote <-> error track: twice one line's box; idle hugs one line, and a message past one line grows the footer
  progressRail: ms(55), // onboarding progress rail, bar plus step label
  // Unscaled, to match HeroUI Input's own `min-height: 48`.
  fieldHeight: 48,
  // Raw 1.5, never ms(): the border HeroUI Input draws on each edge on Android, `border-0` included.
  fieldBorderWidth: 1.5,
  // Padding inside `FieldMessageRail`, not one of the fixed tracks above.
  fieldRailTextInset: ms(3),
  // Raw, never ms(): the xs status tag's horizontal chrome (A1 `.stag`), which no font scale grows.
  statusBadgeXsPaddingLeft: 4,
  statusBadgeXsPaddingRight: 6,
  statusBadgeXsGap: 3,
  // Raw, as above: the cycle card's md status tag (C1 `.stag.md`).
  statusBadgeTagMdPaddingLeft: 6,
  statusBadgeTagMdPaddingRight: 8,
  statusBadgeTagMdGap: 3,
} as const;

/** Cross-platform floor of 44: Apple HIG recommends 44pt, Material 48dp. Never scaled. */
export const TouchSize = {
  min: 44,
} as const;

/** The hit-slop on each side that lifts `height` to the touch floor; zero at or past it. */
function touchFloorSlop(height: number): number {
  return Math.max(0, (TouchSize.min - height) / 2);
}

/** Added to a slop sized to the touch floor: Android truncates a slop's dp to whole pixels, so one sized to exactly the floor misses by one. */
export const TOUCH_SLOP_PIXEL_MARGIN = Spacing.xxxxs;

/** Dp past a control's top and bottom edges that still take its tap. */
export interface TouchFloorHitSlop {
  top: number;
  bottom: number;
}

/** The top and bottom slop that lift `height` to the touch floor, the pixel margin included. */
export function touchFloorHitSlop(height: number): TouchFloorHitSlop {
  const slop = touchFloorSlop(height) + TOUCH_SLOP_PIXEL_MARGIN;
  return { top: slop, bottom: slop };
}

/** The room a slop may take toward the neighbour on each side: half the gap to a control, the whole gap to a label, a card or text. An absent side has no neighbour. */
export interface TouchFloorRoom {
  top?: number;
  bottom?: number;
}

/** The floor slop held inside each side's room; a side stopped short hands its shortfall to the other, which stops at its own room. */
export function touchFloorHitSlopWithin(height: number, room: TouchFloorRoom): TouchFloorHitSlop {
  const slop = touchFloorHitSlop(height).top;
  const roomTop = room.top ?? Infinity;
  const roomBottom = room.bottom ?? Infinity;
  return {
    top: Math.min(roomTop, slop + Math.max(0, slop - roomBottom)),
    bottom: Math.min(roomBottom, slop + Math.max(0, slop - roomTop)),
  };
}

/** HeroUI's pressable root clips, and RNGH drops a slop outside a clipping view on Android (MA-122). */
export const HIT_SLOP_UNCLIPPED_STYLE = { overflow: 'visible' } as const;

export const CategoryColors = [
  '#5C7FC4',
  '#A2792C',
  '#478D6E',
  '#D5583E',
  '#B264A7',
  '#2381DF',
  '#B67009',
  '#338D7D',
  '#A866BA',
  '#CC602C',
  '#5D81B6',
  '#76873A',
] as const;
