import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const script = path.join(
  __dirname,
  '..',
  '..',
  '.claude',
  'skills',
  'land',
  'scripts',
  'blind_ledger.mjs',
);

const FULL = 'abc1234def5678abc1234def5678abc1234def56';
const OTHER = '9999999aaaaaaa9999999aaaaaaa9999999aaaaa';

type Row = {
  pr: number;
  ticket: number;
  kind: 'screen' | 'test';
  verdict: 'pass' | 'fail' | 'unwalked';
  head: string;
  merged_head: string | null;
  merged_at: string | null;
  agree: boolean | null;
};

function tmpDir(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

// Runs the script with the ledger redirected and PATH holding only `bin`, so gh is absent unless faked.
function run(args: string[], ledger: string, bin = tmpDir('nogh-')) {
  return spawnSync(process.execPath, [script, ...args], {
    encoding: 'utf8',
    env: { ...process.env, PATH: bin, BLIND_LEDGER: ledger },
  });
}

// A gh on PATH that logs its arguments and answers every call with `answer`.
function fakeGh(answer: unknown): string {
  const bin = tmpDir('fakegh-');
  fs.writeFileSync(
    path.join(bin, 'gh'),
    `#!/bin/sh\necho "$@" >> "${bin}/calls"\necho '${JSON.stringify(answer)}'\n`,
    { mode: 0o755 },
  );
  return bin;
}

function ledgerWith(lines: string[]): string {
  const file = path.join(tmpDir('blind-'), 'blind.jsonl');
  if (lines.length) fs.writeFileSync(file, `${lines.join('\n')}\n`);
  return file;
}

function rowsOf(file: string): unknown[] {
  return fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((l): unknown => JSON.parse(l));
}

const row = (over: Partial<Row>): Row => ({
  pr: 1061,
  ticket: 302,
  kind: 'screen',
  verdict: 'pass',
  head: 'abc1234',
  merged_head: null,
  merged_at: null,
  agree: null,
  ...over,
});

const merged = (pr: number, kind: Row['kind'], day: number, agree: boolean): string =>
  JSON.stringify(
    row({
      pr,
      kind,
      merged_head: FULL,
      merged_at: new Date(Date.UTC(2026, 11, day)).toISOString(),
      agree,
    }),
  );

describe('record', () => {
  test('appends one row with the merge fields empty', () => {
    const ledger = ledgerWith([]);
    const r = run(['record', '1061', '302', 'screen', 'pass', 'abc1234'], ledger);
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
    expect(r.stdout.trim()).toBe('recorded #1061');
    expect(rowsOf(ledger)).toEqual([row({})]);
  });

  test('the same PR again writes nothing and keeps the first verdict', () => {
    const ledger = ledgerWith([
      JSON.stringify(row({ pr: 1050, ticket: 290 })),
      JSON.stringify(row({})),
      '{not json',
    ]);
    const before = fs.readFileSync(ledger, 'utf8');
    const r = run(['record', '1061', '302', 'test', 'fail', 'def5678'], ledger);
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
    expect(r.stdout.trim()).toBe('kept #1061');
    expect(fs.readFileSync(ledger, 'utf8')).toBe(before);
  });

  // The re-record at H2 repeats the verdict so that replacing the row would flip the expected answer.
  test.each([
    ['pass', 'disagree'],
    ['fail', 'agree'],
  ] as const)(
    '%s at H1, recorded again at H2 after a change, merged at H2: %s',
    (verdict, answer) => {
      const ledger = ledgerWith([]);
      run(['record', '1061', '302', 'screen', verdict, 'abc1234'], ledger);
      run(['record', '1061', '302', 'screen', verdict, OTHER.slice(0, 7)], ledger);
      const bin = fakeGh({ merged_at: '2026-12-02T10:00:00Z', head: { sha: OTHER } });
      expect(run(['merged', '1061'], ledger, bin).stdout.trim()).toBe(`merged #1061: ${answer}`);
    },
  );

  test.each([
    ['a missing head', ['record', '1061', '302', 'screen', 'pass']],
    ['a kind other than screen or test', ['record', '1061', '302', 'visual', 'pass', 'abc1234']],
    [
      'a verdict outside pass, fail, unwalked',
      ['record', '1061', '302', 'screen', 'ok', 'abc1234'],
    ],
    ['a head that is not a sha', ['record', '1061', '302', 'screen', 'pass', 'HEAD']],
    ['a ticket given as an MA id', ['record', '1061', 'MA-042', 'screen', 'pass', 'abc1234']],
  ])('%s is a usage error that writes nothing', (_why, args) => {
    const ledger = ledgerWith([]);
    const r = run(args, ledger);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/^usage: blind_ledger\.mjs /);
    expect(fs.existsSync(ledger)).toBe(false);
  });
});

describe('merged', () => {
  test.each([
    ['pass', FULL, true],
    ['pass', OTHER, false],
    ['fail', OTHER, true],
    ['fail', FULL, false],
    ['unwalked', FULL, false],
    ['unwalked', OTHER, false],
  ] as const)('%s with final head %s agrees: %s', (verdict, finalHead, agree) => {
    const ledger = ledgerWith([JSON.stringify(row({ verdict }))]);
    const bin = fakeGh({ merged_at: '2026-12-02T10:00:00Z', head: { sha: finalHead } });
    const r = run(['merged', '1061'], ledger, bin);
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
    expect(r.stdout.trim()).toBe(`merged #1061: ${agree ? 'agree' : 'disagree'}`);
    expect(rowsOf(ledger)).toEqual([
      row({ verdict, merged_head: finalHead, merged_at: '2026-12-02T10:00:00Z', agree }),
    ]);
    expect(fs.readFileSync(path.join(bin, 'calls'), 'utf8').trim()).toBe(
      'api repos/{owner}/{repo}/pulls/1061',
    );
  });

  test('a PR with no row is skipped before gh is asked', () => {
    const ledger = ledgerWith([JSON.stringify(row({ pr: 1050 }))]);
    const r = run(['merged', '7'], ledger);
    expect(r.status).toBe(0);
    expect(r.stdout.trim()).toBe('skipped: no row for #7');
  });

  test('an unmerged PR is skipped and leaves its row as it was', () => {
    const line = JSON.stringify(row({}));
    const ledger = ledgerWith([line]);
    const bin = fakeGh({ merged_at: null, head: { sha: FULL } });
    const r = run(['merged', '1061'], ledger, bin);
    expect(r.status).toBe(0);
    expect(r.stdout.trim()).toBe('skipped: not merged');
    expect(fs.readFileSync(ledger, 'utf8')).toBe(`${line}\n`);
  });

  test('gh missing prints a skipped line, exits 0 and leaves the row as it was', () => {
    const line = JSON.stringify(row({}));
    const ledger = ledgerWith([line]);
    const r = run(['merged', '1061'], ledger);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/^skipped: gh failed: \S/);
    expect(fs.readFileSync(ledger, 'utf8')).toBe(`${line}\n`);
  });
});

describe('streak', () => {
  test('no ledger file reads 0 for both kinds', () => {
    const r = run(['streak'], path.join(tmpDir('blind-'), 'blind.jsonl'));
    expect(r.stderr).toBe('');
    expect(r.stdout.trim()).toBe('screen 0/5 · test 0/5');
  });

  test('counts agreeing merged rows per kind back from the newest merge, stopping at a disagreement', () => {
    const ledger = ledgerWith([
      merged(1, 'screen', 1, true),
      merged(2, 'screen', 2, false),
      merged(3, 'screen', 3, true),
      merged(4, 'test', 4, true),
      merged(5, 'screen', 5, true),
      merged(6, 'test', 6, true),
      JSON.stringify(row({ pr: 7, kind: 'screen', verdict: 'fail' })),
    ]);
    expect(run(['streak'], ledger).stdout.trim()).toBe('screen 2/5 · test 2/5');
  });

  test('orders by merge time, not by line order', () => {
    const ledger = ledgerWith([
      merged(1, 'test', 9, false),
      merged(2, 'test', 5, true),
      merged(3, 'test', 6, true),
    ]);
    expect(run(['streak'], ledger).stdout.trim()).toBe('screen 0/5 · test 0/5');
  });

  test('a run past five prints its full count and a malformed line is skipped', () => {
    const rows = Array.from({ length: 7 }, (_, i) => merged(i + 1, 'screen', i + 1, true));
    const ledger = ledgerWith(['{not json', 'null', ...rows]);
    expect(run(['streak'], ledger).stdout.trim()).toBe('screen 7/5 · test 0/5');
  });
});

test('anything else is a usage error', () => {
  const ledger = path.join(tmpDir('blind-'), 'blind.jsonl');
  expect(run(['nonsense'], ledger).status).toBe(2);
  expect(run(['merged', 'abc'], ledger).status).toBe(2);
  expect(run([], ledger).status).toBe(2);
});
