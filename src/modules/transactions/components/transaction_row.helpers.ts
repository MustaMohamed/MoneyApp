import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type React from 'react';
import { PixelRatio } from 'react-native';

import {
  DETAIL_FACT_ARCHIVED_BADGE,
  type DetailFact,
  detailFact,
} from '@/components/ui/detail_fact_row.helpers';
import type { AccountStripChip, AccountStripTile } from '@/components/ui/form_sheet.helpers';
import {
  resolveFitLineTextProps,
  resolveKeptSpaceHeight,
  resolveOpeningLettersMinWidth,
  resolveRowStacking,
  scaledLineHeight,
  scaledTextStyle,
  type ScaledTextStyle,
} from '@/components/ui/text_scale.geometry';
import { TYPE_BADGE_VERTICAL_CHROME } from '@/components/ui/type_badge';
import { CURRENCY_CONFIG } from '@/constants/currency';
import { AccountType, Currency, TransactionType } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import { Size, Type, lineHeightFor } from '@/constants/theme';
import {
  AccentCCTokens,
  AcctTokens,
  CoreTokens,
  GoldTokens,
  InfoTokens,
} from '@/constants/theme_tokens';
import {
  NON_TEXT_MIN_CONTRAST_RATIO,
  contrastRatio,
} from '@/modules/accounts/constants/account_palette';
import type { Account } from '@/modules/accounts/entities/account.entity';
import { isFrozenAccount } from '@/modules/accounts/utils/is_frozen_account';
import type { Category } from '@/modules/categories/entities/category.entity';
import { requiresDestination } from '@/modules/transactions/domain/transaction_amounts';
import type { Transaction } from '@/modules/transactions/entities/transaction.entity';
import { resolveAccountName } from '@/utils/account_name';
import {
  MINUS_SIGN,
  PLUS_SIGN,
  formatCurrencyAmount,
  formatDisplayAmountParts,
  formatRateDisplayMagnitude,
  signAmountText,
} from '@/utils/format_amount';
import { formatTime12h } from '@/utils/format_time_12h';
import { toIconName } from '@/utils/icon_name_guard';
import { ms } from '@/utils/responsive';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

// Whole device pixels, so stacked rows and day-card slices meet on a pixel edge.
export const TRANSACTION_ROW_HEIGHT = PixelRatio.roundToNearestPixel(ms(60));
export const TRANSACTION_ROW_TITLE_FONT_SIZE = Type.bodyStrong;
export const ROW_TITLE_LINE_GAP = ms(6);

/** Above 1.0 the title line's narrowest: its glyph, the title's opening letters, and its slot's minimum when it holds one. */
export function resolveRowTitleLineMinWidth(
  slotMinWidth: number | undefined,
  fontScale: number,
): number | undefined {
  const openingLetters = resolveOpeningLettersMinWidth(TRANSACTION_ROW_TITLE_FONT_SIZE, fontScale);
  if (openingLetters === undefined) return undefined;
  const titleLine = Size.rowGlyph + ROW_TITLE_LINE_GAP + openingLetters;
  return slotMinWidth === undefined ? titleLine : titleLine + ROW_TITLE_LINE_GAP + slotMinWidth;
}
export const TRANSACTION_ROW_CAPTION_FONT_SIZE = Type.micro;
export const TRANSACTION_ROW_AMOUNT_FONT_SIZE = Type.bodyStrong;
export const TRANSACTION_ROW_CODE_FONT_SIZE = Type.micro;
export const TRANSACTION_ROW_LINE_GAP = ms(2);
// A1 `.dual`: the second tile sits 16 in from the first, ringed in the day card's surface.
export const TRANSACTION_ROW_DUAL_OFFSET = ms(16);
export const TRANSACTION_ROW_DUAL_RING = ms(2);
export const TRANSACTION_ROW_DUAL_RING_COLOR = CoreTokens.surface;
export const TRANSACTION_ROW_TITLE_BADGE_CHROME = TYPE_BADGE_VERTICAL_CHROME;
// Mirrors TypeBadge's box: its label line box plus its chrome.
export const TRANSACTION_ROW_TITLE_BADGE_HEIGHT =
  lineHeightFor(Type.compactBadge) + TRANSACTION_ROW_TITLE_BADGE_CHROME;
export const TRANSACTION_ROW_CAPTION_SEPARATOR = ' · ';
// Percent of the row's inner width.
export const TRANSACTION_ROW_VALUE_TRACK_MAX_SHARE = 50;

/** Above font scale 1 the time takes its own line under the note. */
export function resolveTransactionRowCaptionLines(fontScale: number): 1 | 2 {
  return resolveRowStacking(fontScale) === 'stacked' ? 2 : 1;
}

export type RowCaptionFit = 'ellipsis' | 'whole';

export interface RowCaptionTextProps {
  numberOfLines: 1;
  allowFontScaling: false;
  style: ScaledTextStyle;
  adjustsFontSizeToFit?: boolean;
  minimumFontScale?: number | undefined;
}

/** `'ellipsis'` clips a caption line in `…`; `'whole'` fits it no smaller than its 1.0 size. */
export function resolveRowCaptionTextProps(
  fit: RowCaptionFit,
  fontScale: number,
): RowCaptionTextProps {
  if (fit === 'whole') return resolveFitLineTextProps(TRANSACTION_ROW_CAPTION_FONT_SIZE, fontScale);
  return {
    numberOfLines: 1,
    allowFontScaling: false,
    style: scaledTextStyle(TRANSACTION_ROW_CAPTION_FONT_SIZE, fontScale),
  };
}

/** The trail's text: alone when stacked or with no lead, else after the separator. */
export function resolveRowCaptionTrail(input: {
  lead: string | undefined;
  trail: string | undefined;
  stacked: boolean;
}): string | undefined {
  if (input.trail === undefined) return undefined;
  return input.stacked || input.lead === undefined
    ? input.trail
    : `${TRANSACTION_ROW_CAPTION_SEPARATOR}${input.trail}`;
}

export type RowCaptionShrink = 'lead' | 'trail';

/** A wrapped caption holds both parts whole; else only the part `shrinks` names gives way, the lead by default. */
export function resolveRowCaptionShrink(input: {
  wraps: boolean;
  shrinks: RowCaptionShrink | undefined;
}): { lead: 0 | 1; trail: 0 | 1 } {
  if (input.wraps) return { lead: 0, trail: 0 };
  return input.shrinks === 'trail' ? { lead: 0, trail: 1 } : { lead: 1, trail: 0 };
}

/** `undefined` at or below scale 1, where the track hugs its content; above, a wide rate line cannot take the note's room. */
export function resolveTransactionRowValueTrackMaxWidth(
  fontScale: number,
): `${number}%` | undefined {
  return resolveRowStacking(fontScale) === 'stacked'
    ? `${TRANSACTION_ROW_VALUE_TRACK_MAX_SHARE}%`
    : undefined;
}

function rowTallerColumn(fontScale: number): number {
  const titleLine = Math.max(
    scaledLineHeight(TRANSACTION_ROW_TITLE_FONT_SIZE, fontScale),
    scaledLineHeight(Type.compactBadge, fontScale) + TRANSACTION_ROW_TITLE_BADGE_CHROME,
  );
  const content =
    titleLine +
    resolveTransactionRowCaptionLines(fontScale) *
      (TRANSACTION_ROW_LINE_GAP + scaledLineHeight(TRANSACTION_ROW_CAPTION_FONT_SIZE, fontScale));
  const value =
    scaledLineHeight(TRANSACTION_ROW_AMOUNT_FONT_SIZE, fontScale) +
    TRANSACTION_ROW_LINE_GAP +
    scaledLineHeight(TRANSACTION_ROW_CODE_FONT_SIZE, fontScale);
  return Math.max(content, value);
}

/** A row keeps its 1.0 space around its taller column, in whole device pixels, and never drops below its 1.0 height. */
export function resolveRowHeightAroundColumn(
  tallerColumn: (fontScale: number) => number,
  fontScale: number,
): number {
  return PixelRatio.roundToNearestPixel(
    resolveKeptSpaceHeight(TRANSACTION_ROW_HEIGHT, tallerColumn, fontScale),
  );
}

export function resolveTransactionRowHeight(fontScale: number): number {
  return resolveRowHeightAroundColumn(rowTallerColumn, fontScale);
}

const FALLBACK_ICON: IconName = 'shape-outline';

export interface TransactionRowPresentationInput {
  tx: Transaction;
  account?: Account;
  toAccount?: Account;
  category?: Category;
}

export type RowTile = AccountStripTile;

export type RowTileSet = [] | [RowTile] | [RowTile, RowTile];

/** A caller's replacement for the caption's lead (the note, or from → to) and its time; `shrinks` names the part that gives way when the line is short. */
export interface TransactionRowCaption {
  lead?: string;
  time?: string;
  shrinks?: RowCaptionShrink;
}

export interface TransactionRowPresentation {
  title: string;
  /** The lead and the time joined, as the label speaks it; the row draws the two parts. */
  caption: string;
  captionLead?: string;
  captionTime: string;
  /** Unset reads as `'lead'`. */
  captionShrinks?: RowCaptionShrink;
  primaryAmount: string;
  secondaryLine: string;
  ownershipLabel?: string;
  isCommitmentOwned: boolean;
  glyphName: IconName;
  glyphColor: string;
  amountClassName: string;
  tiles: RowTileSet;
  accessibilityLabel: string;
}

export interface RowGlyph {
  glyphName: IconName;
  glyphColor: string;
}

const CARD_CREDIT_GLYPH: RowGlyph = {
  glyphName: 'credit-card-refund',
  glyphColor: InfoTokens[500],
};

// `undefined` takes the category's own glyph.
const TYPE_GLYPHS: Record<TransactionType, RowGlyph | undefined> = {
  [TransactionType.Expense]: undefined,
  [TransactionType.Income]: undefined,
  [TransactionType.Transfer]: { glyphName: 'swap-horizontal', glyphColor: InfoTokens[500] },
  [TransactionType.CCPayment]: {
    glyphName: 'credit-card-refund',
    glyphColor: AccentCCTokens[500],
  },
};

export function isCardCredit(tx: Transaction, account?: Account): boolean {
  return tx.type === TransactionType.Income && account?.type === AccountType.CreditCard;
}

export function resolveHollowGraphiteTile(type: AccountType): RowTile {
  return { color: AcctTokens.graphite.rich, type, hollow: true };
}

/** An unresolved or deleted account draws the hollow graphite tile; an archived one stays filled. */
export function resolveRowTile(account: Account | undefined): RowTile {
  if (account === undefined || account.is_deleted === 1) {
    return resolveHollowGraphiteTile(account?.type ?? AccountType.Bank);
  }
  return { color: account.color, type: account.type, hollow: false };
}

export interface DetailAccountRow {
  name: string;
  tile: RowTile;
  archived: boolean;
}

/** A deleted account is archived too, yet never frozen: it keeps its row's tile and is never marked archived. */
export function resolveDetailAccountRow(account: Account | undefined): DetailAccountRow {
  const archived = account !== undefined && isFrozenAccount(account);
  return {
    name: resolveAccountName(account),
    tile: archived ? resolveHollowGraphiteTile(account.type) : resolveRowTile(account),
    archived,
  };
}

/** The Account fact both details draw: the row's name on its tile, with Archived on a frozen account. */
export function buildDetailAccountFact(account: Account | undefined): DetailFact<'account'> {
  const row = resolveDetailAccountRow(account);
  return detailFact('account', Strings.detailAccount, {
    value: row.name,
    leading: { kind: 'tile', tile: row.tile },
    badge: row.archived ? DETAIL_FACT_ARCHIVED_BADGE : undefined,
  });
}

/** The Category fact both details draw: the name, or Uncategorized, on its glyph. */
export function buildDetailCategoryFact(category: Category | undefined): DetailFact<'category'> {
  const { glyphName, glyphColor } = resolveCategoryGlyph(category);
  return detailFact('category', Strings.detailCategory, {
    value: category?.name ?? Strings.uncategorized,
    leading: { kind: 'glyph', glyphName, glyphColor },
  });
}

/** A strip chip for an account in any state: its row name and tile, then the caller's flags. */
export function toAccountStripChip(
  id: string,
  account: Account | undefined,
  state: Pick<AccountStripChip, 'selected' | 'locked' | 'dimmed'>,
): AccountStripChip {
  return { id, name: resolveAccountName(account), tile: resolveRowTile(account), ...state };
}

export function resolveStripSelectedId(eligible: Account[], accountId: string): string | undefined {
  return eligible.some((account) => account.id === accountId) ? accountId : undefined;
}

export function resolveAccountStripChips(
  eligible: Account[],
  selectedId: string | undefined,
): AccountStripChip[] {
  return eligible.map((account) =>
    toAccountStripChip(account.id, account, {
      selected: account.id === selectedId,
      locked: false,
      dimmed: false,
    }),
  );
}

function titleFor(tx: Transaction, account?: Account, category?: Category): string {
  if (isCardCredit(tx, account)) return Strings.cardCreditTitle;
  if (tx.type === TransactionType.Transfer) return Strings.transferTitle;
  if (tx.type === TransactionType.CCPayment) return Strings.addTxTypeCCPayment;
  return category?.name ?? Strings.uncategorized;
}

function accountPair(account?: Account, toAccount?: Account): string {
  return `${resolveAccountName(account)} → ${resolveAccountName(toAccount)}`;
}

function leadFor(tx: Transaction, account?: Account, toAccount?: Account): string | undefined {
  if (requiresDestination(tx.type)) return accountPair(account, toAccount);
  // oxlint-disable-next-line typescript/prefer-nullish-coalescing -- a blank note leaves the time alone
  return tx.note?.trim() || undefined;
}

export function primaryAmountFor(
  tx: Transaction,
  cardCredit: boolean,
): { text: string; withCode: string } {
  const sign =
    tx.type === TransactionType.Expense
      ? MINUS_SIGN
      : tx.type === TransactionType.Income
        ? PLUS_SIGN
        : '';
  const { text, withCode, printsAsZero } = formatDisplayAmountParts(tx.amount, tx.currency);
  const applied = cardCredit ? PLUS_SIGN : sign;
  return {
    text: signAmountText(text, applied, printsAsZero),
    withCode: signAmountText(withCode, applied, printsAsZero),
  };
}

function secondaryLineFor(tx: Transaction, toAccount?: Account): string {
  const code = CURRENCY_CONFIG[tx.currency].code;
  if (requiresDestination(tx.type)) {
    // Only a resolved destination in another currency adds anything the code does not.
    if (tx.to_amount === null || toAccount === undefined || toAccount.currency === tx.currency) {
      return code;
    }
    return `→ ${formatCurrencyAmount(tx.to_amount, toAccount.currency)}`;
  }
  if (tx.currency === Currency.EGP) return code;
  const egp = `≈ ${formatCurrencyAmount(tx.egp_amount, Currency.EGP)}`;
  if (tx.exchange_rate === null) return egp;
  return `${egp} @ ${formatRateDisplayMagnitude(tx.exchange_rate).text}`;
}

function amountClassNameFor(tx: Transaction, cardCredit: boolean): string {
  if (cardCredit) return 'text-info';
  if (tx.type === TransactionType.Income) return 'text-success';
  if (tx.type === TransactionType.Expense) return 'text-danger';
  if (tx.type === TransactionType.Transfer) return 'text-info';
  return 'text-accent-cc';
}

function glyphFor(tx: Transaction, cardCredit: boolean, category?: Category): RowGlyph {
  if (cardCredit) return CARD_CREDIT_GLYPH;
  return TYPE_GLYPHS[tx.type] ?? resolveCategoryGlyph(category);
}

export function resolveCategoryGlyph(category: Category | undefined): RowGlyph {
  return {
    glyphName: toIconName(category?.icon, FALLBACK_ICON),
    glyphColor: category?.color ?? GoldTokens[500],
  };
}

export function resolveHeroTileGlyphColor(fill: string): string {
  return contrastRatio(fill, CoreTokens.text1) >= NON_TEXT_MIN_CONTRAST_RATIO
    ? CoreTokens.text1
    : CoreTokens.bg;
}

export function buildTransactionRowPresentation(
  { tx, account, toAccount, category }: TransactionRowPresentationInput,
  captionOverride?: TransactionRowCaption,
): TransactionRowPresentation {
  const cardCredit = isCardCredit(tx, account);
  const twoAccount = requiresDestination(tx.type);
  const title = titleFor(tx, account, category);
  const lead = captionOverride?.lead ?? leadFor(tx, account, toAccount);
  const captionLead = lead === '' ? undefined : lead;
  const captionTime = captionOverride?.time ?? formatTime12h(tx.transaction_time);
  const caption = [captionLead, captionTime]
    .filter((part): part is string => part !== undefined && part !== '')
    .join(TRANSACTION_ROW_CAPTION_SEPARATOR);
  const code: string = CURRENCY_CONFIG[tx.currency].code;
  const primaryAmount = primaryAmountFor(tx, cardCredit);
  const secondaryLine = secondaryLineFor(tx, toAccount);
  const ownershipLabel =
    tx.commitment_payment_id !== null
      ? Strings.typeBadgeCommitment
      : tx.budget_id !== null
        ? Strings.transactionBudgetAssigned
        : undefined;
  // The tile carries no label, so the account is spoken here, once: a two-account caption already speaks its own pair.
  const accountNames = !twoAccount
    ? resolveAccountName(account)
    : captionOverride?.lead === undefined
      ? undefined
      : accountPair(account, toAccount);

  return {
    title,
    caption,
    captionLead,
    captionTime,
    captionShrinks: captionOverride?.shrinks,
    primaryAmount: primaryAmount.text,
    secondaryLine,
    ownershipLabel,
    isCommitmentOwned: tx.commitment_payment_id !== null,
    ...glyphFor(tx, cardCredit, category),
    amountClassName: amountClassNameFor(tx, cardCredit),
    tiles: twoAccount
      ? [resolveRowTile(account), resolveRowTile(toAccount)]
      : [resolveRowTile(account)],
    accessibilityLabel: [
      title,
      accountNames,
      caption,
      primaryAmount.withCode,
      secondaryLine === code ? undefined : secondaryLine,
      ownershipLabel,
    ]
      .filter((value): value is string => value !== undefined && value !== '')
      .join(', '),
  };
}
