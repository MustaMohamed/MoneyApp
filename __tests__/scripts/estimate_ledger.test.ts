import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const script = path.join(
  __dirname,
  '..',
  '..',
  '.claude',
  'skills',
  'land',
  'scripts',
  'estimate_ledger.mjs',
);

function viaStdin(cmd: string, input: unknown): string {
  const r = spawnSync('node', [script, '--stdin', cmd], {
    input: JSON.stringify(input),
    encoding: 'utf8',
  });
  expect(r.stderr).toBe('');
  expect(r.status).toBe(0);
  return r.stdout.trim();
}

function factorFrom(lines: string[] | undefined): string {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-')), 'estimates.jsonl');
  if (lines) fs.writeFileSync(file, `${lines.join('\n')}\n`);
  const r = spawnSync('node', [script, 'factor'], {
    encoding: 'utf8',
    env: { ...process.env, ESTIMATES_LEDGER: file },
  });
  expect(r.stderr).toBe('');
  expect(r.status).toBe(0);
  return r.stdout.trim();
}

// One ledger row per ticket, planned 100, merged at the given ratio, one day apart.
function tickets(count: number, ratio: number, firstDay: number): string[] {
  return Array.from({ length: count }, (_, i) =>
    JSON.stringify({
      ticket: firstDay + i,
      pr: 1000 + firstDay + i,
      merged_at: new Date(Date.UTC(2026, 0, firstDay + i)).toISOString(),
      path: 'src/a.ts',
      kind: 'changed',
      sized: null,
      planned: 100,
      at_open: Math.round(100 * ratio),
      merged: Math.round(100 * ratio),
      miss: false,
    }),
  );
}

const PLAN = [
  '## Size',
  '- `src/a.ts` ~100 changed · step 1',
  '- `src/b.tsx` ~50 new · step 2',
  '- `src/a.ts` ~20 new · step 3',
  '- `.claude/skills/emulator-verify/features/budget.md` not counted · step 4',
].join('\n');

const INPUT = {
  ticket: 302,
  pr: 1053,
  mergedAt: '2026-12-01T00:00:00Z',
  plan: PLAN,
  size: '- Size: 1 files under src/, ~99 lines (90 × 1.10), at `dc2cb03a`: `src/a.ts` ~90 changed',
  files: [
    { filename: 'src/a.ts', additions: 130, status: 'modified' },
    { filename: 'src/c.ts', additions: 40, status: 'added' },
    { filename: '__tests__/a.test.ts', additions: 99, status: 'added' },
    { filename: 'docs/x.md', additions: 5, status: 'modified' },
  ],
  atOpen: [{ filename: 'src/a.ts', additions: 110 }],
};

const ROW = { ticket: 302, pr: 1053, merged_at: '2026-12-01T00:00:00Z' };

describe('the estimate ledger', () => {
  test('rows: one per src/ file planned or delivered, a repeated plan path summed, misses marked', () => {
    expect(JSON.parse(viaStdin('rows', INPUT))).toEqual([
      {
        ...ROW,
        path: 'src/a.ts',
        kind: 'changed',
        sized: 90,
        planned: 120,
        at_open: 110,
        merged: 130,
        miss: false,
      },
      {
        ...ROW,
        path: 'src/b.tsx',
        kind: 'new',
        sized: null,
        planned: 50,
        at_open: 0,
        merged: 0,
        miss: false,
      },
      {
        ...ROW,
        path: 'src/c.ts',
        kind: 'new',
        sized: null,
        planned: null,
        at_open: 0,
        merged: 40,
        miss: true,
      },
    ]);
  });

  test('rows: a PR with nothing under src/ gives no row', () => {
    const docsOnly = {
      ...INPUT,
      files: [{ filename: 'docs/x.md', additions: 5, status: 'added' }],
    };
    expect(JSON.parse(viaStdin('rows', { ...docsOnly, plan: '## Size\n', atOpen: [] }))).toEqual(
      [],
    );
  });

  test('misses: the delivered src/ files the plan never named', () => {
    expect(JSON.parse(viaStdin('misses', { plan: PLAN, files: INPUT.files }))).toEqual([
      'src/c.ts',
    ]);
  });

  test('factor: 1.10 until 20 tickets are recorded', () => {
    expect(factorFrom(tickets(19, 2.0, 1))).toBe('1.10');
  });

  test('factor: the median merged over planned once 20 tickets are recorded', () => {
    expect(factorFrom(tickets(20, 1.2, 1))).toBe('1.20');
  });

  test('factor: only the latest 30 tickets by merge date count', () => {
    expect(factorFrom([...tickets(5, 3.0, 1), ...tickets(30, 1.15, 6)])).toBe('1.15');
  });

  test('factor: no ledger file reads 1.10', () => {
    expect(factorFrom(undefined)).toBe('1.10');
  });

  test('factor: a malformed line is skipped', () => {
    expect(factorFrom(['{not json', ...tickets(20, 1.3, 1)])).toBe('1.30');
  });

  test('factor: a null line and a row with no merge date are skipped', () => {
    const unmerged = JSON.stringify({ ticket: 99, merged_at: null, planned: 100, merged: 500 });
    expect(factorFrom(['null', unmerged, ...tickets(20, 1.3, 1)])).toBe('1.30');
  });

  test('plan-lines: the raw sum of the src/ rows under ## Size, 0 with no section', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-'));
    const withSize = path.join(dir, 'plan.md');
    const without = path.join(dir, 'bare.md');
    fs.writeFileSync(withSize, `# Plan\n\n${PLAN}\n\n## Steps\n- \`src/z.ts\` ~900 new\n`);
    fs.writeFileSync(without, '# Plan\n\n## Steps\n- `src/z.ts` ~900 new\n');
    const run = (f: string) =>
      spawnSync(process.execPath, [script, 'plan-lines', f], { encoding: 'utf8' });
    expect(run(withSize).stdout.trim()).toBe('170');
    expect(run(without).stdout.trim()).toBe('0');
  });

  test('record: gh missing prints a skipped line and exits 0', () => {
    const r = spawnSync(process.execPath, [script, 'record', '7'], {
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: fs.mkdtempSync(path.join(os.tmpdir(), 'nogh-')),
        ESTIMATES_LEDGER: path.join(os.tmpdir(), 'none.jsonl'),
      },
    });
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/^skipped: gh failed: \S/);
  });

  test('record: an unmerged PR is skipped and writes nothing', () => {
    const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'fakegh-'));
    fs.writeFileSync(
      path.join(bin, 'gh'),
      `#!/bin/sh\necho '{"merged_at":null,"body":"Closes #5"}'\n`,
      { mode: 0o755 },
    );
    const ledger = path.join(bin, 'estimates.jsonl');
    const r = spawnSync(process.execPath, [script, 'record', '7'], {
      encoding: 'utf8',
      env: { ...process.env, PATH: bin, ESTIMATES_LEDGER: ledger },
    });
    expect(r.stdout.trim()).toBe('skipped: not merged');
    expect(fs.existsSync(ledger)).toBe(false);
  });

  test('anything else is a usage error', () => {
    expect(spawnSync('node', [script, 'nonsense'], { encoding: 'utf8' }).status).toBe(2);
  });
});

describe('planUrlOf', () => {
  const moduleUrl = pathToFileURL(script).href;
  const driver = `
import { planUrlOf } from ${JSON.stringify(moduleUrl)};
process.stdout.write(JSON.stringify([
  planUrlOf(['Delivered: 1 files under src/, 4 lines', 'Plan: https://github.com/MustaMohamed/MoneyApp/blob/26f9b4a2/.work/MA-302/plan.md · 8 steps']),
  planUrlOf(['no plan']) ?? 'none',
  planUrlOf(['Plan: https://github.com/MustaMohamed/MoneyApp/blob/bae8ba79/.work/MA-337/plan.md, rebased onto main']),
]));
`;

  test('the last Plan: comment gives its blob sha and path, a trailing comma dropped; none gives undefined', () => {
    const r = spawnSync('node', ['--input-type=module', '-e', driver], { encoding: 'utf8' });
    expect(r.stderr).toBe('');
    expect(JSON.parse(r.stdout)).toEqual([
      { sha: '26f9b4a2', path: '.work/MA-302/plan.md' },
      'none',
      { sha: 'bae8ba79', path: '.work/MA-337/plan.md' },
    ]);
  });
});
