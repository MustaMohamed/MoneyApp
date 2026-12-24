import type { DetailHeroModel } from '@/components/ui/detail_hero';
import type { BudgetStatus } from '@/modules/budget/screens/budget/budget.helpers';
import type { BudgetLimitTag } from '@/modules/budget/utils/budget_hero';
import type { DateTileParts } from '@/utils/format_date';

export type SpendingPlanLifecycle = 'upcoming' | 'active' | 'completed';
export type SpendingPlanStatus = 'upcoming' | 'onTrack' | 'watch' | 'over';

export interface SpendingPlansSummaryStatusItemVM {
  key: 'onTrack' | 'watch' | 'over' | 'upcoming';
  icon: 'check-circle-outline' | 'alert-circle-outline' | 'alert-octagon-outline' | 'clock-outline';
  color: string;
  label: string;
}

export interface SpendingPlanTimingVM {
  lifecycle: SpendingPlanLifecycle;
  totalDays: number;
  elapsedDays: number;
  daysValue: number;
}

export interface SpendingPlanDetailCategoryVM {
  categoryId: string;
  categoryName: string;
  icon: string;
  color: string;
  spent: number;
  allocatedAmount?: number;
  left?: number;
  pct?: number;
  isOver: boolean;
  isWarning: boolean;
}

export interface SpendingPlanAllocationRowVM {
  categoryId: string;
  categoryName: string;
  icon: string;
  color: string;
  allocatedAmount: number;
  spent: number;
  left: number;
  pct: number;
  isOver: boolean;
}

export interface SpendingPlanCategoryChipVM {
  id: string;
  name: string;
  icon: string;
  color: string;
  spent: number;
}

export interface SpendingPlanCardChipVM {
  id: string;
  label: string;
  accessibilityLabel: string;
  /** Absent on the `more` chip. */
  glyph?: { icon: string; color: string };
}

export interface SpendingPlanCardVM {
  accessibilityLabel: string;
  dateTile: DateTileParts & { fill: string; ink: string };
  tag: BudgetLimitTag;
  caption: string;
  /** Absent on an upcoming plan; `tickPercentage`, 0 to 100, only on an active one. */
  bar?: { share: number; color: string; tickPercentage?: number };
  amountLabel: string;
  amountCode: string;
  amountMeta: string;
  amountMetaColor: string;
  dimmed: boolean;
  chips: SpendingPlanCardChipVM[];
}

export type SpendingPlanDetailCategoryRowVM =
  | {
      kind: 'allocated';
      categoryId: string;
      categoryName: string;
      icon: string;
      pct: number;
      amountLabel: string;
      amountCode: string;
      supportingLabel: string;
      balanceLabel: string;
      balanceColor: string;
      progressColor: string;
      tileFill: string;
      glyphColor: string;
      tag?: BudgetLimitTag;
      accessibilityLabel: string;
    }
  | {
      kind: 'unallocated';
      categoryId: string;
      categoryName: string;
      icon: string;
      amountLabel: string;
      amountCode: string;
      supportingLabel: string;
      balanceLabel: string;
      balanceColor: string;
      tileFill: string;
      glyphColor: string;
      accessibilityLabel: string;
    };

export type SpendingPlanDetailLimitRowVM = SpendingPlanDetailCategoryRowVM & { kind: 'allocated' };

export type SpendingPlanDetailUnlimitedRowVM = Extract<
  SpendingPlanDetailCategoryRowVM,
  { kind: 'unallocated' }
>;

export interface SpendingPlanDetailVM {
  hero: DetailHeroModel;
  limitsCard?: {
    assignedLabel: string;
    tickPercentage?: number;
    rows: SpendingPlanDetailLimitRowVM[];
  };
  flexibleCard?: {
    amountLabel: string;
    rows: SpendingPlanDetailUnlimitedRowVM[];
    footer?: { label: string; amountLabel: string; amountColor: string };
  };
}

export interface SpendingPlanRowVM {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  totalAmount: number;
  spent: number;
  left: number;
  pct: number;
  isOver: boolean;
  categoryCount: number;
  categoryChips: SpendingPlanCategoryChipVM[];
  allocationRows: SpendingPlanAllocationRowVM[];
  allocatedTotal: number;
  buffer: number;
  timing: SpendingPlanTimingVM;
  status: SpendingPlanStatus;
  detailCategoryRows: SpendingPlanDetailCategoryVM[];
  card: SpendingPlanCardVM;
  detail: SpendingPlanDetailVM;
}

export interface SpendingPlansSummaryVM {
  planned: number;
  spent: number;
  left: number;
  pct: number;
  planCount: number;
  monthLabel: string;
  eyebrowLabel: string;
  usedPercentage: number;
  progressPercentage: number;
  itemizedAmount: number;
  itemizedPercentage: number;
  balanceAmount: number;
  balanceStatus: 'left' | 'over';
  balanceColor: string;
  barColor: string;
  barStatus: BudgetStatus;
  activeCount: number;
  upcomingCount: number;
  onTrackCount: number;
  watchCount: number;
  overCount: number;
  needsAttentionCount: number;
  statusItems: SpendingPlansSummaryStatusItemVM[];
}

export interface AllocationHelperVM {
  allocated: number;
  /** `undefined` while no plan total has been entered. */
  buffer: number | undefined;
  isOver: boolean;
  /** Whether the total or any limit holds cents, so the figures print to the cent. */
  hasCents: boolean;
}
