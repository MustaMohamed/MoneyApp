// Named-file and tree-wide structural guards (#621, #338); a row fails when its file is gone.
const fs = require('fs');
const path = require('path');
const { stripComments } = require('./lib/strip-comments');

/** @typedef {{ found: (source: string) => boolean, missing: string }} Requirement */

const root = path.join(__dirname, '..');
const SCRIPT = path.relative(root, __filename);
const errors = [];

const UI = 'src/components/ui';
const BUDGET = 'src/modules/budget/screens/budget';
const TRANSACTIONS = 'src/modules/transactions/screens/transactions';
const COMMITMENTS = 'src/modules/commitments/screens/commitments';
const ACCOUNTS = 'src/modules/accounts';
const BUDGET_INDEX = `${BUDGET}/index.tsx`;
const TRANSACTIONS_INDEX = `${TRANSACTIONS}/index.tsx`;
const COMMITMENTS_INDEX = `${COMMITMENTS}/index.tsx`;
const DASHBOARD_INDEX = 'src/modules/dashboard/screens/dashboard/index.tsx';
const BUDGET_PICKER = `${TRANSACTIONS}/transaction_form/components/budget_picker_sheet.tsx`;
const LAYOUT = 'src/app/_layout.tsx';
const EMPTY_STATE = `${UI}/empty_state.tsx`;
const ERROR_STATE = `${UI}/error_state.tsx`;

function escapeRegExp(/** @type {string} */ text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// No `g` flag on a banned pattern: `exec` would carry `lastIndex` from one line to the next.
function literal(/** @type {string} */ text) {
  return new RegExp(escapeRegExp(text));
}

// The whole identifier, bare or reached through any object: `RN.StyleSheet` is `StyleSheet`.
function identifier(/** @type {string} */ name) {
  return new RegExp(`(?<![\\w$])${escapeRegExp(name)}(?![\\w$])`);
}

// The whole identifier as a member access only: `db.prepareAsync` matches, a bare `prepareAsync` does not.
function memberAccess(/** @type {string} */ name) {
  return new RegExp(`\\.${escapeRegExp(name)}(?![\\w$])`);
}

// A string-literal bracket access: `db['prepareAsync']` is `db.prepareAsync`.
function bracketAccess(/** @type {string} */ name) {
  return new RegExp(`\\[\\s*(['"\`])${escapeRegExp(name)}\\1\\s*\\]`);
}

// The name in an object pattern, nested or not, closed before `=`, `:`, `of` or a parameter list; matched across lines for a wrapped one; a shorthand object literal before the `:` of a ternary is refused too, rename the key or write `key: value`.
function destructured(/** @type {string} */ name) {
  const key = escapeRegExp(name);
  const span = '[^{}();<>]*';
  return new RegExp(
    `(?<![\\w$.])${key}(?![\\w$])(?<=\\{${span}${key})(?=${span}\\}(?:${span}\\})*\\s*(?:=(?![=>])|:|of(?![\\w$])|\\)\\s*(?:=>|\\{|:)))`,
    'g',
  );
}

// `createMoneyAppSelectors` gives a store a `useState` accessor, so `x.useState.y()` is not the hook.
const USE_STATE = /(?<![\w$])useState(?![\w$])(?!(?<=\.useState)\s*\.)/;

/** @param {RegExp} pattern @param {string} missing @returns {Requirement} */
function holds(pattern, missing) {
  return { found: (source) => pattern.test(source), missing };
}

function tag(/** @type {string} */ name) {
  return holds(new RegExp(`<${name}(?![\\w$])`), `no \`<${name}\` element`);
}

// Matched against the joined source, so `[^}]*` spans a named-import list oxfmt wrapped.
/** @param {string} module @param {string} name @returns {Requirement} */
function namedImport(module, name) {
  const importFrom = new RegExp(
    `import\\s*\\{([^}]*)\\}\\s*from\\s*['"]${escapeRegExp(module)}['"]`,
    'g',
  );
  return {
    found: (source) =>
      [...source.matchAll(importFrom)].some((match) =>
        match[1].split(',').some((entry) => entry.trim().split(/\s+/)[0] === name),
      ),
    missing: `no named import of \`${name}\` from '${module}'`,
  };
}

function herouiImport(/** @type {string} */ name) {
  return namedImport('heroui-native', name);
}

// The lookbehind keeps `items(` and `theme.ms(` out; the paren keeps a bare `ms` import out.
const RAW_SCALE = /(?<![\w.])ms\s*\(/;

/** @param {string} rel @param {'empty' | 'error'} kind */
function stateScreen(rel, kind) {
  return {
    files: [rel],
    banned: [RAW_SCALE],
    rule: 'is a raw scale call; state-screen geometry belongs in src/components/ui/state_screen.geometry.ts and other sizes in src/constants/theme.ts (#338)',
    required: [
      namedImport('@/components/ui/state_screen.geometry', 'resolveStateScreenLayout'),
      holds(
        new RegExp(`resolveStateScreenLayout\\(\\s*['"]${kind}['"]\\s*\\)`),
        `no \`resolveStateScreenLayout('${kind}')\` call`,
      ),
    ],
    needs: 'a state-screen component draws its layout from the shared resolver with its own kind',
  };
}

const LIVE_REGION = 'accessibilityLiveRegion=';
const KEPT_VIEW = /(?<![\w$])collapsable=\{false\}/;
// The props that keep a View on Android, `ViewShadowNode.cpp:50-72`; `testID={expr}` may be undefined.
const KEEPER =
  /(?<=\s)(?:collapsable=\{false\}|accessible(?:=\{true\})?(?![\w$=])|(?:testID|nativeID)="[^"]+")/;
const QUOTED = /"[^"]*"|'[^']*'|`[^`]*`/g;
// A non-empty string's contents become `x`, so a keeper word inside another prop's value reads as no prop.
function keepsView(/** @type {string} */ tag) {
  return KEEPER.test(
    tag.replace(QUOTED, (quoted) => (quoted.length > 2 ? `${quoted[0]}x${quoted[0]}` : quoted)),
  );
}
// A `<` or `>` in a prop value other than an arrow's `=>` still ends the tag early.
const OPENING_TAG = /<[A-Za-z](?:=>|[^<>])*>/g;
const KEEPS_LIVE_REGION =
  'Android flattens a view that holds layout only, and its live region goes with it (#725)';

/** @param {string} source @param {RegExp} pattern @returns {string[]} */
function tagsHolding(source, pattern) {
  return [...source.matchAll(OPENING_TAG)]
    .map(([text]) => text)
    .filter((text) => pattern.test(text));
}

/** @param {string} marker @returns {Requirement} */
function readableMarker(marker) {
  const pattern = literal(marker);
  return {
    found: (source) => source.split(marker).length - 1 === tagsHolding(source, pattern).length,
    missing: `a tag the pattern cannot read holds \`${marker}\`, so hoist the value of its prop that holds \`<\` or \`>\``,
  };
}

/** @param {string} marker @returns {Requirement[]} */
function keptLiveRegion(marker) {
  const pattern = literal(marker);
  return [
    readableMarker(marker),
    holds(pattern, `no element holds \`${marker}\``),
    {
      found: (source) => tagsHolding(source, pattern).every((text) => KEPT_VIEW.test(text)),
      missing: 'no `collapsable={false}` on the view that holds the live region',
    },
  ];
}

// `wholeSource` is regex source for the whole specifier, the string after `from`, `import` or `require(`.
function specifier(/** @type {string} */ wholeSource) {
  return new RegExp(`(?<=\\b(?:from|import|require)\\s*\\(?\\s*['"])${wholeSource}(?=['"])`);
}

const INLINE_FILTER_COPY = [
  "'Clear search'",
  "'Filter'",
  '"Amount currency"',
  '"Commitment amount currency"',
  ', account filter',
  ', category filter',
  ', commitment account filter',
  ', commitment category filter',
  ', commitment amount type filter',
  ', commitment recurrence filter',
  ', commitment filter',
  'placeholder="0"',
  'placeholder="∞"',
];

const NAMED_ROWS = [
  {
    files: [
      BUDGET_INDEX,
      `${BUDGET}/components/budget_hero.tsx`,
      `${BUDGET}/components/budget_bar.tsx`,
      `${BUDGET}/components/category_budget_row.tsx`,
      `${BUDGET}/components/budget_screen_skeleton.tsx`,
      `${BUDGET}/components/income_sheet.tsx`,
      `${BUDGET}/components/set_budget_sheet.tsx`,
      `${BUDGET}/components/fifty_thirty_twenty/index.tsx`,
      `${BUDGET}/components/fifty_thirty_twenty/monthly_rule_summary.tsx`,
      `${BUDGET}/components/fifty_thirty_twenty/rule_ledger.tsx`,
      `${BUDGET}/components/fifty_thirty_twenty/rule_bucket_row.tsx`,
      `${BUDGET}/components/fifty_thirty_twenty/rule_contributor_row.tsx`,
      `${BUDGET}/components/fifty_thirty_twenty/not_grouped_row.tsx`,
      `${TRANSACTIONS}/transaction_form/index.tsx`,
      `${TRANSACTIONS}/transaction_form/transaction_form_body.tsx`,
      BUDGET_PICKER,
      `${BUDGET}/components/spending_plan_allocation_chip.tsx`,
      `${BUDGET}/components/spending_plan_card.tsx`,
      `${BUDGET}/components/spending_plan_category_chip.tsx`,
      `${BUDGET}/components/spending_plans_lens.tsx`,
      `${BUDGET}/components/spending_plans_summary.tsx`,
      `${BUDGET}/spending_plan_detail/index.tsx`,
      `${BUDGET}/spending_plan_detail/components/spending_plan_detail_category_row.tsx`,
      `${BUDGET}/spending_plan_detail/components/spending_plan_detail_actions.tsx`,
      `${BUDGET}/spending_plan_detail/components/spending_plan_detail_flexible_card.tsx`,
      `${BUDGET}/spending_plan_detail/components/spending_plan_detail_limits_card.tsx`,
      `${BUDGET}/spending_plan_detail/components/spending_plan_detail_skeleton.tsx`,
      `${BUDGET}/spending_plan_sheet/index.tsx`,
      `${BUDGET}/spending_plan_sheet/components/spending_plan_allocations.tsx`,
      `${BUDGET}/spending_plan_sheet/components/spending_plan_sheet_fields.tsx`,
    ],
    banned: [identifier('StyleSheet')],
    rule: 'in a budget or transaction-form presentation file; style it with HeroUI and Uniwind classes',
  },
  {
    files: [
      `${BUDGET}/components/spending_plans_summary.tsx`,
      `${BUDGET}/components/budget_screen_skeleton.tsx`,
      `${BUDGET}/components/fifty_thirty_twenty/monthly_rule_summary.tsx`,
      `${BUDGET}/components/fifty_thirty_twenty/rule_ledger.tsx`,
      `${BUDGET}/category_detail/components/category_detail_skeleton.tsx`,
      `${BUDGET}/spending_plan_detail/components/spending_plan_detail_skeleton.tsx`,
    ],
    banned: [literal('shadow-none')],
    rule: "on a Budget Card; only `boxShadow: 'none'` beats HeroUI's --surface-shadow (#339)",
  },
  {
    files: [
      `${UI}/search_filter_row.tsx`,
      `${UI}/filter_accordion.tsx`,
      `${UI}/filter_sheet_frame.tsx`,
      `${UI}/filter_account_accordion.tsx`,
      `${UI}/filter_category_accordion.tsx`,
      `${UI}/filter_amount_accordion.tsx`,
      `${TRANSACTIONS}/components/search_row.tsx`,
      `${COMMITMENTS}/components/search_row.tsx`,
      `${COMMITMENTS}/filter/components/amount_type_accordion.tsx`,
      `${COMMITMENTS}/filter/components/recurrence_accordion.tsx`,
      `${COMMITMENTS}/filter/components/commitment_accordion.tsx`,
    ],
    banned: [
      ...['useCallback', 'useEffect', 'useMemo', 'useReducer'].map(identifier),
      USE_STATE,
      specifier(`[^'"]*filter\\.(?:helpers|store|hook)`),
      identifier('Colors.dark'),
      ...INLINE_FILTER_COPY.map(literal),
    ],
    rule: 'in a filter component; it holds no React hook, no filter helper, store or hook import, no `Colors.dark` and no inline copy',
  },
  {
    files: [`${BUDGET}/budget.helpers.ts`],
    banned: [
      specifier(`[^'"]*budget_categories_summary\\.helpers`),
      specifier(`[^'"]*spending_plans_summary\\.helpers`),
    ],
    rule: 'in the budget helpers; the summary helpers import from `budget.helpers.ts`, never the reverse',
  },
  {
    files: [TRANSACTIONS_INDEX],
    banned: ['useConfirmAction', 'useTransactionFormState', 'useTransactionStore'].map(identifier),
    rule: 'in the transactions template; its hook owns confirm, form and store access',
    required: [tag('ListRail')],
    needs: 'the transactions screen filters through `ListRail`',
  },
  {
    files: [`${TRANSACTIONS}/detail/index.tsx`],
    banned: [/(?<![\w$])router\./, identifier('useTransactionFormState')],
    rule: 'in the transaction detail template; its hook owns navigation and the form state',
  },
  {
    files: [BUDGET_PICKER],
    banned: [literal('} EGP')],
    rule: 'is an inline currency label; render `formatCurrencyAmount`',
    required: [holds(/\bformatCurrencyAmount\(/, 'no `formatCurrencyAmount` call')],
    needs: 'the budget picker labels its amounts through the money formatter',
  },
  {
    files: [`${UI}/screen.tsx`],
    banned: [identifier('SafeAreaView')],
    rule: 'in `Screen`; `SafeAreaView` collapses the flex chain on Android Fabric',
  },
  {
    files: [COMMITMENTS_INDEX],
    banned: [identifier('CommitmentHeader')],
    rule: 'in the commitments screen; its header is the HeroUI tab header',
    required: [tag('ListRail')],
    needs: 'the commitments screen filters through `ListRail`',
  },
  {
    files: [`${UI}/list_rail.tsx`],
    required: [tag('MonthFilter'), tag('SegmentFilter')],
    needs: 'the list rail draws `MonthFilter` over `SegmentFilter`',
  },
  {
    files: [
      `${COMMITMENTS}/detail/components/detail_actions.tsx`,
      `${TRANSACTIONS}/detail/components/action_row.tsx`,
      `${ACCOUNTS}/screens/accounts/detail/index.tsx`,
    ],
    banned: [/tone=\{?\s*['"]danger['"]\s*\}?/],
    rule: 'draws its own danger button; render `DetailDangerButton`',
    required: [tag('DetailDangerButton')],
    needs: 'the detail action row draws its danger half through `DetailDangerButton`',
  },
  {
    files: [
      BUDGET_INDEX,
      TRANSACTIONS_INDEX,
      COMMITMENTS_INDEX,
      'src/modules/goals/screens/goals/index.tsx',
    ],
    required: [
      ...['Surface', 'Separator', 'Typography'].map(herouiImport),
      tag('Surface'),
      tag('Separator'),
    ],
    needs: 'a tab screen composes its header from HeroUI `Surface`, `Separator` and `Typography`',
  },
  {
    files: [DASHBOARD_INDEX],
    required: [
      ...['Surface', 'Separator', 'Button'].map(herouiImport),
      tag('Surface'),
      tag('Separator'),
      tag('Button'),
      namedImport('@/components/ui/logo_full', 'LogoFull'),
      tag('LogoFull'),
      holds(/<LogoFull\b[^>]*\brole="header"/, 'no `<LogoFull role="header">`'),
    ],
    needs:
      'the dashboard header composes HeroUI `Surface` and `Separator`, draws `LogoFull` with the header role, and its action is a HeroUI `Button`',
  },
  {
    files: [BUDGET_INDEX],
    required: [tag('ListRail'), tag('HeaderIconAction')],
    needs:
      'the budget tab draws its month and segment rows through `ListRail` and its copy action through `HeaderIconAction`',
  },
  {
    files: [LAYOUT],
    banned: [specifier('heroui-native/provider')],
    rule: 'is the full HeroUI provider; the root layout mounts its own toast provider and portal host',
    required: [
      holds(specifier('heroui-native/provider-raw'), 'no import from `heroui-native/provider-raw`'),
      holds(
        /<SafeAreaProvider\b[^>]*\binitialMetrics=\{initialWindowMetrics\}/,
        'no `initialMetrics={initialWindowMetrics}` on `<SafeAreaProvider`',
      ),
    ],
    needs: 'the root layout mounts the raw HeroUI provider inside a seeded `SafeAreaProvider`',
  },
  {
    files: ['global.css'],
    required: [
      holds(
        /@layer theme\s*\{\s*:root\s*\{\s*@variant dark\b/,
        'no `:root { @variant dark` opening `@layer theme`',
      ),
    ],
    needs:
      "under Uniwind 1.13 HeroUI's `:root`-scoped light variant outranks an unscoped one, and the app renders light",
  },
  stateScreen(EMPTY_STATE, 'empty'),
  stateScreen(ERROR_STATE, 'error'),
  {
    files: ['src/modules/accounts/utils/account_info_rows.ts'],
    banned: [
      ...['convertCurrency', 'roundMoney', 'Math'].map(identifier),
      specifier('@/utils/money'),
    ],
    rule: 'in the account info rows; a money derivation lives in `src/modules/accounts/domain/account_figures.ts` (#666)',
  },
  {
    files: [
      `${ACCOUNTS}/components/field_message_rail.tsx`,
      `${ACCOUNTS}/components/account_form/account_color_sheet.tsx`,
    ],
    required: keptLiveRegion(LIVE_REGION),
    needs: KEEPS_LIVE_REGION,
  },
  {
    files: [`${UI}/status_track.tsx`],
    required: keptLiveRegion('{...model.a11y}'),
    needs: KEEPS_LIVE_REGION,
  },
  {
    files: [`${UI}/sheet.helpers.ts`],
    required: [
      holds(
        literal('export const SHEET_FOOTER_CLEARANCE'),
        'no `export const SHEET_FOOTER_CLEARANCE`',
      ),
    ],
    needs:
      "the sheet's resolvers live here, and the `.oxlintrc.json` override that refuses their value imports of HeroUI, gorhom and the sheet component names this path",
  },
];

const UNQUEUED_CALLS = [
  'prepareAsync',
  'prepareSync',
  'getEachAsync',
  'getEachSync',
  'execSync',
  'runSync',
  'getAllSync',
  'getFirstSync',
];

const TREE_ROWS = [
  {
    name: 'T1, every *.state.ts under src/',
    matches: (/** @type {string} */ rel) => rel.endsWith('.state.ts'),
    banned: ['useEffect', 'setTimeout', 'async', 'Promise'].map(identifier),
    rule: 'in a `.state.ts`; UI state holds no effect, timer or async work',
  },
  {
    name: 'T2, every index.tsx below a screens/ folder under src/modules/',
    matches: (/** @type {string} */ rel) =>
      rel.startsWith('src/modules/') && rel.includes('/screens/') && rel.endsWith('/index.tsx'),
    banned: [USE_STATE, identifier('useSharedValue')],
    rule: 'in a screen template; state lives in its `.state.ts` and shared values in its `.anim.ts`',
  },
  {
    name: 'T3, every .ts and .tsx under src/',
    matches: () => true,
    banned: [literal('transaction_form_v2'), literal('TransactionFormV2')],
    rule: 'names a versioned transaction form; `transaction_form` is the one canonical module',
  },
  {
    name: 'T4, every .tsx under src/',
    matches: (/** @type {string} */ rel) => rel.endsWith('.tsx'),
    required: [
      readableMarker(LIVE_REGION),
      {
        found: (/** @type {string} */ source) =>
          tagsHolding(source, literal(LIVE_REGION)).every(keepsView),
        missing:
          'an element holds `accessibilityLiveRegion=` without `collapsable={false}`, `accessible`, or a literal `testID` or `nativeID`',
      },
    ],
    needs: KEEPS_LIVE_REGION,
  },
  {
    name: 'T5, every .ts and .tsx under src/ outside src/test_helpers/',
    matches: (/** @type {string} */ rel) => !rel.startsWith('src/test_helpers/'),
    banned: ['withTransactionAsync', 'withExclusiveTransactionAsync'].map(identifier),
    rule: 'begins a plain `BEGIN`; atomic writes go through `withWriteTransactionAsync` or `withExclusiveWriteTransactionAsync` from `@/database/client`',
  },
  {
    name: 'T6, every .ts and .tsx under src/ outside src/test_helpers/',
    matches: (/** @type {string} */ rel) => !rel.startsWith('src/test_helpers/'),
    banned: UNQUEUED_CALLS.flatMap((name) => [memberAccess(name), bracketAccess(name)]),
    bannedInSource: UNQUEUED_CALLS.map(destructured),
    rule: 'skips the main connection queue; app code calls a connection through `execAsync`, `runAsync`, `getFirstAsync` and `getAllAsync` only; a shorthand object literal before the `:` of a ternary is refused too, rename the key or write `key: value`',
  },
];

const CSS_IMPORT = /^\s*import\s+['"]([^'"]*global\.css)['"]/;
const ONE_MOUNT = 'the root layout mounts exactly one';

const DELETED_PATHS = [
  `${BUDGET}/spending_plan_sheet/spending_plan_sheet.styles.ts`,
  `${UI}/tab_header.tsx`,
  `${COMMITMENTS}/components/commitment_header.tsx`,
  `${COMMITMENTS}/components/commitment_header.geometry.ts`,
  `${TRANSACTIONS}/transaction_form_v2`,
  'src/app/(app)/(tabs)/commitments/add',
  `${COMMITMENTS}/add_commitment`,
  'src/app/(app)/(tabs)/commitments/[id]/edit',
  'src/app/(app)/stacked/commitments/[id]/edit',
  `${COMMITMENTS}/edit_commitment`,
];

/** @param {string} rel @returns {string[]} */
function walk(rel) {
  return fs.readdirSync(path.join(root, rel), { withFileTypes: true }).flatMap((entry) => {
    const child = `${rel}/${entry.name}`;
    if (entry.isDirectory()) return walk(child);
    return /\.tsx?$/.test(entry.name) ? [child] : [];
  });
}

/** @type {Map<string, string[] | undefined>} */
const sources = new Map();

// Comments are blanked, not dropped, so a reported line is the line on disk; strings are kept.
function load(/** @type {string} */ rel) {
  if (!sources.has(rel)) {
    const abs = path.join(root, rel);
    const isFile = fs.statSync(abs, { throwIfNoEntry: false })?.isFile() ?? false;
    sources.set(rel, isFile ? stripComments(fs.readFileSync(abs, 'utf8').split('\n')) : undefined);
  }
  return sources.get(rel);
}

/** @param {string} rel @param {string[]} lines @param {RegExp[]} banned @param {string} [rule] */
function reportBanned(rel, lines, banned, rule) {
  lines.forEach((line, index) => {
    for (const pattern of banned) {
      const match = pattern.exec(line);
      if (match) errors.push(`${rel}:${index + 1}: \`${match[0]}\` ${rule}`);
    }
  });
}

function reportLayout(/** @type {string[]} */ lines) {
  const source = lines.join('\n');
  const at = (/** @type {number} */ offset) =>
    `${LAYOUT}:${source.slice(0, offset).split('\n').length}`;
  const openingTags = (/** @type {string} */ name) => {
    const offsets = [...source.matchAll(new RegExp(`<${name}(?![\\w$])`, 'g'))].map(
      (match) => match.index,
    );
    if (offsets.length === 0) errors.push(`${LAYOUT}: no \`<${name}\` element; ${ONE_MOUNT}`);
    for (const offset of offsets.slice(1)) {
      errors.push(`${at(offset)}: a second \`<${name}\`; ${ONE_MOUNT}`);
    }
    return offsets;
  };
  const providers = openingTags('AppToastProvider');
  const close = source.lastIndexOf('</AppToastProvider');
  for (const host of openingTags('PortalHost')) {
    if (providers.length > 0 && (host < providers[0] || host > close)) {
      errors.push(
        `${at(host)}: \`<PortalHost\` sits outside \`<AppToastProvider>\`; an overlay at the portal may call \`useToast\``,
      );
    }
  }

  const cssImports = lines.flatMap((line, index) => {
    const match = CSS_IMPORT.exec(line);
    return match ? [{ cssPath: match[1], line: index + 1 }] : [];
  });
  if (cssImports.length === 0) errors.push(`${LAYOUT}: no side-effect import of \`global.css\``);
  for (const { cssPath, line } of cssImports) {
    if (!fs.existsSync(path.resolve(root, path.dirname(LAYOUT), cssPath))) {
      errors.push(`${LAYOUT}:${line}: \`${cssPath}\` resolves to no file from src/app/`);
    }
  }
}

const namedFiles = [...new Set(NAMED_ROWS.flatMap((row) => row.files))];

for (const rel of namedFiles.filter((named) => !load(named))) {
  errors.push(`${rel}: not in the tree; move its rows in ${SCRIPT}`);
}

/** @typedef {{ banned?: RegExp[], bannedInSource?: RegExp[], rule?: string, required?: Requirement[], needs?: string }} Row */

/** @param {string} rel @param {string[]} lines @param {Row} row */
function reportRow(rel, lines, row) {
  reportBanned(rel, lines, row.banned ?? [], row.rule);
  const source = lines.join('\n');
  for (const pattern of row.bannedInSource ?? []) {
    for (const match of source.matchAll(pattern)) {
      const line = source.slice(0, match.index).split('\n').length;
      errors.push(`${rel}:${line}: \`${match[0]}\` ${row.rule}`);
    }
  }
  for (const { found, missing } of row.required ?? []) {
    if (!found(source)) errors.push(`${rel}: ${missing}; ${row.needs}`);
  }
}

for (const row of NAMED_ROWS) {
  for (const rel of row.files) {
    const lines = load(rel);
    if (lines) reportRow(rel, lines, row);
  }
}

const layout = load(LAYOUT);
if (layout) reportLayout(layout);

const srcFiles = fs.existsSync(path.join(root, 'src')) ? walk('src').sort() : [];

for (const row of TREE_ROWS) {
  const files = srcFiles.filter(row.matches);
  // A row over zero files would pass with its guard gone.
  if (files.length === 0) errors.push(`${row.name}: matches no file`);
  for (const rel of files) reportRow(rel, load(rel) ?? [], row);
}

// The screens-import rule scopes a file by the `src/` child it sits under; a child the set misses is silently out of scope.
const PLUGIN = path.join(__dirname, 'oxlint-plugin-moneyapp.js');
const SRC_ROOTS_EXEMPT = new Set(['app', 'test_helpers']);
// The suite's fake root copies this script without the plugin; the repo always has both.
if (fs.existsSync(PLUGIN) && fs.existsSync(path.join(root, 'src'))) {
  const { SRC_ROOTS } = require(PLUGIN);
  const srcChildren = fs
    .readdirSync(path.join(root, 'src'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !SRC_ROOTS_EXEMPT.has(entry.name))
    .map((entry) => entry.name)
    .sort();
  const listed = [...SRC_ROOTS].sort();
  if (srcChildren.join(',') !== listed.join(',')) {
    errors.push(
      `scripts/oxlint-plugin-moneyapp.js SRC_ROOTS [${listed.join(', ')}] differs from the folders of src/ outside app and test_helpers [${srcChildren.join(', ')}]; update the set`,
    );
  }
}

for (const rel of DELETED_PATHS) {
  if (fs.existsSync(path.join(root, rel))) {
    errors.push(`${rel}: must not exist; it was deleted and nothing may bring it back`);
  }
}

if (errors.length > 0) {
  console.error([...errors, `${SCRIPT}: ${errors.length} violation(s)`].join('\n'));
  process.exit(1);
}

console.log(
  `Structural guards validated (${namedFiles.length} named files, ${srcFiles.length} src files)`,
);
