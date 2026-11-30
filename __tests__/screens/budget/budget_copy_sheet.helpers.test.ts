import { resolveMonthPillGeometry } from '@/components/ui/month_filter.geometry';
import { BudgetGroup } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import { TouchSize, lineHeightFor } from '@/constants/theme';
import {
  contrastRatio,
  NON_TEXT_MIN_CONTRAST_RATIO,
} from '@/modules/accounts/constants/account_palette';
import type { BudgetCopyRowVM } from '@/modules/budget/screens/budget/budget.helpers';
import {
  BUDGET_COPY_SELECTION_CARD_GAP,
  BUDGET_COPY_SELECTION_HIT_SLOP,
  BUDGET_COPY_SELECTION_LINK_FONT_SIZE,
  BUDGET_COPY_SELECTION_LINK_PADDING_Y,
  BUDGET_COPY_SOURCE_HIT_SLOP,
  BUDGET_COPY_SOURCE_SELECTION_GAP,
  resolveBudgetCopyRowPresentation,
} from '@/modules/budget/screens/budget/components/budget_copy_sheet.helpers';
import { resolveBudgetGroupRowValue } from '@/modules/budget/screens/budget/components/set_budget_sheet.helpers';

// A link's box at this scale: its padding and its label's line box, the terms the device measured as 31.2 dp at 411 dp.
const SELECTION_LINK_HEIGHT =
  2 * BUDGET_COPY_SELECTION_LINK_PADDING_Y + lineHeightFor(BUDGET_COPY_SELECTION_LINK_FONT_SIZE);

function copyRow(overrides: Partial<BudgetCopyRowVM> = {}): BudgetCopyRowVM {
  return {
    id: 'budget-food',
    categoryId: 'food',
    categoryName: 'Food',
    name: 'Food',
    icon: 'food',
    color: '#caa445',
    amount: 3500,
    status: 'new',
    group: BudgetGroup.Need,
    ...overrides,
  };
}

describe('resolveBudgetCopyRowPresentation caption', () => {
  it("is the category's group alone when the budget carries the category's name", () => {
    expect(resolveBudgetCopyRowPresentation(copyRow()).caption).toBe(
      resolveBudgetGroupRowValue(BudgetGroup.Need),
    );
  });

  it('leads with the category when the budget name differs', () => {
    const row = copyRow({ categoryName: 'Shopping', name: 'Eid gifts', group: BudgetGroup.Want });

    expect(resolveBudgetCopyRowPresentation(row).caption).toBe(
      Strings.budgetCopyRowCaption('Shopping', resolveBudgetGroupRowValue(BudgetGroup.Want)),
    );
  });

  it('treats a name that differs only by case or edge spaces as the same name', () => {
    const row = copyRow({ categoryName: 'Food', name: '  FOOD ', group: BudgetGroup.Savings });

    expect(resolveBudgetCopyRowPresentation(row).caption).toBe(
      resolveBudgetGroupRowValue(BudgetGroup.Savings),
    );
  });

  it('falls back to the not-grouped value when the category has no group', () => {
    expect(resolveBudgetCopyRowPresentation(copyRow({ group: undefined })).caption).toBe(
      resolveBudgetGroupRowValue(undefined),
    );
  });
});

describe('resolveBudgetCopyRowPresentation tag and amount', () => {
  it('labels a new row New and a will-replace row Will replace', () => {
    expect(resolveBudgetCopyRowPresentation(copyRow({ status: 'new' })).tag.label).toBe(
      Strings.budgetCopyStatusNew,
    );
    expect(resolveBudgetCopyRowPresentation(copyRow({ status: 'will-replace' })).tag.label).toBe(
      Strings.budgetCopyStatusWillReplace,
    );
  });

  it('draws both tags in one tone', () => {
    const fresh = resolveBudgetCopyRowPresentation(copyRow({ status: 'new' })).tag;
    const replace = resolveBudgetCopyRowPresentation(copyRow({ status: 'will-replace' })).tag;

    expect([fresh.fill, fresh.foreground]).toEqual([replace.fill, replace.foreground]);
  });

  it('writes every amount in EGP', () => {
    expect(resolveBudgetCopyRowPresentation(copyRow()).amountCode).toBe('EGP');
  });
});

describe('resolveBudgetCopyRowPresentation tile', () => {
  it.each(['#1a1a2e', '#f5e6a8'])(
    'keeps the glyph at least 3:1 on the tile for category colour %s',
    (color) => {
      const { tileFill, glyphColor } = resolveBudgetCopyRowPresentation(copyRow({ color }));

      expect(contrastRatio(glyphColor, tileFill)).toBeGreaterThanOrEqual(
        NON_TEXT_MIN_CONTRAST_RATIO,
      );
    },
  );

  it("names the category's icon for the glyph, the tag outline when it has none", () => {
    expect(resolveBudgetCopyRowPresentation(copyRow({ icon: 'food' })).glyphName).toBe('food');
    expect(resolveBudgetCopyRowPresentation(copyRow({ icon: '' })).glyphName).toBe('tag-outline');
  });
});

describe('copy sheet touch slop', () => {
  it('lifts the source month pill to the touch floor', () => {
    const { height } = resolveMonthPillGeometry(1);

    expect(
      height + BUDGET_COPY_SOURCE_HIT_SLOP.top + BUDGET_COPY_SOURCE_HIT_SLOP.bottom,
    ).toBeGreaterThanOrEqual(TouchSize.min);
  });

  it('lifts Select all and Clear to the touch floor', () => {
    expect(
      SELECTION_LINK_HEIGHT +
        BUDGET_COPY_SELECTION_HIT_SLOP.top +
        BUDGET_COPY_SELECTION_HIT_SLOP.bottom,
    ).toBeGreaterThanOrEqual(TouchSize.min);
  });

  it.each([320, 360, 411, 480])(
    'lifts Select all and Clear to the floor at a %i dp window',
    (width) => {
      jest.isolateModules(() => {
        const rn = jest.requireActual<typeof import('react-native')>('react-native');
        jest
          .spyOn(rn.Dimensions, 'get')
          .mockReturnValue({ width, height: 800, scale: 2.625, fontScale: 1 });
        const theme = jest.requireActual<typeof import('@/constants/theme')>('@/constants/theme');
        const helpers = jest.requireActual<
          typeof import('@/modules/budget/screens/budget/components/budget_copy_sheet.helpers')
        >('@/modules/budget/screens/budget/components/budget_copy_sheet.helpers');
        const linkHeight =
          2 * helpers.BUDGET_COPY_SELECTION_LINK_PADDING_Y +
          theme.lineHeightFor(helpers.BUDGET_COPY_SELECTION_LINK_FONT_SIZE);

        expect(
          linkHeight +
            helpers.BUDGET_COPY_SELECTION_HIT_SLOP.top +
            helpers.BUDGET_COPY_SELECTION_HIT_SLOP.bottom,
        ).toBeGreaterThanOrEqual(theme.TouchSize.min);
        expect(helpers.BUDGET_COPY_SELECTION_HIT_SLOP.top).toBeLessThanOrEqual(
          helpers.BUDGET_COPY_SOURCE_SELECTION_GAP / 2,
        );
      });
    },
  );

  it('holds the links slop inside the gaps around the selection line', () => {
    expect(BUDGET_COPY_SELECTION_HIT_SLOP.top).toBeLessThanOrEqual(
      BUDGET_COPY_SOURCE_SELECTION_GAP / 2,
    );
    expect(BUDGET_COPY_SELECTION_HIT_SLOP.bottom).toBeLessThanOrEqual(
      BUDGET_COPY_SELECTION_CARD_GAP,
    );
  });
});
