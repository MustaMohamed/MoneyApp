const moreCount = (count: number) => `+${count}`;
const inProgressMark = '*';
const pacePointsLabel = (points: number) => (points === 1 ? '1 pt' : `${points} pts`);
const onPace = 'On pace';
const countOf = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

export const Strings = {
  loading: 'Loading...',
  logoMarkA11y: 'Hirz',
  tabHome: 'Home',
  tabTransactions: 'Transactions',
  tabCommitments: 'Commitments',
  tabGoals: 'Goals',
  tabBudget: 'Budget',

  startupErrorTitle: 'Hirz could not start',
  startupErrorDescription: 'Your data is still safe. Check the app again to finish loading it.',
  startupErrorRetry: 'Retry',
  renderErrorTitle: 'Something went wrong',
  renderErrorDescription:
    'This screen ran into a problem. Your data is safe — try loading it again.',
  renderErrorRetry: 'Try again',
  categoriesLoadError: 'Could not load categories.',
  categoriesRefreshError: 'Could not refresh categories.',
  categoriesLoadRetry: 'Retry',
  currencySaveError: 'Could not save rate. Try again.',

  // Add Account
  accountCurrencyA11y: 'Account currency',

  // Account form
  accountTypeLabel: 'Account type',
  accountNameLabel: 'Account name',
  accountNameHelper: 'Must be different from your other account names.',
  accountNamePlaceholder: 'e.g. CIB Current',
  accountBalanceLabel: 'Opening balance',
  accountBalanceHelper: "Today's balance.",
  accountBalancePlaceholder: '0.00',
  accountCurrencyLabel: 'Currency',
  accountOwedLabel: 'Amount currently owed',
  accountOwedHelper: 'Enter 0 if the card is paid off.',
  accountColorLabel: 'Account colour',
  accountColorHelper: "Used for this account's dot everywhere in the app.",
  accountSlotHint:
    'Pick Credit Card above and four more fields open here — limit, minimum payment, due day, interest.',
  accountSlotTitle: 'Card details',
  accountSlotChip: '4 fields',
  accountCreditLimitLabel: 'Credit limit',
  accountCreditLimitHelper: 'Required.',
  accountMinPaymentLabel: 'Minimum payment',
  accountMinPaymentHelper: "Can't exceed what you owe.",
  accountDueDayLabel: 'Due day',
  accountDueDayHelper: 'Day of the month, 1 to 31.',
  accountDueDayPlaceholder: '1–31',
  accountInterestLabel: 'Track interest',
  accountInterestHelper: 'Estimate interest from the APR on the revolving balance.',
  accountAprLabel: 'APR',
  accountAprHelper: 'Yearly rate on your card.',
  accountAprPlaceholder: 'e.g. 24.5',
  accountAprSuffix: '%',
  fieldOptionalTag: 'optional',
  errCreditLimitPositive: 'Enter a limit greater than zero.',
  errMinPaymentExceedsOwed: 'More than you owe.',
  errDueDayRange: 'Between 1 and 31.',
  errAmountInvalid: 'Numbers only.',
  errAmountRequired: 'Enter an amount.',
  // Typographic quotes — mockup.html:1412 draws them; straight quotes were a transcription drift.
  errNameDuplicateNamed: (name: string) => `You already have an account called “${name}”.`,
  // N2's CTA; Settings' Add Account uses `u4Cta` instead.
  n2Cta: 'Save and continue',

  // N1 Welcome; copy is verbatim from mockup.html at the cited line.
  n1GhostNumeral: '01', // mockup.html:1035
  n1Eyebrow: 'Private by design', // mockup.html:1037
  n1HeadlineLine1: 'Your money.', // mockup.html:1039
  n1HeadlineLine2: 'Finally clear.', // mockup.html:1041
  n1Body:
    "Everything you enter stays on this phone. No sign-in, no bank connection, nothing uploaded — so setup is three short steps and then you're in.", // mockup.html:1048-1049
  n1CurrencyQuestion: 'Which currency do you think in?', // mockup.html:1054
  n1CurrencyEgpLabel: 'Egyptian Pound', // mockup.html:1058
  n1CurrencyEgpConsequence: 'Every total in the app is shown in EGP.', // mockup.html:1059
  n1CurrencyUsdLabel: 'US Dollar', // mockup.html:1066
  n1CurrencyUsdConsequence: 'Totals convert to USD using the rate you save.', // mockup.html:1067
  n1CurrencyEgpSymbol: 'E£', // mockup.html:1056
  n1Trust: 'Your data never leaves this device. There is no cloud account to create.', // mockup.html:1075
  n1Cta: 'Continue', // mockup.html:1080

  // N3 Add more accounts; copy is verbatim from mockup.html at the cited line.
  n3GhostNumeral: '03', // mockup.html:2010
  n3SuccessChip: 'First account saved', // mockup.html:2012
  // Two keys, not one carrying a '\n': a baked break cannot reflow at large font scale.
  n3HeadlineLine1: 'Anything else', // mockup.html:2014
  n3HeadlineLine2: 'to add?', // mockup.html:2014
  n3Body:
    'Cash in your wallet, a second bank, a credit card. Or skip — one account is enough to start.', // mockup.html:2015
  n3ListLabel: 'Your accounts', // mockup.html:2019
  n3AddAnother: 'Add another account', // mockup.html:2038
  n3Cta: 'Review setup', // mockup.html:2043
  n3EmptyTitle: 'No accounts yet', // mockup.html:2096
  n3EmptyBody:
    'Something interrupted setup before your first account was saved. Nothing was lost — start it again.', // mockup.html:2097
  n3EmptyFootnote: 'Your currency choice was saved.', // mockup.html:2101
  n3EmptyCta: 'Add your first account', // mockup.html:2102

  // N4 Ready; copy is verbatim from mockup.html at the cited line.
  n4Eyebrow: 'Setup complete', // mockup.html:2326
  n4Headline: "You're ready.", // mockup.html:2328
  n4Body:
    "Here's where you're starting from. Every number below comes from the opening balances you just entered.", // mockup.html:2329
  n4HeroLabel: 'Starting net position', // mockup.html:2333
  n4RateNeededValue: 'Exchange rate needed', // mockup.html:2429
  n4CaptionRateNeeded: 'Your accounts are saved. Set a rate in Settings and this fills in.', // mockup.html:2430
  n4CaptionNegative: 'Your card balances are bigger than your cash and bank accounts right now.', // mockup.html:2477
  n4CaptionZero: 'What you have and what you owe cancel out exactly.', // mockup.html:2524
  n4CaptionSingle:
    'All of it in one account. You can add more from the dashboard whenever you like.', // mockup.html:2571
  n4RowBaseCurrency: 'Base currency', // mockup.html:2344
  n4RowAccounts: 'Accounts', // mockup.html:2348
  n4RowPrivacy: 'Privacy', // mockup.html:2352
  n4RowPrivacyValue: 'On device', // mockup.html:2353
  n4Cta: 'Open My Dashboard',

  n4CaptionAllBase: (n: number, code: string) =>
    `All ${n} accounts are in ${code}, so nothing needed converting.`,
  // `n` is the foreign-account count, not the total account count.
  n4CaptionConverted: (n: number, code: string) =>
    `Includes ${n} ${code} account${n === 1 ? '' : 's'}, converted using your saved rate.`, // mockup.html:2382
  n4CaptionCreditOnly: (n: number) =>
    n === 1
      ? 'Your only account is a credit card, so this is what you owe. Add a bank or cash account for the full picture.'
      : 'Your accounts are all credit cards, so this is what you owe. Add a bank or cash account for the full picture.',
  // The dashboard hero's accounts pill reads this too; both print the same count.
  n4PillAccounts: (n: number) => (n === 1 ? '1 account' : `${n} accounts`), // mockup.html:2337 / :2573
  n4PillOpeningBal: (n: number) => (n === 1 ? 'opening balance' : 'opening balances'), // mockup.html:2338 / :2574
  // `n` is the foreign-account count, not the total account count.
  n4PillNeedsRate: (n: number) => (n === 1 ? '1 needs a rate' : `${n} need a rate`), // mockup.html:2433

  // N-shell
  onboardingStepOf: (step: number) => `Step ${step} of 4`,
  onboardingProgressA11y: (step: number, name: string) => `Step ${step} of 4, ${name}`,
  n1StepName: 'Choose your currency',
  n2StepName: 'Add your first account',
  n3StepName: 'Add more accounts',
  n4StepName: 'Review and finish',
  n1HeaderSetup: 'Setup',
  n2HeaderTitle: 'Add your first account', // mockup.html:1334
  // Byte-identical to n3AddAnother and deliberately its own key — header title vs button label (the n3ListLabel/n3HeaderTitle precedent).
  n2AddMoreHeaderTitle: 'Add another account',
  n3HeaderTitle: 'Your accounts', // mockup.html:2004
  n4HeaderTitle: 'Ready to start', // mockup.html:2319
  n1Footnote: 'You can change this later in Settings.',
  n2Footnote: 'Saved on this phone. Nothing is uploaded.',
  n3Footnote: 'One account is enough to start. You can add more any time.',
  n4Footnote: 'This is your starting point, not your net worth.',
  n1CtaBusy: 'Saving…',
  n2CtaBusy: 'Saving…',
  n3CtaBusy: 'Opening…',
  n4CtaBusy: 'Opening…',
  n1StepSaveError:
    "Couldn't save your choice. Check you have free storage, then tap Continue again.",
  n2SaveError: "Couldn't save that. Tap Save and continue to try again.",
  n3StepSaveError: "Couldn't move on. Your accounts are saved — tap Review setup to try again.",
  n4CompleteError:
    "Couldn't finish setup. Your accounts are saved — tap Open my dashboard to try again.",
  onboardingBackSaveError: "Couldn't go back. Tap the back arrow to try again.",

  // O4 validation errors
  errNameRequired: 'Enter a name for this account.',
  errNameTooLong: 'Name must be 30 characters or less',
  errBalanceInvalid: 'Please enter a valid amount',
  errCreditLimitRequired: 'Credit limit is required for credit cards',
  errAprRequired: "Please enter your card's APR",
  errAprRange: 'Enter a rate from 0 to 100.',
  errAccountSaveFailed: "Couldn't save that account. Tap Save Account to try again.",

  // Generic Zod error map fallbacks
  errRequired: 'This field is required',
  errTooShort: 'Too short',
  errTooLong: 'Too long',
  errInvalid: 'Invalid value',

  // Account types
  typeBank: 'Bank',
  typeSmartWallet: 'Smart Wallet',
  // 'Cash Wallet' per mockup.html:1344 and locked-design-2026-07-23.md:162 — the shipped 'Phys. Wallet' abbreviation had no ruling behind it.
  typePhysicalWallet: 'Cash Wallet',
  typePhysicalSavings: 'Savings',
  typeCreditCard: 'Credit Card',

  // Account colour families; names are locked design in `assets/locked-design-2026-07-23.md`.
  accountColorMidnight: 'Royal Midnight',
  accountColorGold: 'Cairo Gold',
  accountColorNile: 'Nile Teal',
  accountColorPaprika: 'Paprika',
  accountColorPlum: 'Plum',
  accountColorLapis: 'Lapis Blue',
  accountColorRose: 'Rose',
  accountColorSand: 'Sand',
  accountColorAmethyst: 'Amethyst',
  accountColorEmerald: 'Emerald',
  accountColorSaffron: 'Saffron',
  accountColorSteel: 'Steel Blue',
  accountColorJade: 'Jade',
  accountColorIndigo: 'Indigo',
  accountColorCoral: 'Coral',
  accountColorGraphite: 'Graphite',

  // Account colour sheet
  accountColorSheetTitle: 'Account colour',
  accountColorSheetCta: 'Use this colour',
  accountColorToneRich: 'Rich',
  accountColorToneSoft: 'Soft',
  accountColorToneRichHint: 'for cards and tiles',
  accountColorToneSoftHint: 'same 16 families, lighter',
  accountColorToneRichCaption: 'Rich · deeper tone, used on cards and tiles',
  accountColorToneSoftCaption: 'Soft · lighter tone, used for list dots and chips',
  accountColorCustom: 'Custom colour',
  accountColorSwatchA11y: (family: string, tone: string) => `${family}, ${tone.toLowerCase()}`,
  accountColorTriggerA11y: (family: string, tone: string) =>
    `Account colour: ${family}, ${tone.toLowerCase()}`,

  // Placeholder dashboard
  placeholderTitle: 'Dashboard coming soon',
  placeholderSubtitle: 'M1 complete — M1.5 next.',

  // App shell: the dashboard's settings button, and the add button with its menu
  dashboardSettingsAccessibility: 'Settings',
  fabAddAccessibility: 'Add',
  fabAddPlanAccessibility: 'Add plan',
  fabMenuAddTransaction: 'Add Transaction',
  fabMenuAddAccount: 'Add Account',
  fabMenuAddCommitment: 'Add commitment',

  // Dashboard (U2): account card info rows
  cardLimitLabel: 'Limit',
  cardAvailableLabel: 'Available',
  cardMinPayLabel: 'Min Pay',
  cardTypeLabel: 'Type',
  cardCurrencyLabel: 'Currency',
  cardOpeningLabel: 'Opening',
  cardDueDateLabel: 'Due Date',
  cardMonthInLabel: 'Month In',
  cardMonthOutLabel: 'Month Out',
  cardThisWeekLabel: 'This Week',
  cardInBaseLabel: (code: string) => `In ${code}`,
  cardMonthSpendLabel: 'Month Spend',
  cardAvgDayLabel: 'Avg/Day',
  cardWeekSpendLabel: 'Week Spend',
  cardMonthStartLabel: 'Month Start',
  cardChangeLabel: 'Change',

  dashAddPrefix: 'Add',
  dashAvailableToSpend: 'Available to Spend',
  dashNetWorthTitle: 'Net Worth',
  dashAssetsLabel: 'Assets',
  dashLiabilitiesLabel: 'Liabilities',
  dashMonthSpentTitle: 'Spent This Month',
  dashMonthSpentTxs: (n: number) => (n === 1 ? '1 tx' : `${n} txs`),
  dashMonthSpentSpentLabel: 'Spent',
  dashMonthSpentRefundedLabel: 'Refunded',
  dashSeeAll: 'See all',

  // §5 Dashboard v2: segments + breakdown sheet
  dashboardSegmentOverview: 'Overview',
  dashboardSegmentAccounts: 'Accounts',
  dashboardLoadError: 'Could not load dashboard.',
  dashboardRefreshError: 'Could not refresh dashboard.',
  dashboardLoadRetry: 'Retry',
  dashboardTotalBalance: 'Total balance',
  dashboardAccountsLabel: 'Accounts',
  dashboardBreakdownTitle: 'Net Worth',
  dashboardBreakdownNetWorthLabel: 'Net Worth',
  dashboardBreakdownAssetsHeader: (amount: string, count: number) =>
    `${amount} · ${count} ${count === 1 ? 'acct' : 'accts'}`,
  dashboardBreakdownLiabilitiesHeader: (amount: string, count: number) =>
    `${amount} · ${count} ${count === 1 ? 'card' : 'cards'}`,
  dashboardBreakdownLiquid: 'Liquid',
  dashboardBreakdownReserve: 'Reserve',
  dashboardBreakdownLiquidCaption: 'Bank, Smart Wallet, Cash',
  dashboardBreakdownReserveCaption: 'Savings',
  dashboardBreakdownTotalDebt: 'Total debt',
  dashboardBreakdownInCredit: 'In credit',
  dashboardBreakdownDueOn: (date: string) => `due ${date}`,
  // `code` is the other currency from the base, not the base itself.
  netWorthBreakdownForeignUnavailable: (code: string) => `— ${code}`,
  netWorthBreakdownForeignApprox: (amount: string) => `≈ ${amount}`,

  // Change with N4's `n4RateNeededValue` / `n4CaptionRateNeeded`; both name Settings.
  dashboardRateNeededValue: 'Exchange rate needed',
  dashboardRateNeededCaption: 'Your balances are saved. Set a rate in Settings and this fills in.',

  // Account Detail (U3)
  accountDetailEdit: 'Edit',
  accountDetailCancel: 'Cancel',
  accountDetailMore: 'More',
  accountDetailBalance: 'Current balance',
  accountDetailAdjustBalance: 'Adjust balance',
  accountDetailFactUnset: '—',
  accountDetailDueDayValue: (ordinal: string) => `${ordinal} of the month`,
  accountDetailAprValue: (rate: string) => `${rate}%`,
  accountDetailInterestTracked: 'interest tracked',
  accountDetailArchive: 'Archive',
  accountDetailArchiveTitle: (name: string) => `Archive ${name}?`,
  accountDetailArchiveBody: 'This account will be hidden from your dashboard and all calculations.',
  // Archived accounts count in no total, so the balance leaves net worth rather than staying in it.
  accountDetailArchiveCCWarning: (balance: string) =>
    `Its ${balance} balance leaves your net worth until you unarchive it.`,
  accountDetailArchiveConfirm: 'Archive',
  accountDetailArchiveError: "Couldn't archive this account. Nothing was changed.",
  accountDetailArchivedTitle: 'Archived',
  accountDetailArchivedBody: 'Hidden from your dashboard and totals. Its history stays.',
  accountDetailBalanceArchived: 'Balance when archived',
  accountDetailTransactionsLabel: 'Transactions',
  accountDetailCommitmentsLabel: 'Commitments paid from it',
  accountDetailUnarchive: 'Unarchive',
  accountDetailDelete: 'Delete account',
  accountDetailDeleteTitle: (name: string) => `Delete ${name}?`,
  accountDetailDeleteTransactionsNone: 'Nothing is recorded on this account.',
  accountDetailDeleteTransactionsOne: 'Its 1 transaction stays, labelled Deleted Account.',
  accountDetailDeleteTransactionsMany: (count: string) =>
    `Its ${count} transactions stay, labelled Deleted Account.`,
  accountDetailDeleteCommitmentOne: (name: string) => `${name} will need another account.`,
  accountDetailDeleteCommitmentsMany: (count: string) =>
    `${count} commitments will need another account.`,
  accountDetailDeleteClose: 'Keeping it archived keeps its name on all of them.',
  accountDetailDeleteKeep: 'Keep archived',
  accountDetailDeleteConfirm: 'Delete',
  accountDetailDeleting: 'Deleting…',
  accountDetailDeleteError: "Couldn't delete this account. Nothing was changed.",
  accountDetailDeleted: (name: string) => `${name} deleted.`,
  accountDetailDeleteCommitmentOneNoReplacement: (name: string) =>
    `${name} will need an account before its next payment.`,
  accountDetailDeleteCommitmentsManyNoReplacement: (count: string) =>
    `${count} commitments will need an account before their next payments.`,
  accountDetailMoveTitleOne: 'Move 1 commitment first',
  accountDetailMoveTitleMany: (count: string) => `Move ${count} commitments first`,
  accountDetailMoveBodyOne: (commitment: string, name: string) =>
    `${commitment} is paid from ${name}. Pick the account it uses from now on, then ${name} is deleted.`,
  accountDetailMoveBodyMany: (count: string, name: string) =>
    `${count} commitments are paid from ${name}. Pick the account they use from now on, then ${name} is deleted.`,
  accountDetailMoveAndDelete: 'Move and delete',
  accountDetailMoveCommitmentCaption: (amount: string, cadence: string, nextDate?: string) =>
    nextDate === undefined ? `${amount} · ${cadence}` : `${amount} · ${cadence} · ${nextDate}`,
  accountDetailDeletedMovedOne: (name: string, commitment: string, account: string) =>
    `${name} deleted. ${commitment} now uses ${account}.`,
  accountDetailDeletedMovedMany: (name: string, count: string, account: string) =>
    `${name} deleted. ${count} commitments now use ${account}.`,
  accountDetailNotFound: 'Account not found',
  accountDetailLoadError: "Couldn't load this account.",
  accountDetailLoadRetry: 'Try again',
  accountBalanceReviewTitle: 'Review this card balance',
  accountBalanceReviewBody:
    'Older transactions may have affected this balance. Check it against your card statement.',
  accountBalanceReviewAdjust: 'Adjust balance',
  accountBalanceReviewConfirm: 'Balance is correct',
  accountBalanceReviewError: "Couldn't confirm this balance. Nothing was changed.",
  editAccountTitle: 'Edit account',
  editAccountNameLabel: 'Name',
  editAccountColorLabel: 'Colour',
  editAccountTypeLabel: 'Type',
  editAccountTypeHelper: 'Set when the account was created.',
  editAccountBalanceHelper: 'Locked. Use Adjust balance for the current balance.',
  editAccountFootnote: 'Changes apply everywhere this account appears.',
  editAccountCta: 'Save changes',
  editAccountSaveError: "Couldn't save your changes. Nothing was changed. Try again.",
  accountDetailMonthInLabel: 'This month in',
  accountDetailMonthOutLabel: 'This month out',
  accountActivityTitle: 'Recent activity',
  accountActivitySeeAll: 'See all',
  accountActivityEmptyTitle: 'Nothing recorded yet',
  accountActivityEmptyBody: 'Transactions on this account show up here.',
  accountActivityEmptyCta: 'Add a transaction',
  accountActivityLoadError: "Couldn't load recent activity.",
  accountActivityLoadRetry: 'Try again',
  accountActivityToday: (time: string) => `Today, ${time}`,
  accountActivityYesterday: 'Yesterday',
  // The other side of a card payment, on the detail of the card it paid.
  accountActivityFromAccount: (name: string) => `From ${name}`,

  // Accounts list (B1)
  accountsListTitle: 'Accounts',
  accountsListSection: 'Your accounts',
  // B7 section headers: the plural of each type label, one per filter segment.
  accountsListSectionBanks: 'Banks',
  accountsListSectionSmartWallets: 'Smart wallets',
  accountsListSectionCashWallets: 'Cash wallets',
  accountsListSectionSavings: 'Savings',
  accountsListSectionCreditCards: 'Credit cards',
  accountTypeFilterAccessibility: 'Account type filter',
  accountsReadErrorTitle: "Couldn't load your accounts",
  accountsReadErrorDescription:
    'Something went wrong reading your data. Your accounts are still there.',
  accountsReadErrorRetry: 'Try again',
  // Single spaces around `·`, not `currencyTotalsSeparator`'s double: B1 `.cap` is one line.
  accountCaptionBank: (monthIn: string, monthOut: string) =>
    `Month in ${monthIn} · out ${monthOut}`,
  accountCaptionSmartWallet: (amount: string, rate: string) => `≈ ${amount} at ${rate}`,
  accountCaptionCash: (month: string, week: string) => `Month spend ${month} · week ${week}`,
  accountCaptionSavings: (start: string, change: string) => `Month start ${start} · ${change}`,
  accountCaptionCard: (limit: string, available: string) =>
    `Limit ${limit} · available ${available}`,
  accountsReorderGrip: (name: string) => `Reorder ${name}`,
  accountsReorderMoveUp: 'Move up',
  accountsReorderMoveDown: 'Move down',
  accountsReorderFilterNote: 'Reorder is off while a filter is on.',
  accountsReorderError: "Couldn't save the new order. Nothing was changed.",

  // Accounts list: archived card (B4, B5, G3)
  accountsArchivedTitle: 'Archived',
  accountsArchivedSummary: (names: string[]) => names.join(', '),
  accountsArchivedRowCaption: (type: string, balance: string) => `${type} · ${balance}`,
  accountsArchivedUnarchive: 'Unarchive',
  accountsArchivedRestored: (name: string) => `${name} restored.`,
  accountsArchivedNameTaken: 'An active account already has this name. Rename it first.',
  accountsArchivedRestoreError: "Couldn't restore this account. Nothing was changed.",

  // §9 Account Detail: balance hero captions
  accountHeroOpening: (amount: string) => `Opening ${amount}`,
  accountHeroAdjusted: 'adjusted',
  accountHeroAvailable: (avail: string, limit: string) => `Available ${avail} of ${limit}`,
  // Not hero-specific: the detail hero, the dashboard account card and the accounts list row all render it.
  accountOverLimit: 'Over limit',
  // Ordinal suffix by the day's last digit; `formatOrdinal` owns the 11–13 exception.
  ordinalSuffixes: { one: 'st', two: 'nd', few: 'rd', other: 'th' },

  // Add Account screen (U4, main app)
  u4Title: 'Add Account',
  u4Cta: 'Save Account',
  u4CtaBusy: 'Saving…',

  // Adjust Balance sheet
  adjustBalanceTitle: 'Adjust balance',
  adjustBalanceLabel: 'New balance',
  adjustBalanceHelper: 'Enter the balance on your statement.',
  adjustBalanceSave: 'Save',
  adjustBalanceCancel: 'Cancel',
  // Not `errBalanceInvalid`: that one asks the user to fix the value, this one to retry it.
  adjustBalanceSaveError: "Couldn't save this balance. Nothing was changed. Try again.",

  // Settings Main (U23)
  settingsTitle: 'Settings',
  settingsCurrencyRow: 'Currency',
  settingsCurrencyDesc: 'USD / EGP exchange rate',

  // Settings Currency (U26)
  currencyScreenTitle: 'Currency',
  currencyRateLabel: 'Exchange Rate',
  currencyRateSub: 'EGP per 1 USD',
  currencyLastFetched: 'Last updated',
  currencyNeverFetched: 'Never fetched',
  currencyManualLabel: 'Manual Override',
  currencyManualShort: 'Manual',
  currencyManualSub: 'Set your own rate',
  currencyFetchCta: 'Refresh Rate',
  currencySaveCta: 'Save Rate',

  // Empty States
  emptyAccountsTitle: 'No accounts yet',
  emptyAccountsSub: 'Add your first account to get started.',
  emptyAccountsCta: 'Add Account',
  emptyTransactionsTitle: 'No transactions yet',
  emptyTransactionsSub: 'Transactions will appear here.',
  emptyBillsTitle: 'No bills yet',
  emptyBillsSub: 'Bills will appear here.',
  emptyGoalsTitle: 'No goals set',
  emptyGoalsSub: 'Goals will appear here.',
  goalsTitle: 'Goals',
  // Budget
  emptyBudgetTitle: 'No budgets yet',
  emptyBudgetSub: 'Set a monthly limit on a category to start tracking your spending.',
  emptyBudgetCta: 'Set up your budget',
  budgetTitle: 'Budget',
  budgetLoadError: "Couldn't load your budgets.",
  budgetLoadErrorDescription:
    'Something went wrong reading your data. Your budgets are still there.',
  budgetRefreshError: "Couldn't refresh your budgets.",
  budgetLoadRetry: 'Try again',
  budgetCategoryDetailNotFoundTitle: 'This budget is gone',
  budgetCategoryDetailNotFoundBody: 'It was removed or never existed.',
  budgetCategoryDetailLoadErrorTitle: "Couldn't load your budget.",
  budgetCategoryDetailLoadErrorDescription:
    'Something went wrong reading your data. Nothing was changed.',
  budgetCategoryDetailRefreshErrorTitle: "Couldn't refresh this budget.",
  budgetHeroLeftThisMonth: 'Left this month',
  budgetHeroLeftUnspent: 'Left unspent',
  budgetHeroLeftToSpend: 'Left to spend',
  budgetHeroUnbudgeted: 'Unbudgeted',
  budgetHeroUsedMonthGone: (used: number, gone: number) =>
    `${used}% used · ${gone}% of the month gone`,
  budgetHeroUsedMonthClosed: (used: number) => `${used}% used · month closed`,
  budgetHeroEnded: (day: number, month: string) => `Ended ${day} ${month}`,
  budgetCategoryDetailHeroOverCode: (code: string) => `${code} over`,
  budgetCategoryDetailHeroOverA11y: (amountWithCode: string) => `${amountWithCode} over`,
  budgetCategoryDetailHeroNoBudget: 'No budget this month',
  budgetCategoryDetailHeroSpent: (spent: string) => `${spent} spent`,
  budgetCategoryDetailHeroCaption: (
    spent: string,
    limit: string,
    percentage: number,
    daysLeft?: string,
  ) =>
    `${spent} of ${limit} spent · ${percentage}% used${daysLeft === undefined ? '' : ` · ${daysLeft}`}`,
  budgetCategoryDetailStatusWithinLimit: 'Within limit',
  budgetCategoryDetailBudgetsTitle: 'Budgets',
  budgetCategoryDetailBudgetSpentOf: (spent: string, limit: string) => `${spent} of ${limit} spent`,
  budgetCategoryDetailBudgetLeft: 'left',
  budgetCategoryDetailBudgetOver: 'over',
  budgetCategoryDetailNoBudgets: (month: string) => `No budgets in ${month}.`,
  budgetCategoryDetailUnassignedA11y: (amount: string) =>
    `Unassigned spending, ${amount} spent, not linked to a named budget`,
  budgetCategoryDetailSpendingTitle: (month: string) => `${month} spending`,
  budgetCategoryDetailSpendingEmpty: (month: string) => `No spending in ${month}.`,
  budgetCategoryDetailSpendingSeeAll: 'See all',
  budgetCategoryDetailSpendingLoadError: "Couldn't load your spending.",
  budgetCategoryDetailSpendingUnassigned: 'Unassigned',
  budgetCategoryDetailSpendingRowA11y: (
    title: string,
    amount: string,
    date: string,
    budget?: string,
  ) => `${title}, ${amount}, ${date}${budget === undefined ? '' : `, ${budget}`}`,
  budgetAddCategory: 'Add budget',
  amountSuggestionSpentLastMonth: (amount: string) => `${amount} · spent last month`,
  amountSuggestionThreeMonthAverage: (amount: string) => `${amount} · 3-month average`,
  budgetSummaryBudgeted: 'Budgeted',
  budgetSummarySpent: 'Spent',
  budgetSummaryLeft: 'Left',
  budgetUsedSuffix: 'used',
  budgetDaysLeftSuffix: 'days left',
  budgetCountLabel: (count: number) => `${count} ${count === 1 ? 'budget' : 'budgets'}`,
  budgetCategoryCountLabel: (count: number) => (count === 1 ? '1 category' : `${count} categories`),
  budgetSearchPlaceholder: 'Search budgets',
  budgetFilteredCategoryCountLabel: (shown: number, total: number) =>
    total === 1 ? `${shown} of 1 category` : `${shown} of ${total} categories`,
  budgetFilteredSumLeft: (amountWithCode: string) => `${amountWithCode} left`,
  budgetFilteredSumOver: (amountWithCode: string) => `${amountWithCode} over`,
  budgetSummarySpentOfConnector: 'spent of',
  budgetCategoriesSummaryUsed: (percentage: number) => `${percentage}% used`,
  budgetCategoriesSummaryIncomeLeft: 'Income left',
  budgetCategoriesSummaryOverIncome: 'Over income',
  budgetCategoriesSetIncome: 'Set income',
  budgetCategoriesLifecyclePlanned: 'Planned',
  budgetCategoriesDaysLeft: (days: number) => `${days} ${days === 1 ? 'day' : 'days'} left`,
  budgetCategoriesStatusOnTrack: 'On track',
  budgetCategoriesStatusWatch: 'Watch',
  budgetCategoriesStatusOver: 'Over',
  budgetCategoriesStatusCount: (count: number, status: string) => `${count} ${status}`,
  budgetCategoriesSpentPlannedUsed: (spent: string, planned: string, percentage: number) =>
    `${spent} of ${planned} · ${percentage}%`,
  budgetCategoriesUnassignedSpending: 'Unassigned spending',
  budgetCategoriesUnassignedExplanation: 'Not linked to a named budget',
  budgetViewCategoryDetails: (name: string) => `${name} details`,
  budgetViewCategoryDetailsA11y: (name: string) => `View ${name} details`,
  budgetCategoriesBudgetA11y: (
    name: string,
    spent: string,
    planned: string,
    percentage: number,
    balance: string,
    balanceStatus: string,
  ) =>
    `${name}, ${spent} of ${planned} spent, ${percentage}% used, ${balance} EGP ${balanceStatus}`,
  budgetCategoriesCategoryA11y: (
    name: string,
    spent: string,
    planned: string,
    percentage: number,
    balance: string,
    balanceStatus: string,
    status: string | undefined,
  ) =>
    `${name}, ${spent} of ${planned} spent, ${percentage}% used, ${balance} EGP ${balanceStatus}${status === undefined ? '' : `, ${status}`}`,
  transactionBudgetAssignmentMismatch:
    'The selected budget does not match this transaction category and month.',
  addTxBudgetLabel: 'Budget',
  addTxPickBudgetTitle: 'Choose a budget',
  addTxBudgetNone: 'No named budget',
  addTxErrBudgetRequired: 'Choose a budget for this expense',
  addTxBudgetLoading: 'Loading matching budgets…',
  addTxBudgetLookupError: "Couldn't load budgets.",
  addTxBudgetRetryA11y: 'Try again',
  addTxBudgetEmptyTitle: 'No matching budgets',
  addTxBudgetEmptyBody: 'This category has no named budget for the selected month.',
  addTxDatePickerTitle: 'Choose transaction date',
  addTxDatePickerCancel: 'Cancel',
  addTxDatePickerDone: 'Done',
  transactionSaveError: "Couldn't save this transaction. Nothing was changed. Try again.",
  transactionSavedToast: 'Transaction saved.',
  transactionDeletedToast: 'Transaction deleted.',
  fixFieldsMarkedAbove: (count: number) =>
    count === 1 ? 'Fix the 1 field marked above.' : `Fix the ${count} fields marked above.`,
  transactionAccountArchived: (name: string) =>
    `${name} is archived. Restore it to change this transaction.`,
  viewCommitment: 'View commitment',
  budgetOverPill: 'Over',
  budgetSetTitle: 'Add budget',
  budgetEditTitle: 'Edit budget',
  budgetNameLabel: 'Name',
  budgetCategoryLabel: 'Category',
  budgetGroupLabel: 'Group',
  budgetGroupNeedCaption: '50% of income · rent, bills, groceries',
  budgetGroupWantCaption: '30% of income · dining, shopping, fun',
  budgetGroupSavingsCaption: '20% of income · savings and debt payoff',
  budgetNamePlaceholder: 'e.g. Monthly food',
  budgetMonthlyLimitLabel: 'Monthly limit',
  budgetMonthlyLimitLine: (monthYear: string) => `Monthly limit · ${monthYear}`,
  budgetSaveCta: 'Save',
  budgetSaveError: "Couldn't save this budget. Nothing was changed. Try again.",
  budgetAddedToast: 'Budget added',
  budgetUpdatedToast: 'Budget updated',
  budgetNameTaken: (category: string, name: string, month: string) =>
    `${category} already has a ${name} budget in ${month}.`,
  budgetStatusNoBudget: (category: string, month: string) =>
    `${category} has no budget in ${month} yet.`,
  budgetStatusBudgetCount: (category: string, count: number, month: string) =>
    count === 1
      ? `${category} has 1 budget in ${month}.`
      : `${category} has ${count} budgets in ${month}.`,
  budgetStatusSpentSoFar: (spent: string, limit: string, month: string) =>
    `${spent} of ${limit} spent so far in ${month}.`,
  budgetStatusSpent: (spent: string, limit: string, month: string) =>
    `${spent} of ${limit} spent in ${month}.`,
  budgetRemoveCta: 'Remove budget',
  budgetNameRequired: 'Enter a budget name',
  budgetAmountRequired: 'Enter a limit above 0.',
  budgetPickCategory: 'Select category',
  budgetDetailNet: 'Net',
  budgetDetailAvg: 'Avg / mo',
  budgetDetailUnder: 'Under limit',
  budgetDetailNoFigure: '–',
  budgetDetailNetUnder: (amount: string) => `${amount} under`,
  budgetDetailNetOver: (amount: string) => `${amount} over`,
  budgetDetailMonthlyResult: 'Monthly result',
  budgetDetailCategories: 'Categories',
  budgetDetailInProgress: `${inProgressMark} in progress`,
  budgetDetailInProgressMark: inProgressMark,
  budgetDetailLimitLegend: (amount: string) => `limit ${amount}`,
  budgetDetailPartOf: (part: string | number, whole: string | number) => `${part} of ${whole}`,
  budgetCopyBudgetsA11y: 'Copy budgets',
  budgetLensAccessibility: 'Budget view',
  budgetPlansTab: 'Plans',
  budgetPlansBody: 'Plan travel, a week, or another short period in a future phase.',
  budgetPlanSetTitle: 'Add plan',
  budgetPlanEditTitle: 'Edit plan',
  budgetPlanNameLabel: 'Name',
  budgetPlanNamePlaceholder: 'e.g. Alexandria weekend',
  budgetPlanAmountLabel: 'Plan total',
  budgetPlanStartDate: 'Starts',
  budgetPlanEndDate: 'Ends',
  budgetPlanCategories: 'Categories',
  budgetPlanPickCategories: 'Pick categories',
  budgetPlanMoreCategoriesCount: moreCount,
  budgetPlanCategoriesValue: (names: readonly string[], more: number) =>
    more > 0 ? `${names.join(', ')} ${moreCount(more)}` : names.join(', '),
  budgetPlanDailyLine: (days: number, amount: string) =>
    `${days} ${days === 1 ? 'day' : 'days'}, ${amount} EGP a day.`,
  budgetPlanAllocateByCategory: 'Allocate by category',
  budgetPlanAllocationOver: 'Allocations exceed the plan total.',
  budgetPlanLimitNone: 'No limit',
  budgetPlanLimitsSummary: (assigned: string, flexible: string) =>
    `${assigned} assigned · ${flexible} flexible`,
  budgetPlanLimitsSummaryOver: (assigned: string, over: string) =>
    `${assigned} assigned · ${over} over the plan total`,
  budgetPlanLimitsOver: (over: string) => `Limits are ${over} EGP over the plan total.`,
  // Two strings for one rule: the row's slot is 128 dp at scale 1 and truncates the sentence.
  budgetPlanAllocationInvalid: 'Each allocation must be 0 or at least 0.01.',
  budgetPlanAllocationBelowMin: '0 or min 0.01',
  budgetPlanExpenseCategoriesOnly: 'Select expense categories only.',
  budgetPlanOverlapError: (categoryName: string, planName: string) =>
    `${categoryName} overlaps ${planName}`,
  budgetPlanSave: 'Save',
  budgetPlanNameRequired: 'Enter a plan name',
  budgetPlanAmountRequired: 'Enter a plan amount',
  budgetPlanAmountInvalid: 'Amount must be at least 0.01',
  budgetPlanDateInvalid: 'End date must be on or after start date',
  budgetPlanCategoryRequired: 'Select at least one category',
  budgetPlanSaveError: "Couldn't save this plan. Nothing was changed. Try again.",
  budgetPlanDuplicateCategory: 'Select each category once.',
  zeroAmountPlaceholder: '0.00',
  budgetPlanDeleteConfirmTitle: 'Remove plan?',
  budgetPlanDeleteConfirmBody: (name: string) =>
    `Remove ${name}? This deletes the temporary budget and its category allocations.`,
  budgetPlanDeleteConfirmConfirm: 'Remove',
  budgetPlanDeleteConfirmCancel: 'Cancel',
  budgetPlanDeleteConfirmBusy: 'Removing…',
  budgetPlanDeleteError: "Couldn't remove this plan. Nothing was changed.",
  budgetPlanRemovedToast: (name: string) => `${name} removed`,
  budgetPlansEmptyTitle: 'No spending plans',
  budgetPlansEmptyBody: 'Create a short-term plan for travel, a week, or another temporary period.',
  budgetPlansCreateAction: 'Create plan',
  budgetPlansSummaryPlanned: 'Planned',
  budgetPlansSummarySpent: 'Spent',
  budgetPlansSummaryLeft: 'Left',
  budgetPlansSummaryEyebrow: (count: number, month: string) =>
    `${count} ${count === 1 ? 'plan' : 'plans'} in ${month}`,
  budgetPlansSummaryAttentionCount: (count: number) => `${count} needs attention`,
  budgetPlansSummarySpentOf: () => 'spent of',
  budgetPlansSummaryUsed: (percentage: number) => `${percentage}% used`,
  budgetPlansSummaryLifecycleLabel: 'Lifecycle',
  budgetPlansSummaryUpcomingLabel: 'Upcoming',
  budgetPlansSummaryActiveCount: (count: number) => `${count} active`,
  budgetPlansSummaryUpcomingPlansCount: (count: number) =>
    `${count} ${count === 1 ? 'plan' : 'plans'}`,
  budgetPlansSummaryUpcomingCount: (count: number) => `${count} upcoming`,
  budgetPlansSummaryItemized: (amount: string, percentage: number) => `${amount} · ${percentage}%`,
  budgetPlansSummaryItemizedLabel: 'Itemized',
  budgetPlansSummaryOnTrackCount: (count: number) => `${count} on track`,
  budgetPlansSummaryWatchCount: (count: number) => `${count} watch`,
  budgetPlansSummaryOverCount: (count: number) => `${count} over`,
  budgetPlansStatusUpcoming: 'Upcoming',
  budgetPlansStatusOnTrack: 'On track',
  budgetPlansStatusWatch: 'Watch',
  budgetPlansStatusOver: 'Over',
  budgetPlansLeftStatus: 'left',
  budgetPlansOverStatus: 'over',
  budgetPlansRemoveA11y: 'Remove plan',
  budgetPlansOpenDetailsA11y: (name: string) => `Open ${name} details`,
  budgetPlansDateRange: (start: string, end: string) => `${start} - ${end}`,
  budgetPlansDateWithLifecycle: (range: string, lifecycle: string) => `${range} · ${lifecycle}`,
  budgetPlansEndsToday: 'ends today',
  budgetPlansEndsTomorrow: 'ends tomorrow',
  budgetPlansDaysLeft: (days: number) => `${days} days left`,
  budgetPlansStartsTomorrow: 'starts tomorrow',
  budgetPlansStartsInDays: (days: number) => `starts in ${days} days`,
  budgetPlansEndedYesterday: 'ended yesterday',
  budgetPlansEndedDaysAgo: (days: number) => `ended ${days} days ago`,
  budgetPlansCardBalanceMeta: (currency: string, status: string) => `${currency} ${status}`,
  budgetPlansCardBalanceA11y: (amount: string, meta: string) => `${amount} ${meta}`,
  budgetPlansCardSpentOf: (spent: string, total: string) => `${spent} / ${total} spent`,
  budgetPlansPaceAhead: (points: number) => `${points} pts ahead of pace`,
  budgetPlansPaceUnder: (points: number) => `${points} pts under pace`,
  budgetPlansPaceEven: onPace,
  budgetPlansFinishedLeft: (amount: string) => `${amount} left at finish`,
  budgetPlansFinishedOver: (amount: string) => `${amount} over at finish`,
  budgetPlansCardAllocationFooter: (assigned: string, flexible: string) =>
    `${assigned} assigned · ${flexible} flexible`,
  budgetPlansDetailAssigned: 'Assigned',
  budgetPlansDetailFlexible: 'Flexible',
  budgetPlansDetailTitle: 'Plan',
  budgetPlansHeroLeftOf: (total: string) => `Left of ${total}`,
  budgetPlansHeroOverBy: 'Over by',
  budgetPlansHeroUsedLine: (percent: number, day: number, days: number) => [
    { strong: `${percent}%` },
    ' used · day ',
    { strong: `${day}` },
    ` of ${days}`,
  ],
  budgetPlansHeroPaceAhead: (points: number, timing: string) => [
    { strong: pacePointsLabel(points) },
    ` ahead · ${timing}`,
  ],
  budgetPlansHeroPaceUnder: (points: number, timing: string) => [
    { strong: pacePointsLabel(points) },
    ` under · ${timing}`,
  ],
  budgetPlansHeroOnPace: (timing: string) => [{ strong: onPace }, ` · ${timing}`],
  budgetPlansHeroPlanned: 'Planned',
  budgetPlansHeroUpcomingLine: (days: number, timing: string) => [
    { strong: days === 1 ? '1 day' : `${days} days` },
    ` · ${timing}`,
  ],
  budgetPlansHeroPerDay: (amount: string) => [{ strong: `${amount} EGP` }, ' a day'],
  budgetPlansHeroEndedUsedLine: (percent: number, days: number) => [
    { strong: `${percent}%` },
    days === 1 ? ' used · 1 day' : ` used · ${days} days`,
  ],
  budgetPlansHeroEndedDaysAgo: (days: number) => ['Ended ', { strong: `${days} days` }, ' ago'],
  budgetPlansHeroEndedYesterday: 'Ended yesterday',
  budgetPlansHeroWithinLimit: 'Within limit',
  budgetPlansDetailEditAccessibility: 'Edit plan',
  budgetPlansDetailRemove: 'Remove',
  budgetPlansDetailNotFoundTitle: 'This plan is gone',
  budgetPlansDetailNotFoundBody: 'It no longer exists.',
  budgetPlansDetailLoadErrorTitle: "Couldn't load your plan.",
  budgetPlansDetailRefreshErrorTitle: "Couldn't refresh this plan.",
  budgetPlansDetailLoadErrorDescription:
    'Something went wrong reading your data. Nothing was changed.',
  budgetPlansDetailRetry: 'Try again',
  budgetPlansDetailCategories: 'Category limits',
  budgetPlansDetailLimitsAssigned: (amount: string) => `${amount} assigned`,
  budgetPlansDetailNoCategoryLimit: 'No category limit',
  budgetPlansSpentStatus: 'spent',
  budgetPlansDetailFlexibleLeft: 'Left in flexible',
  budgetPlansDetailFlexibleOver: 'Over in flexible',
  budgetPlansDetailBalance: (amount: string, status: string) => `${amount} ${status}`,
  budgetPlansDetailLimitSpentOf: (spent: string, limit: string) => `${spent} of ${limit} spent`,
  budgetPlansDetailCategoryA11y: (name: string, caption: string, balance: string, tag?: string) =>
    `${name}, ${caption}, ${balance}${tag === undefined ? '' : `, ${tag}`}`,
  budgetPlansDetailUnallocatedA11y: (category: string, spent: string) =>
    `${category}, ${spent} spent, included with no category limit`,
  budgetPlansDetailSpending: 'Spending',
  budgetPlansDetailSpendingSeeAll: 'See all',
  budgetPlansDetailSpendingSeeAllA11y: (count: number) => `See all ${count} transactions`,
  budgetPlansDetailSpendingShowLess: 'Show less',
  budgetPlansDetailSpendingShowLessA11y: (count: number) => `Show the ${count} newest transactions`,
  budgetPlansDetailSpendingEmptyOne: (category: string, startDate: string) =>
    `Nothing yet. ${category} spending from ${startDate} counts here.`,
  budgetPlansDetailSpendingEmptyMany: (count: number, startDate: string) =>
    `Nothing yet. Spending in its ${count} categories from ${startDate} counts here.`,
  budgetPlansDetailSpendingEmptyEnded: 'Nothing was spent in this plan.',
  budgetPlansDetailSpendingRowA11y: (
    title: string,
    amount: string,
    date: string,
    category: string,
  ) => `${title}, ${amount}, ${date}, ${category}`,
  budgetPlansAllocationChipA11y: (
    category: string,
    spent: string,
    allocated: string,
    percentage: number,
  ) => `${category}, ${spent} of ${allocated}, ${percentage}% used`,
  budgetPlansCategoryChipA11y: (category: string, spent: string) => `${category}, ${spent} spent`,
  budgetPlansMoreCategoriesA11y: (count: number) =>
    `${count} more ${count === 1 ? 'category' : 'categories'}`,
  budgetPlansCategoriesCount: (count: number) =>
    count === 1 ? '1 category' : `${count} categories`,
  budgetPlansAllocationBuffer: (amount: string) => `${amount} buffer`,
  currencyEgp: 'EGP',
  budgetCopyTitle: 'Copy budget',
  budgetCopySourceLabel: 'Copy from',
  budgetCopySelectAll: 'Select all',
  budgetCopyClear: 'Clear',
  budgetCopyCancel: 'Cancel',
  budgetCopyApply: 'Apply',
  budgetCopyPreviewError: "Couldn't load your budgets.",
  budgetCopyRetry: 'Try again',
  budgetCopyError: "Couldn't copy these budgets. Nothing was changed.",
  budgetCopyEmptyTitle: 'Nothing to copy',
  budgetCopyEmptyBody: (month: string) => `${month} has no budgets.`,
  budgetCopySelection: (checked: number, total: number, source: string, target: string) =>
    `${checked} of ${total} selected · ${source} → ${target}`,
  budgetCopyActionSeparator: ' · ',
  budgetCopyRowCaption: (category: string, group: string) => `${category} · ${group}`,
  budgetCopiedToast: (count: number) =>
    count === 1 ? '1 budget copied' : `${count} budgets copied`,
  budgetCopyStatusNew: 'New',
  budgetCopyStatusWillReplace: 'Will replace',
  budgetCopyToggleA11y: (name: string) => `Toggle ${name}`,
  budgetEmptyMonthTitle: (month: string) => `${month} has no budgets yet`,
  budgetEmptyMonthBody: (previousMonth: string) =>
    `Here is what ${previousMonth} used. Keep it, or start empty.`,
  budgetEmptyMonthCardTitle: (previousMonth: string) => `${previousMonth}'s budgets`,
  budgetEmptyMonthMore: (names: readonly string[]) =>
    `and ${names.length} more: ${names.join(', ')}`,
  budgetEmptyMonthUseThese: (month: string) => `Use these for ${month}`,
  budgetEmptyMonthStartEmpty: 'Start empty',
  loadingBudgetA11y: 'Loading budget',

  // Budget: 50/30/20 lens
  budgetLensBudgets: 'Budgets',
  budget5030TabLens: '50/30/20',
  budget5030MonthlyIncome: 'Monthly income',
  budget5030EditIncome: 'Edit',
  budget5030SetIncomeCta: 'Set your monthly income',
  budget5030SetIncomeCtaBody:
    'Add your expected monthly income to see how your budget aligns with the 50/30/20 rule.',
  budget5030NeedLabel: 'Needs',
  budget5030WantLabel: 'Wants',
  budget5030SavingsLabel: 'Savings',
  budget5030NeedPct: '50%',
  budget5030WantPct: '30%',
  budget5030SavingsPct: '20%',
  budget5030StatusOnTrack: 'On track',
  budget5030StatusOver: 'Over',
  budget5030StatusAhead: 'Ahead',
  budget5030StatusBehind: 'Behind',
  budget5030Unallocated: 'Unallocated',
  budget5030OverAllocated: 'Over-allocated by',
  budget5030Ungrouped: 'Ungrouped',
  budget5030SavingsCaption:
    "Savings moved as transfers won't show as spend — the allocation still reflects your plan.",
  budget5030AllocatedLabel: 'Allocated',
  budget5030TargetLabel: 'Target',
  budget5030GroupNeed: 'Need',
  budget5030GroupWant: 'Want',
  budget5030GroupSavings: 'Savings',
  budget5030SummaryEyebrow: (month: string) => `50/30/20 plan · ${month}`,
  budget5030DaysLeft: (days: number) => (days === 1 ? '1 day left' : `${days} days left`),
  budget5030LifecyclePlanned: 'Planned',
  budget5030LifecycleComplete: 'Complete',
  budget5030LeftToPlan: 'EGP left to plan',
  budget5030OverIncome: 'EGP over planned income',
  budget5030SetPlanningIncome: 'Set monthly planning income',
  budget5030PlannedOfIncome: (planned: string, income: string) =>
    `${planned} planned of ${income} income`,
  budget5030IncomeNeeded: 'Income is needed to calculate rule targets',
  budget5030NoBudgets: (month: string) => `No category budgets planned for ${month}`,
  budget5030PlannedPercentage: (percentage: number) => `${percentage}% planned`,
  budget5030PlannedOfConnector: 'planned of',
  budget5030PlannedConnector: 'planned',
  budget5030NotReady: 'Not ready',
  budget5030IncomeMetric: 'Income',
  budget5030PlannedMetric: 'Planned',
  budget5030NotGroupedMetric: 'Not grouped',
  budget5030EditIncomeA11y: 'Edit monthly planning income',
  budget5030BreakdownTitle: 'Rule breakdown',
  budget5030BreakdownSubtitle: 'Plan + recorded result',
  budget5030StatusIncomeNeeded: 'Income needed',
  budget5030SummaryIncomeNeeded: (group: string) => `${group} needs income`,
  budget5030SummaryNoPlan: (group: string) => `${group} no plan`,
  budget5030StatusNoPlan: 'No plan yet',
  budget5030StatusWithinCap: 'Within cap',
  budget5030StatusOverCap: 'Over cap',
  budget5030StatusTargetMet: 'Target met',
  budget5030StatusBelowTarget: 'Below target',
  budget5030BucketSummary: (planned: string, target: string, actual: string) =>
    `${planned} planned of ${target} · ${actual}`,
  budget5030Spent: (amount: string) => `${amount} spent`,
  budget5030ActualNotTracked: 'Actual not tracked',
  budget5030Unavailable: '—',
  budget5030BucketA11y: (group: string, status: string, details: string, variance: string) =>
    `${group}, ${status}. ${details}. ${variance}`,
  budget5030VarianceLeft: 'EGP room',
  budget5030VarianceOver: 'EGP over',
  budget5030VarianceAbove: 'EGP above target',
  budget5030VarianceShort: 'EGP short',
  budget5030TargetMetric: 'Target',
  budget5030SpentMetric: 'Spent',
  budget5030ActualMetric: 'Actual',
  budget5030PlanShare: (percentage: number, group: string) => `${percentage}% of ${group} plan`,
  budget5030SpentOfPlanned: (spent: string, planned: string) => `${spent} / ${planned}`,
  budget5030UnbudgetedMeta: 'unbudgeted',
  budget5030PlannedOnly: (planned: string) => `${planned} planned`,
  budget5030ManageGroup: (group: string) => `Manage ${group} budgets`,
  budget5030InsightIncomeNeeded: 'Set monthly income to calculate this rule target.',
  budget5030InsightNoPlan: (group: string) => `${group} has no planned budget yet.`,
  budget5030InsightRecordedBelowPlan: (group: string, amount: string) =>
    `Recorded ${group} spending is ${amount} EGP below the amount planned so far.`,
  budget5030InsightRecordedAbovePlan: (group: string, amount: string) =>
    `Recorded ${group} spending is ${amount} EGP above the amount planned so far.`,
  budget5030InsightOverCap: (group: string, amount: string) =>
    `${group} is ${amount} EGP above its rule cap.`,
  budget5030InsightTargetMet: (amount: string) =>
    `The savings plan is ${amount} EGP above its rule target.`,
  budget5030InsightTargetMatched: 'The savings plan meets its rule target.',
  budget5030InsightBelowTarget: (amount: string) =>
    `The savings plan is ${amount} EGP below its rule target.`,
  budget5030NotGroupedTitle: 'Not grouped',
  budget5030NotGroupedBody: 'Not counted in the rule breakdown',
  budget5030NotGroupedAmounts: (planned: string, spent: string) =>
    `${planned} planned · ${spent} spent`,
  budget5030SetIncomeMetric: 'Set income',
  // Income sheet
  incomeSheetTitle: 'Monthly planning income',
  incomeSheetDescription: (monthLabel: string | undefined) =>
    monthLabel
      ? `This value applies only to your ${monthLabel} budget plan.`
      : 'This value applies only to the selected budget month.',
  incomeSheetAmountLabel: (monthLabel: string | undefined) =>
    monthLabel ? `Expected income for ${monthLabel}` : 'Expected monthly income',
  incomeSheetAmountPlaceholder: '0.00',
  incomeSheetSuggestionNote: 'Pre-filled from your last 3 months of income',
  incomeSheetSaveCta: 'Save',
  incomeSheetSaveError: 'Could not save expected income. Please try again.',
  incomeSheetAmountRequired: 'Enter your monthly income',
  incomeSheetAmountInvalid: 'Amount must be at least 0.01',

  // U25 Settings Categories
  categoriesTitle: 'Categories',
  categoriesTabExpense: 'Expense',
  categoriesTabIncome: 'Income',
  categoriesTypeAccessibility: 'Category type',
  categoriesEditAccessibility: 'Edit category',
  categoriesDeleteAccessibility: 'Delete category',
  categoriesDefaultSection: 'DEFAULTS',
  categoriesCustomSection: 'CUSTOM',
  categoriesAddBtn: 'Add Category',
  categoriesLimitMsg: 'Maximum 30 custom categories reached',
  categoriesAddSheetTitle: 'New Category',
  categoriesEditSheetTitle: 'Edit Category',
  categoriesNameLabel: 'Name',
  categoriesNamePlaceholder: 'e.g. Travel',
  categoriesTypeLabel: 'TYPE',
  categoriesIconLabel: 'ICON',
  categoriesColorLabel: 'COLOR',
  categoriesSaveCta: 'Save',
  categoriesErrNameRequired: 'Category name is required',
  categoriesErrNameTooLong: 'Name must be 50 characters or less',
  categoriesErrNameDuplicate: 'This name is already used',
  categoriesErrIconRequired: 'Please select an icon',
  categoriesSaveError: 'Could not save this category. Please try again.',
  categoriesDeleteTitle: 'Delete Category',
  categoriesDeleteBody: (name: string) => `Delete "${name}"? This cannot be undone.`,
  categoriesDeleteConfirm: 'Delete',
  categoriesDeleteCancel: 'Cancel',
  categoriesDeleteError: "Couldn't delete this category. Nothing was changed.",
  categoriesReassignTitle: (name: string) => `"${name}" is in use`,
  categoriesReassignBody: 'Move to:',
  categoriesReassignConfirm: 'Move & Delete',
  categoriesReassignError: "Couldn't move this category. Nothing was changed.",
  categoriesReassignPlanOverlap: (sourcePlan: string, targetPlan: string) =>
    `Cannot merge categories used by overlapping spending plans: ${sourcePlan} and ${targetPlan}.`,

  // U23 Settings rows (categories row)
  settingsCategoriesRow: 'Categories',
  settingsCategoriesDesc: 'Manage expense and income categories',

  // U6 Add Transaction sheet
  addTxTitle: 'Add transaction',
  addTxTypeExpense: 'Expense',
  addTxTypeIncome: 'Income',
  addTxTypeCardCredit: 'Card credit',
  addTxTypeTransfer: 'Transfer',
  addTxTypeCCPayment: 'CC Payment',
  addTxTypeSelectorA11y: 'Transaction type',
  addTxPickerAccessibility: (label: string, value: string) => `${label}, ${value}`,
  addTxAmountInputAccessibility: 'Transaction amount',
  addTxAmountPlaceholder: '0',
  addTxDataLoadError: "Couldn't load your accounts and categories.",
  addTxDataLoadRetry: 'Try again',
  cardCreditTitle: 'Card credit',
  addTxSupportExpense: 'Records spending from this account.',
  addTxSupportIncome: 'Adds cash received to this account.',
  addTxSupportCardCredit: 'Reduces card debt and offsets spending.',
  addTxSupportTransfer: 'Moves money between your accounts.',
  addTxSupportCcPayment: 'Pays down a credit card from an asset account.',
  addTxFromLabel: 'From',
  addTxToLabel: 'To',
  addTxCategoryLabel: 'Category',
  addTxDateLabel: 'Date',
  addTxTimeLabel: 'Time',
  addTxNoteLabel: 'Note',
  addTxNotePlaceholder: 'Add a note (optional)',
  addTxRateLabel: 'Rate',
  addTxRateSubGlobal: 'EGP per 1 USD · global rate',
  addTxRateSubCustom: 'EGP per 1 USD · custom rate',
  addTxRateOverrideLabel: 'Override',
  addTxRateInputAccessibility: 'Exchange rate in EGP per 1 USD',
  addTxRatePlaceholder: '0.00',
  addTxSaveCta: 'Save',
  editTxSaveCta: 'Save changes',
  addTxErrAmountRequired: 'Enter an amount',
  addTxErrAmountZero: 'Amount must be at least 0.01',
  addTxErrAccountRequired: 'Select an account',
  addTxErrFromRequired: 'Select source account',
  addTxErrToRequired: 'Select destination account',
  addTxErrSameAccount: 'From and To must be different accounts',
  addTxErrCategoryRequired: 'Select a category',
  addTxErrCategoryMismatch: 'Select a category that matches this transaction',
  addTxErrCcPaymentSourceMustBeAsset: 'Pay from an asset account',
  addTxErrCcPaymentTargetMustBeCC: 'Pay to a credit card account',
  addTxErrTransferNoCc: 'Use Credit Pay for credit card moves',
  addTxErrRateRequired: 'Enter the exchange rate',
  addTxErrRateInvalid: 'Enter a valid rate greater than 0',
  // The shortfall is in the destination account's currency; same copy as the pay sheet's.
  addTxErrConvertedBelowMin: (currency: string) =>
    `Converts to less than 0.01 ${currency} at this rate`,
  addTxErrAmountUnstorable: "Amounts this large can't be stored",
  // Save-time fallback for the same 'zero-destination' throw addTxErrConvertedBelowMin already
  // catches pre-submit; no currency here, this banner has no field to anchor one to (#363).
  addTxErrDestinationTooSmall: 'Too small to convert at this rate',
  addTxErrCardCreditExceedsLiability: 'Card credit cannot exceed the current card balance',
  addTxErrCcPaymentExceedsLiability: 'Payment cannot exceed the current card balance',
  addTxInsufficientBalance: (name: string) => `Insufficient balance in ${name}`,
  addTxPickToTitle: 'To Account',
  addTxPickCategoryTitle: 'Select category',

  // U5 Transaction List
  transactions: 'Transactions',
  loadingTransactionsA11y: 'Loading transactions',
  loadingTransactionA11y: 'Loading transaction',
  searchTransactionsPlaceholder: 'Search transactions',
  filterAll: 'All',
  filterExpense: 'Expense',
  filterIncome: 'Income',
  filterTransfer: 'Transfer',
  filterCcPayment: 'Credit Pay',
  transferTitle: 'Transfer',
  unknownAccount: 'Unknown account',
  deletedAccount: 'Deleted Account',
  unnamedAccount: 'Unnamed account',
  uncategorized: 'Uncategorized',
  noResultsHeadline: 'No transactions found',
  noResultsSubtext: 'Try a different search term or filter.',
  todayLabel: 'Today',
  yesterdayLabel: 'Yesterday',

  // U7 Transaction Detail
  goBackAccessibility: 'Go back',
  detailHeader: 'Transaction',
  detailEditAccessibility: 'Edit transaction',
  detailCategory: 'Category',
  detailAccount: 'Account',
  detailAccountArchived: 'Archived',
  detailDate: 'Date',
  detailTime: 'Time',
  detailAmountInEgp: 'Amount in EGP',
  detailAmountInUsd: 'Amount in USD',
  detailAmountOverline: 'Amount',
  detailExchangeRate: 'Rate',
  detailExchangeRateSentence: (rate: string) => `1 USD = ${rate} EGP`,
  detailBudget: 'Budget',
  detailSource: 'Source',
  detailBudgetUnavailable: 'Budget unavailable',
  detailManualSource: 'Manual entry',
  detailNote: 'Note',
  detailNoteEmpty: 'No note',
  capturedBadge: 'Captured',
  editTxTitle: 'Edit transaction',
  deleteTransaction: 'Delete',
  deleteConfirmTitle: 'Delete this transaction?',
  deleteConfirmBodyExpense: (amount: string, account: string) =>
    `${amount} returns to ${account}. This cannot be undone.`,
  deleteConfirmBodyIncome: (amount: string, account: string) =>
    `${amount} leaves ${account}. This cannot be undone.`,
  deleteConfirmBodyTransfer: (amount: string, source: string, destination: string) =>
    `${amount} moves back to ${source} from ${destination}. This cannot be undone.`,
  deleteConfirmBodyCardPayment: (amount: string, source: string, card: string) =>
    `${amount} moves back to ${source} and is owed on ${card} again. This cannot be undone.`,
  deleteConfirmBodyCardCredit: (amount: string, card: string) =>
    `${amount} is owed on ${card} again. This cannot be undone.`,
  deleteConfirmDeleting: 'Deleting…',
  deleteCancel: 'Cancel',
  detailNotFoundHeadline: 'Transaction not found',
  detailNotFoundCta: 'Back to transactions',
  errDeleteFailed: "Couldn't delete this transaction. Nothing was changed.",
  typeBadgeExpense: 'Expense',
  typeBadgeIncome: 'Income',
  typeBadgeTransfer: 'Transfer',
  typeBadgeCcPayment: 'CC Payment',

  // U31 Advanced Filter Drawer
  filterTitle: 'Filters',
  filterReset: 'Reset',
  filterApply: 'Apply',
  filterApplyWithCount: (n: number) => `Apply (${n})`,
  filterSearchClearAccessibility: 'Clear search',
  filterSearchButtonAccessibility: 'Filter',
  filterAccessibilityWithActiveCount: (label: string, n: number) => `${label}, ${n} active`,

  filterSectionAccounts: 'Accounts',
  filterSectionCategories: 'Categories',
  filterSectionDate: 'Date',
  filterSectionAmount: 'Amount',
  filterSectionAmountType: 'Amount type',
  filterSectionRepeats: 'Repeats',
  filterSectionCommitments: 'Commitments',

  filterAllAccounts: 'All accounts',
  filterAllCategories: 'All categories',
  filterAllAmountTypes: 'All types',
  filterAllRepeats: 'All',
  filterAllCommitments: 'All commitments',
  filterAllGroups: 'All groups',

  datePresetToday: 'Today',
  datePresetThisWeek: 'This week',
  datePresetThisMonth: 'This month',
  datePresetLastMonth: 'Last month',
  datePresetLast30Days: 'Last 30 days',
  datePresetThisYear: 'This year',
  datePresetAllTime: 'All time',
  datePresetCustom: 'Custom...',
  filterCustomDateRangeTitle: 'Custom date range',
  filterCustomFromLabel: 'From',
  filterCustomToLabel: 'To',

  filterPickAccountsTitle: 'Select Accounts',
  filterPickCategoriesTitle: 'Select Categories',
  filterPickerDone: 'Done',

  filterAmountFromPlaceholder: 'Min',
  filterAmountToPlaceholder: 'Max',
  filterAmountMinPlaceholder: '0',
  filterAmountMaxPlaceholder: '∞',
  filterAmountCurrencyAccessibility: 'Amount currency',

  filterCategoryTypeExpense: 'Expense',
  filterCategoryTypeIncome: 'Income',

  // Commitments: C1 List
  commitmentsTitle: 'Commitments',
  loadingCommitmentsA11y: 'Loading commitments',
  searchCommitmentsPlaceholder: 'Search commitments',
  commitmentsTotalCommitted: 'Total committed',
  // Not commitments-specific: `formatCurrencyTotals` in `format_amount.ts` is the shared join.
  currencyTotalsSeparator: '  ·  ',
  currencyTotalsUnavailable: '—',
  commitmentsOverdue: 'Overdue',
  commitmentsDueToday: 'Due today',
  commitmentsUpcoming: 'Upcoming',
  commitmentsPaid: 'Paid',
  commitmentsSkipped: 'Skipped',
  commitmentsSectionSumEstimate: (sum: string) => `~ ${sum}`,
  commitmentsTallyOnePayment: 'payment',
  commitmentsTallyPayments: 'payments',
  commitmentsTallyNamedCount: (count: string, unit: string) => `· ${count} ${unit}`,
  commitmentsSectionA11y: (section: string, sum: string, count: string) =>
    `${section}, ${sum}, ${count} payments`,
  commitmentsSectionOneA11y: (section: string, sum: string) => `${section}, ${sum}, 1 payment`,
  commitmentsSectionLoadingA11y: (section: string) => `${section}, loading`,
  commitmentsHeroTitle: 'Left to pay',
  commitmentsHeroTitleScoped: (account: string) => `Left to pay · ${account}`,
  commitmentsHeroCommitted: 'Committed',
  commitmentsHeroPercent: (pct: number) => `${pct}% paid`,
  commitmentsHeroPercentUnavailable: '— paid',
  commitmentsHeroCarriedOverdue: (count: number) => `${count} overdue`,
  // Leading space: it follows the danger segment on one line.
  commitmentsHeroCarried: ' carried',
  commitmentsHeroCounterA11y: (status: string, count: number) =>
    count === 1 ? `${status}, 1 payment` : `${status}, ${count} payments`,
  commitmentsHeroCounterUnavailableA11y: (status: string) => `${status}, —`,

  // Commitments: C2 Add / C3 Edit
  commitmentsAddTitle: 'Add commitment',
  commitmentsEditTitle: 'Edit commitment',
  commitmentsFieldName: 'Name',
  commitmentsFieldCurrency: 'Currency',
  commitmentsFieldCategory: 'Category',
  commitmentsFieldRecurrence: 'Repeats',
  commitmentsFieldStartDate: 'Starts',
  commitmentsFieldDuration: 'Ends',
  commitmentsFieldNotes: 'Note',
  commitmentsAmountFixed: 'Fixed',
  commitmentsAmountVariable: 'Variable',
  commitmentsTypeFixedAmount: 'Fixed amount',
  commitmentsTypeVariesEachTime: 'Varies each time',
  commitmentsTypeFixedSupport: 'The same amount every cycle.',
  commitmentsTypeVariableSupport:
    'Enter each amount when you pay. The estimate sets the hero and the totals.',
  commitmentsStripNoAccount: 'No account',
  commitmentsAmountTypeSelectorA11y: 'Amount type',
  commitmentsAmountInputAccessibility: 'Commitment amount',
  commitmentsRecurrenceCustom: 'Custom',
  commitmentsRecurrenceEvery: 'Every',
  commitmentsRepeatsUnitDays: 'days',
  commitmentsRepeatsUnitWeeks: 'weeks',
  commitmentsRepeatsUnitMonths: 'months',
  commitmentsRepeatsUnitYears: 'years',
  commitmentsRepeatsUnitA11y: 'Repeat unit',
  commitmentsDurationAfterCount: 'After N payments',
  commitmentsDurationUntilDate: 'Until date',
  commitmentsEndsNever: 'Never',
  commitmentsEndsRowNever: 'Never',
  commitmentsDurationStopAfter: 'Stop after',
  commitmentsEndsOptionNever: 'Never',
  commitmentsEndsOptionAfterCount: 'After a number of payments',
  commitmentsEndsOptionUntilDate: 'On a date',
  commitmentsEndsUntilLabel: 'Last payment on or before',
  commitmentsEndsDateRow: 'Date',
  commitmentsEndsStepperUnit: (n: number) => (n === 1 ? 'payment' : 'payments'),
  commitmentsEndsLastPayment: (day: string) => `Last payment ${day}`,
  commitmentsEndsAfterPreviewOne: (day: string) => `After 1 payment · last ${day}`,
  commitmentsEndsAfterPreviewMany: (count: string, day: string) =>
    `After ${count} payments · last ${day}`,
  commitmentsEndsThroughLineOne: (day: string) => `1 payment through ${day}`,
  commitmentsEndsThroughLineMany: (count: string, day: string) =>
    `${count} payments through ${day}`,
  commitmentsEndsOnDatePreviewOne: (day: string) => `On ${day} · 1 payment`,
  commitmentsEndsOnDatePreviewMany: (count: string, day: string) => `On ${day} · ${count} payments`,
  commitmentsRepeatsNext: (label: string, day: string) => `${label} · next ${day}`,
  commitmentsSave: 'Save',
  commitmentsFirstPaymentDue: (day: string) => `First payment due ${day}.`,
  commitmentsEditScheduleFootnote: 'Upcoming payments follow the new schedule. Paid ones stay.',
  commitmentsAddedToast: 'Commitment added',
  commitmentsUpdatedToast: 'Commitment updated',
  commitmentsDone: 'Done',

  // Commitments: validation errors
  commitmentsErrNameRequired: 'Name is required',
  commitmentsErrNameMax: 'Name must be 50 characters or less',
  commitmentsErrAmountRequired: 'Amount is required for fixed commitments',
  commitmentsErrAmountPositive: 'Amount must be at least 0.01',
  commitmentsErrCategoryRequired: 'Category is required',
  commitmentsErrStartDateRequired: 'Start date is required',
  commitmentsErrEndDateRequired: 'End date is required',
  commitmentsErrEndsBeforeStarts: 'End date must be on or after start date',
  commitmentsErrAfterCountRequired: 'Number of payments is required',
  commitmentsErrEveryMin: 'Must be at least 1',
  commitmentsErrEveryMax: 'Must be 365 or less',

  // Commitments: placeholders
  commitmentsNamePlaceholder: 'Rent',

  // Commitments: C4 Detail
  commitmentsDetailRepeats: 'Repeats',
  commitmentsDetailStarted: 'Started',
  commitmentsDetailEnds: 'Ends',
  commitmentsDetailCurrency: 'Currency',
  commitmentsDetailPaymentHistory: 'Payments',
  commitmentsDetailSeeAll: 'See all',
  commitmentsDetailCurrentCycle: 'This cycle',
  commitmentsDetailHeader: 'Commitment',
  commitmentsCadenceVaries: (recurrence: string) => `${recurrence} · varies`,
  commitmentsCadenceStopped: 'Stopped',
  commitmentsCadenceEnded: 'Ended',
  commitmentsDetailCaptionSince: (category: string, date: string) => `${category} · since ${date}`,
  commitmentsDetailCaptionStarts: (category: string, date: string) =>
    `${category} · starts ${date}`,
  commitmentsDetailEditAccessibility: 'Edit commitment',
  commitmentsDetailLoadingA11y: 'Loading commitment',
  commitmentsDetailNotFoundTitle: 'This commitment is gone',
  commitmentsDetailNotFoundBody: 'It no longer exists.',
  commitmentsDetailLoadErrorTitle: "Couldn't load this commitment.",
  commitmentsDetailLoadErrorDescription:
    'Something went wrong reading your data. Nothing was changed.',
  commitmentsDetailRefreshErrorTitle: "Couldn't refresh this commitment.",
  commitmentsMarkAsPaid: 'Pay',
  commitmentsSkip: 'Skip',
  commitmentsViewTransaction: 'View transaction',
  commitmentsCyclePaidLine: (distance: string) => `paid · ${distance}`,
  commitmentsCycleSkippedLine: (distance: string) => `skipped · ${distance}`,
  commitmentsSkipConfirmTitle: 'Skip this payment?',
  commitmentsSkipConfirmBody: (name: string, day: string, amount: string, month: string) =>
    `${name} · ${day} · ${amount} won't count toward ${month}. The commitment keeps going.`,
  commitmentsSkipConfirmCancel: 'Cancel',
  commitmentsSkipConfirmConfirm: 'Skip',
  commitmentsSkipConfirmBusy: 'Skipping…',
  commitmentsSkipError: "Couldn't skip this payment. Nothing was changed.",
  commitmentsPaidToast: (name: string, amount: string) => `${name} paid · ${amount}`,
  commitmentsSkippedToast: (name: string) => `${name} skipped`,
  commitmentsUndoAction: 'Undo',
  commitmentsUndoSkipError: "Couldn't undo this skip. Nothing was changed.",
  commitmentsLoadError: "Couldn't load your commitments.",
  commitmentsLoadErrorDescription:
    'Something went wrong reading your data. Your commitments are still there.',
  commitmentsRefreshError: "Couldn't refresh your commitments.",
  commitmentsLoadRetry: 'Try again',
  commitmentsSaveError: "Couldn't save this commitment. Nothing was changed. Try again.",

  // Commitments: C5 Pay Sheet
  commitmentsPayTitle: (name: string) => `Pay ${name}`,
  commitmentsPayCycleLead: (day: string) => `${day} · `,
  commitmentsPayStripCaption: 'Pays this cycle from this account.',
  commitmentsPayEstimateHint: (amount: string) =>
    `Estimated ${amount}. Enter the amount on the bill.`,
  commitmentsPayNoEstimateHint: 'Enter the amount on the bill.',
  commitmentsPayPreviewToday: (amount: string, account: string) =>
    `Writes an expense of ${amount} on ${account}, dated today.`,
  commitmentsPayPreviewOnDay: (amount: string, account: string, day: string) =>
    `Writes an expense of ${amount} on ${account}, dated ${day}.`,
  commitmentsPayCta: (amount: string) => `Pay ${amount}`,
  commitmentsPayCtaBare: 'Pay',
  commitmentsPayAmountA11y: 'Payment amount',
  commitmentsPayErrAmountRequired: 'Enter an amount',
  commitmentsPayErrAmountMin: 'Amount must be at least 0.01',
  commitmentsPayErrAccountRequired: 'Select an account',
  // For an account id the loaded non-archived list no longer holds, not an empty selection.
  commitmentsPayErrAccountUnavailable: 'This account is no longer available. Pick another.',
  // The shortfall is in the paying account's currency, which is not always USD.
  commitmentsPayErrConvertedBelowMin: (currency: string) =>
    `Converts to less than 0.01 ${currency} at this rate`,
  // Same copy as addTxErrAmountUnstorable on purpose: it is the identical assertStorable guard.
  commitmentsPayErrAmountUnstorable: "Amounts this large can't be stored",
  // Same copy as addTxErrDestinationTooSmall on purpose: it is the identical zero-destination
  // guard. The pre-submit field error reuses commitmentsPayErrConvertedBelowMin instead (#363);
  // this is the save-time fallback for whatever still reaches save after that check passed.
  commitmentsPayErrDestinationTooSmall: 'Too small to convert at this rate',

  // Commitments: Stop
  commitmentsStopLink: 'Stop this commitment',
  commitmentsStopConfirmTitle: (name: string) => `Stop ${name}?`,
  commitmentsStopConfirmUnpaidOne: 'Its 1 unpaid payment is removed.',
  commitmentsStopConfirmUnpaidMany: (count: string) => `Its ${count} unpaid payments are removed.`,
  commitmentsStopConfirmPaidOne: 'The 1 paid one stays in your history.',
  commitmentsStopConfirmPaidMany: (count: string) => `The ${count} paid ones stay in your history.`,
  commitmentsStopConfirmNothingCharged: 'Nothing is charged.',
  commitmentsStopConfirmCancel: 'Cancel',
  commitmentsStopConfirmConfirm: 'Stop',
  commitmentsStopConfirmBusy: 'Stopping…',
  commitmentsStopError: "Couldn't stop this commitment. Nothing was changed.",
  commitmentsDetailStop: 'Stop',
  commitmentsStoppedToast: (name: string) => `${name} stopped`,
  commitmentsPayError: "Couldn't save this payment. Nothing was changed. Try again.",

  // Commitments: status badges
  commitmentsStatusOverdue: 'Overdue',
  commitmentsStatusDue: 'Due',
  commitmentsStatusUpcoming: 'Upcoming',
  commitmentsStatusPaid: 'Paid',
  commitmentsStatusSkipped: 'Skipped',
  commitmentRowEstimate: (amount: string) => `~ ${amount}`,
  commitmentRowNoName: '—',
  commitmentRowDueDayWithLeg: (dueDay: string, leg: string) => `${dueDay} · ${leg}`,
  commitmentRowNoEstimate: '~',
  commitmentRowNoEstimateLabel: (code: string) => `~ ${code}`,
  commitmentRowUnavailable: '—',
  commitmentRowUnavailableLabel: (code: string) => `— ${code}`,
  commitmentDayLateOne: '1 day late',
  commitmentDayLateMany: (count: string) => `${count} days late`,
  commitmentDayDueToday: 'Due today',
  commitmentDayAheadOne: 'in 1 day',
  commitmentDayAheadMany: (count: string) => `in ${count} days`,
  commitmentDayEarlyOne: '1 day early',
  commitmentDayEarlyMany: (count: string) => `${count} days early`,
  commitmentDayOnTheDay: 'on the day',

  // Commitments: recurrence / duration labels
  commitmentsRecurrenceEveryN: (n: number, period: string) =>
    n === 1 ? `Every ${period}` : `Every ${n} ${period}s`,
  commitmentsRecurrencePeriodDay: 'day',
  commitmentsRecurrencePeriodWeek: 'week',
  commitmentsRecurrencePeriodMonth: 'month',
  commitmentsRecurrencePeriodYear: 'year',
  commitmentsRecurrenceUnitWeeks: 'Weeks',
  commitmentsRecurrenceUnitMonths: 'Months',
  commitmentsRecurrenceUnitYears: 'Years',
  commitmentsDurationAfterCountOf: (n: number) =>
    n === 1 ? 'After 1 payment' : `After ${n} payments`,
  commitmentsDurationUntilDateOf: (date: string) => `Until ${date}`,

  // Dashboard: commitments card
  dashboardCommitmentsTitle: 'Commitments',
  dashboardCommitmentsPaid: (paid: number, total: number) => `${paid} of ${total} paid`,
  dashboardCommitmentsOverdue: (count: number) => `${count} overdue`,

  // EmptyState component
  emptyAccountsHeadline: 'No accounts yet',
  emptyAccountsDescription: 'Add your first account to start tracking your money.',
  emptyAccountsArchivedOnlyHeadline: 'No active accounts',
  emptyAccountsArchivedOnlyDescription: (n: number) =>
    n === 1
      ? 'Your 1 archived account is below. Unarchive it, or add a new account.'
      : `Your ${n} archived accounts are below. Unarchive one, or add a new account.`,
  emptyTransactionsHeadline: 'No transactions yet',
  emptyTransactionsDescription: 'Your transactions will appear here once you start adding them.',
  emptyTransactionsCta: 'Add transaction',
  emptyTransactionsMonthHeadline: (month: string) => `Nothing recorded in ${month}`,
  emptyTransactionsMonthDescription: (month: string) =>
    `Add a transaction dated in ${month}, or pick another month.`,
  emptyTransactionsMonthBackCta: 'Back to this month',
  emptyCommitmentsHeadline: 'No commitments yet',
  emptyCommitmentsDescription: 'Track rent, subscriptions and loan payments in one place.',
  emptyCommitmentsCta: 'Add commitment',
  emptyFilteredHeadline: 'No results',
  emptyFilteredDescription: 'Try adjusting your filters.',
  emptyFilteredClearCta: 'Clear Filters',
  emptyCommitmentsMonthHeadline: (month: string) => `Nothing in ${month}`,
  emptyCommitmentsMonthDescription: 'No payments fall in this month.',

  // §4 Settings root: row descriptions
  settingsCurrencyDescription: 'Set your default currency and exchange rate',
  settingsCategoriesDescription: 'Manage your expense and income categories',
  settingsAboutDescription: 'App version and information',
  settingsCurrencyValue: (pair: string) => pair,

  // §4 About screen
  aboutTitle: 'About',
  aboutDataNotice: 'Hirz is local-only. All your financial data stays on your device.',
  aboutVersion: (version: string) => `Version ${version}`,
  aboutBuild: (build: string) => `Build ${build}`,

  // §4 Currency screen additions
  currencyFetchError: 'Could not update rate. Try again.',
  // The rate did save; `isRateImplausible` has no direction, so one string covers both ends.
  currencyRateImplausibleWarning: 'This rate is far outside the usual range.',
  currencyFooterNote: (name: string, code: string) =>
    `All balances and analytics are shown in ${name} (${code}).`,

  // §4 Category additions
  categoriesReassignSubtitle: (usage: {
    transactions: number;
    commitments: number;
    budgets: number;
    plans: number;
  }) => {
    const kinds = [
      usage.transactions > 0 ? countOf(usage.transactions, 'transaction') : '',
      usage.commitments > 0 ? countOf(usage.commitments, 'commitment') : '',
      usage.budgets > 0 ? countOf(usage.budgets, 'budget') : '',
      usage.plans > 0 ? countOf(usage.plans, 'spending plan') : '',
    ].filter((kind) => kind !== '');
    const listed = [kinds.slice(0, -1).join(', '), ...kinds.slice(-1)].filter(Boolean);
    return `${listed.join(' and ')} will be moved`;
  },

  // §4 EmptyState: categories variant
  emptyStateCategoriesHeadline: 'No categories yet',
  emptyStateCategoriesDescription: 'Your categories will appear here.',

  // Shared stepper
  stepperDecreaseGlyph: '−',
  stepperIncreaseGlyph: '+',
  stepperDecreaseA11y: 'Decrease',
  stepperIncreaseA11y: 'Increase',

  // Shared month filter
  monthFilterLabel: 'Month filter',
  monthFilterPreviousA11y: 'Previous month',
  monthFilterNextA11y: 'Next month',
  monthFilterOpenA11y: (month: string) => `${month}, open month picker`,
  monthPickerTitle: 'Select month',
  monthPickerPreviousYearA11y: 'Previous year',
  monthPickerNextYearA11y: 'Next year',

  // §6 Transactions: Totals strip
  totalsExpenseShareA11y: (pct: number) => `Expenses are ${pct}% of income`,
  totalsIncome: 'Income',
  totalsExpense: 'Expense',
  totalsNet: 'Net',
  totalsVsPrev: (prevLabel: string) => `vs ${prevLabel}`,
  totalsNoIncome: 'No income this month',
  totalsWithinIncome: 'Within income',
  totalsOverIncome: (pct: number) => `${pct}% of income · over`,
  totalsNetCredit: 'Credits exceed expenses',
  transactionsLoadError: "Couldn't load your transactions",
  transactionsLoadErrorDescription:
    'Something went wrong reading your data. Your transactions are still there.',
  transactionsRefreshError: "Couldn't refresh your transactions.",
  transactionsTotalsLoadError: "Couldn't load this month's figures.",
  transactionsLoadMoreError: "Couldn't load more.",
  transactionsAccountLookupError: "Couldn't load account names.",
  transactionsLoadRetry: 'Try again',

  // §6 Transactions: Hero
  transactionsHeroTitle: 'Out this month',
  transactionsHeroTitleScoped: (account: string) => `Out this month · ${account}`,
  transactionsHeroIn: 'In',
  transactionsHeroNet: 'Net',
  transactionsHeroLeftOfIncome: 'Left of income',
  transactionsHeroShareSpent: (pct: number) => `${pct}% of income spent`,
  transactionsHeroLastMonthOut: (month: string, amount: string) => `${month} ${amount}`,
  transactionsHeroSpentMore: (pct: string, month: string) => `Spent ${pct}% more than ${month}`,
  transactionsHeroSpentLess: (pct: string, month: string) => `Spent ${pct}% less than ${month}`,
  transactionsHeroSpentSame: (month: string) => `Spent the same as ${month}`,

  // List hero: one string for both tabs' heroes
  listHeroUnavailable: '—',
  listHeroCaptionSeparator: ' · ',
  listHeroDaysLeft: (days: number) => (days === 1 ? '1 day left' : `${days} days left`),
  listHeroAmountUnavailableA11y: (code: string) => `— ${code}`,

  // §6 Transactions: Search tally
  transactionsTallyResults: (month: string) => `results in ${month}`,
  transactionsTallyOneResult: (month: string) => `result in ${month}`,
  transactionsTallyNoResults: (month: string) => `No results in ${month}`,

  // §6 Transactions: Day header, spoken
  transactionsDayLoadingA11y: (day: string) => `${day}, loading`,
  transactionsDayFailedA11y: (day: string) => `${day}, total unavailable`,
  transactionsDayFiguresA11y: (day: string, net: string, count: string) =>
    `${day}, ${net}, ${count} transactions`,
  transactionsDayOneTransactionA11y: (day: string, net: string) => `${day}, ${net}, 1 transaction`,
  spokenMinus: 'minus',
  spokenPlus: 'plus',

  // §6 Transactions: Type badges
  typeBadgeCommitment: 'Commitment',
  transactionBudgetAssigned: 'Budget assigned',
  typeBadgeGoal: 'Goal',
  typeBadgeBill: 'Bill',

  // §6 Transactions: Filter sheet additions
  filterSummaryAccountsEmpty: 'All accounts',
  filterSummaryCategoriesEmpty: 'All categories',
  filterSummaryAmountEmpty: 'Any amount',
  filterSummaryAmountInvalid: 'Fix amount range',
  filterSummaryAmountUpTo: (amount: string) => `Up to ${amount}`,
  filterSummaryAmountFrom: (amount: string) => `From ${amount}`,
  filterAmountMinLabel: 'Min',
  filterAmountMaxLabel: 'Max',
  filterAmountInvalid: 'Enter a valid amount of 0 or more',
  filterAmountRangeInvalid: 'Minimum must be less than or equal to maximum',
  filterAccountAccessibility: (name: string) => `${name}, account filter`,
  filterCategoryAccessibility: (name: string) => `${name}, category filter`,
  budgetCategoryFilterAccessibility: (name: string) => `${name}, budget category filter`,
  budgetGroupFilterAccessibility: (label: string) => `${label}, budget group filter`,
  commitmentFilterAccountAccessibility: (name: string) => `${name}, commitment account filter`,
  commitmentFilterCategoryAccessibility: (name: string) => `${name}, commitment category filter`,
  commitmentFilterAmountTypeAccessibility: (label: string) =>
    `${label}, commitment amount type filter`,
  commitmentFilterRecurrenceAccessibility: (label: string) =>
    `${label}, commitment recurrence filter`,
  commitmentFilterCommitmentAccessibility: (name: string) => `${name}, commitment filter`,
  commitmentFilterAmountCurrencyAccessibility: 'Commitment amount currency',
  transactionTypeFilterAccessibility: 'Transaction type filter',
  commitmentStatusFilterAccessibility: 'Commitment status filter',

  // §6 Transactions: Detail flow (TransferFlowCard labels)
  detailFlowFromLabel: 'From',
  detailFlowToLabel: 'To',
  detailFlowCategoryLabel: 'Category',
  detailFlowSourceLabel: 'Source',
  detailOpenAccountAccessibility: (name: string, amount: string) =>
    `${name}, ${amount}, open account detail`,

  // §6 Transactions: Detail screen V2 actions + states
  detailDeleteButton: 'Delete',
  detailEditButton: 'Edit',
  detailNotFoundTitle: 'Transaction not found',
  detailNotFoundBody: 'This transaction may have been deleted.',
  detailLoadErrorTitle: "Couldn't load this transaction",
  detailLoadErrorDescription:
    'Something went wrong reading your data. The transaction is still there.',
  detailRefreshErrorTitle: "Couldn't refresh this transaction.",
  detailRefreshingAccessibility: 'Refreshing transaction',
  detailLoadRetry: 'Try again',

  // §7: Add / Edit Transaction
  addTxNoAccountsTitle: 'No accounts yet',
  addTxNoAccountsBody: 'Add an account first to record transactions.',
  addTxNoAccountsCta: 'Add account',
  addTxRateSourceStored: 'Using stored rate',
  addTxRateSourceCustomPerUsd: 'Custom rate · EGP per 1 USD',
  addTxRateLastUpdated: (date: string) => `Last updated ${date}`,
  addTxRateResetToStored: 'Reset to stored rate',
  addTxRateResetToStoredAccessibility: 'Reset exchange rate to the stored rate',
  addTxRateStale: 'Rate may be stale',
  addTxConvertedAmount: (amountWithCode: string) => `≈ ${amountWithCode}`,
  addTxConvertedAmountNone: '≈ —',
  addTxBudgetOptionAccessibility: (name: string, amount: string) => `${name}, ${amount} EGP`,

  // Swipe actions: shared labels
  swipeEdit: 'Edit',
  swipeDelete: 'Delete',
  swipeSkip: 'Skip',
  swipePay: 'Pay',
  swipeRemove: 'Remove',

  // Budget: swipe delete confirm
  budgetDeleteConfirmBody: (name: string) =>
    `Remove ${name}? Its transactions stay in the category and their spending becomes unassigned.`,
  budgetDeleteConfirmConfirm: 'Remove',
  budgetDeleteConfirmCancel: 'Cancel',
  budgetDeleteError: "Couldn't remove this budget. Nothing was changed.",
  budgetRemoveConfirmTitle: (name: string) => `Remove the ${name} budget?`,
  budgetRemoveConfirmBusy: 'Removing…',
  budgetRemoveBodyLimitDrops: (
    categoryPossessive: string,
    month: string,
    before: string,
    afterWithCode: string,
  ) => `${categoryPossessive} ${month} limit drops from ${before} to ${afterWithCode}.`,
  budgetRemoveBodySpendingStays: (spentWithCode: string, category: string) =>
    `Its ${spentWithCode} of spending stays in ${category} as unassigned.`,
  budgetRemoveBodyNoBudgetAfter: (category: string, month: string) =>
    `${category} has no ${month} budget after this.`,
  budgetRemoveBodySpendingUnbudgeted: (spentWithCode: string) =>
    `Its ${spentWithCode} of spending counts as unbudgeted.`,
  budgetRemoveBodyNoTransactionDeleted: 'No transaction is deleted.',
  budgetRemovedToast: 'Budget removed',
} as const;
