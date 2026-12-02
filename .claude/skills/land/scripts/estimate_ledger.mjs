#!/usr/bin/env node
// Records each merge's per-file estimate against what it delivered, and prints the size gate's factor: splitting.md § Size gate.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const TESTS = /^(?:__tests__\/|__mocks__\/|src\/test_helpers\/|jest\.setup\.js$)/;
const ITEM = /`([^`]+)` ~(\d+) (new|changed)/g;
const START_FACTOR = 1.1;
const MIN_TICKETS = 20;
const WINDOW = 30;
const LEDGER =
  process.env.ESTIMATES_LEDGER ?? path.join(os.homedir(), '.ship/MoneyApp/queue/estimates.jsonl');

/** @param {string} p */
const counted = (p) => p.startsWith('src/') && !TESTS.test(p);

/** @typedef {{ path: string, lines: number, kind: 'new' | 'changed' }} Est */
/** @typedef {{ filename: string, additions: number, status?: string }} PrFile */

/** @param {string} text @returns {Est[]} */
export function parseEstimates(text) {
  /** @type {Map<string, Est>} */
  const byPath = new Map();
  for (const [, p, n, kind] of (text ?? '').matchAll(ITEM)) {
    if (!counted(p)) continue;
    const seen = byPath.get(p);
    if (seen) seen.lines += Number(n);
    else byPath.set(p, { path: p, lines: Number(n), kind: /** @type {'new' | 'changed'} */ (kind) });
  }
  return [...byPath.values()];
}

/** @param {string} plan @returns {string} */
function sizeSection(plan) {
  const at = plan.search(/^## Size\s*$/m);
  if (at < 0) return '';
  const rest = plan.slice(at + 1);
  const end = rest.search(/^## /m);
  return end < 0 ? rest : rest.slice(0, end);
}

/** @param {string} body @returns {string} */
function sizeLine(body) {
  return (
    (body ?? '')
      .split('\n')
      .filter((l) => /^\s*-\s*Size: /.test(l))
      .pop() ?? ''
  );
}

/** @param {string[]} comments @returns {{ sha: string, path: string } | undefined} */
export function planUrlOf(comments) {
  const plan = comments.filter((c) => c.startsWith('Plan: ')).pop();
  const m = plan && /blob\/([0-9a-f]+)\/([^\s,]+)/.exec(plan);
  return m ? { sha: m[1], path: m[2] } : undefined;
}

/**
 * @param {{ ticket: number, pr: number, mergedAt: string, planned: Est[], sized: Est[], files: PrFile[], atOpen: PrFile[] }} input
 */
export function ledgerRows({ ticket, pr, mergedAt, planned, sized, files, atOpen }) {
  const plan = new Map(planned.map((e) => [e.path, e]));
  const size = new Map(sized.map((e) => [e.path, e.lines]));
  const merged = new Map(files.filter((f) => counted(f.filename)).map((f) => [f.filename, f]));
  const open = new Map(atOpen.map((f) => [f.filename, f.additions]));
  const paths = [...new Set([...plan.keys(), ...merged.keys()])];
  return paths.map((p) => {
    const est = plan.get(p);
    const file = merged.get(p);
    return {
      ticket,
      pr,
      merged_at: mergedAt,
      path: p,
      kind: est?.kind ?? (file?.status === 'added' ? 'new' : 'changed'),
      sized: size.get(p) ?? null,
      planned: est?.lines ?? null,
      at_open: open.get(p) ?? 0,
      merged: file?.additions ?? 0,
      miss: !est && (file?.additions ?? 0) > 0,
    };
  });
}

/** @param {Est[]} planned @param {PrFile[]} files @returns {string[]} */
export function missesOf(planned, files) {
  const named = new Set(planned.map((e) => e.path));
  return files.filter((f) => counted(f.filename) && !named.has(f.filename)).map((f) => f.filename);
}

/** @param {ReturnType<typeof ledgerRows>} rows @returns {number} */
export function factorOf(rows) {
  /** @type {Map<number, { planned: number, merged: number, at: string }>} */
  const byTicket = new Map();
  for (const r of rows) {
    const t = byTicket.get(r.ticket) ?? { planned: 0, merged: 0, at: r.merged_at };
    t.planned += r.planned ?? 0;
    t.merged += r.merged;
    if (r.merged_at > t.at) t.at = r.merged_at;
    byTicket.set(r.ticket, t);
  }
  const ratios = [...byTicket.values()]
    .filter((t) => t.planned > 0)
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(-WINDOW)
    .map((t) => t.merged / t.planned)
    .sort((a, b) => a - b);
  if (byTicket.size < MIN_TICKETS || ratios.length < MIN_TICKETS) return START_FACTOR;
  const mid = ratios.length / 2;
  const median = Number.isInteger(mid) ? (ratios[mid - 1] + ratios[mid]) / 2 : ratios[Math.floor(mid)];
  return Math.round(median * 100) / 100;
}

function readLedger() {
  if (!fs.existsSync(LEDGER)) return [];
  return fs
    .readFileSync(LEDGER, 'utf8')
    .split('\n')
    .filter(Boolean)
    .flatMap((l) => {
      try {
        const row = JSON.parse(l);
        return typeof row?.ticket === 'number' && typeof row.merged_at === 'string' ? [row] : [];
      } catch {
        return [];
      }
    });
}

/** @param {string[]} args */
function gh(...args) {
  return execFileSync('gh', ['api', ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

/** @param {string} route @returns {any[]} */
const pages = (route) => JSON.parse(gh('--paginate', '--slurp', route)).flat();

/** @param {string} pr @param {boolean} [mustBeMerged] */
function fetchPr(pr, mustBeMerged = false) {
  const info = JSON.parse(gh(`repos/{owner}/{repo}/pulls/${pr}`));
  if (mustBeMerged && !info.merged_at) return { skip: 'skipped: not merged' };
  const closes = /\b(?:closes|fixes|resolves) #(\d+)/i.exec(info.body ?? '');
  if (!closes) return { skip: 'skipped: no plan' };
  const ticket = Number(closes[1]);
  const issue = JSON.parse(gh(`repos/{owner}/{repo}/issues/${ticket}`));
  const comments = pages(`repos/{owner}/{repo}/issues/${ticket}/comments`).map((c) => c.body ?? '');
  const url = planUrlOf(comments);
  if (!url) return { skip: 'skipped: no plan' };
  const plan = Buffer.from(
    gh(`repos/{owner}/{repo}/contents/${url.path}?ref=${url.sha}`, '--jq', '.content'),
    'base64',
  ).toString('utf8');
  const planned = parseEstimates(sizeSection(plan));
  if (planned.length === 0) return { skip: 'skipped: no per-file plan' };
  return { info, ticket, issue, planned, files: pages(`repos/{owner}/{repo}/pulls/${pr}/files`) };
}

/** @param {string} pr @param {any} info */
function filesAtOpen(pr, info) {
  const before = pages(`repos/{owner}/{repo}/pulls/${pr}/commits`).filter(
    (c) => c.commit.committer.date <= info.created_at,
  );
  const head = before.pop();
  if (!head) return [];
  return JSON.parse(gh(`repos/{owner}/{repo}/compare/${info.base.sha}...${head.sha}`)).files ?? [];
}

/** @param {string} pr */
function record(pr) {
  if (readLedger().some((r) => r.pr === Number(pr))) return 'already recorded';
  const got = fetchPr(pr, true);
  if (got.skip) return got.skip;
  const rows = ledgerRows({
    ticket: got.ticket,
    pr: Number(pr),
    mergedAt: got.info.merged_at,
    planned: got.planned,
    sized: parseEstimates(sizeLine(got.issue.body)),
    files: got.files,
    atOpen: filesAtOpen(pr, got.info),
  });
  if (rows.length === 0) return 'skipped: no src/ files';
  fs.mkdirSync(path.dirname(LEDGER), { recursive: true });
  fs.appendFileSync(LEDGER, `${rows.map((r) => JSON.stringify(r)).join('\n')}\n`);
  return `recorded ${rows.length} rows for #${got.ticket}`;
}

/** @param {string} pr */
function misses(pr) {
  const got = fetchPr(pr);
  if (got.skip) return got.skip;
  const paths = missesOf(got.planned, got.files);
  return paths.length ? paths.join('\n') : 'none';
}

/** @param {string} file */
function planLines(file) {
  return parseEstimates(sizeSection(fs.readFileSync(file, 'utf8'))).reduce((n, e) => n + e.lines, 0);
}

/** @param {() => string} run */
function viaGh(run) {
  try {
    return run();
  } catch (e) {
    const why = String(e?.stderr ?? '').trim() || String(e?.message ?? e);
    return `skipped: gh failed: ${why.split('\n')[0]}`;
  }
}

/** @param {string} cmd @param {any} input */
function fromStdin(cmd, input) {
  if (cmd === 'rows') {
    const rows = ledgerRows({
      ...input,
      planned: parseEstimates(sizeSection(input.plan)),
      sized: parseEstimates(sizeLine(input.size)),
    });
    return JSON.stringify(rows);
  }
  if (cmd === 'misses')
    return JSON.stringify(missesOf(parseEstimates(sizeSection(input.plan)), input.files));
  if (cmd === 'factor') return factorOf(input).toFixed(2);
  return undefined;
}

function main() {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'factor') return console.log(factorOf(readLedger()).toFixed(2));
  if (cmd === '--stdin') {
    const out = fromStdin(arg, JSON.parse(fs.readFileSync(0, 'utf8')));
    if (out !== undefined) return console.log(out);
  }
  if (cmd === 'plan-lines' && arg) return console.log(planLines(arg));
  if ((cmd === 'record' || cmd === 'misses') && /^\d+$/.test(arg ?? ''))
    return console.log(viaGh(() => (cmd === 'record' ? record(arg) : misses(arg))));
  console.error(
    'usage: estimate_ledger.mjs factor | plan-lines <plan file> | record <pr> | misses <pr> | --stdin rows|misses|factor',
  );
  process.exit(2);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
