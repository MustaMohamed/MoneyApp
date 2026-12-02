#!/usr/bin/env node
// Records each blind check's verdict against how the PR merged, and prints the agreement streak per kind.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const GATE = 5;
const KINDS = ['screen', 'test'];
const VERDICTS = ['pass', 'fail', 'unwalked'];
const LEDGER =
  process.env.BLIND_LEDGER ?? path.join(os.homedir(), '.ship/MoneyApp/queue/blind.jsonl');

/** @typedef {{ pr: number, ticket: number, kind: string, verdict: string, head: string, merged_head: string | null, merged_at: string | null, agree: boolean | null }} Row */

/** @param {string} line @returns {Row | undefined} */
function parse(line) {
  try {
    const row = JSON.parse(line);
    return typeof row?.pr === 'number' ? row : undefined;
  } catch {
    return undefined;
  }
}

/** @returns {string[]} */
function readLines() {
  if (!fs.existsSync(LEDGER)) return [];
  return fs.readFileSync(LEDGER, 'utf8').split('\n').filter(Boolean);
}

/** @param {string[]} lines */
function writeLines(lines) {
  fs.mkdirSync(path.dirname(LEDGER), { recursive: true });
  fs.writeFileSync(LEDGER, `${lines.join('\n')}\n`);
}

/** @param {string[]} lines @param {number} pr */
const indexOf = (lines, pr) => lines.findIndex((l) => parse(l)?.pr === pr);

// The recorded head may be short, so one sha prefixing the other is the same commit.
/** @param {string} a @param {string} b */
const sameHead = (a, b) => a.startsWith(b) || b.startsWith(a);

/** @param {Row} row @param {string} finalHead */
function agrees(row, finalHead) {
  const unchanged = sameHead(row.head, finalHead);
  if (row.verdict === 'pass') return unchanged;
  if (row.verdict === 'fail') return !unchanged;
  return false;
}

/** @param {string} pr @param {string} ticket @param {string} kind @param {string} verdict @param {string} head */
function record(pr, ticket, kind, verdict, head) {
  const lines = readLines();
  // The first verdict is the one judged against the merge; a later check never overwrites it.
  if (indexOf(lines, Number(pr)) >= 0) return `kept #${pr}`;
  /** @type {Row} */
  const row = {
    pr: Number(pr),
    ticket: Number(ticket),
    kind,
    verdict,
    head,
    merged_head: null,
    merged_at: null,
    agree: null,
  };
  writeLines([...lines, JSON.stringify(row)]);
  return `recorded #${pr}`;
}

/** @param {string[]} args */
function gh(...args) {
  return execFileSync('gh', ['api', ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

/** @param {string} pr */
function merged(pr) {
  const lines = readLines();
  const at = indexOf(lines, Number(pr));
  if (at < 0) return `skipped: no row for #${pr}`;
  const info = JSON.parse(gh(`repos/{owner}/{repo}/pulls/${pr}`));
  if (!info.merged_at) return 'skipped: not merged';
  const row = /** @type {Row} */ (parse(lines[at]));
  const agree = agrees(row, info.head.sha);
  lines[at] = JSON.stringify({
    ...row,
    merged_head: info.head.sha,
    merged_at: info.merged_at,
    agree,
  });
  writeLines(lines);
  return `merged #${pr}: ${agree ? 'agree' : 'disagree'}`;
}

function streak() {
  const done = readLines().flatMap((l) => {
    const r = parse(l);
    return r && typeof r.merged_at === 'string' ? [r] : [];
  });
  const counts = KINDS.map((kind) => {
    const newestFirst = done
      .filter((r) => r.kind === kind)
      .sort((a, b) => String(b.merged_at).localeCompare(String(a.merged_at)));
    const stop = newestFirst.findIndex((r) => r.agree !== true);
    return `${kind} ${stop < 0 ? newestFirst.length : stop}/${GATE}`;
  });
  return counts.join(' · ');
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

/** @param {string[]} argv */
function valid(argv) {
  const [cmd, pr, ticket, kind, verdict, head, extra] = argv;
  if (cmd === 'streak') return pr === undefined;
  if (!/^\d+$/.test(pr ?? '')) return false;
  if (cmd === 'merged') return ticket === undefined;
  return (
    cmd === 'record' &&
    /^\d+$/.test(ticket ?? '') &&
    KINDS.includes(kind) &&
    VERDICTS.includes(verdict) &&
    /^[0-9a-f]{7,40}$/.test(head ?? '') &&
    extra === undefined
  );
}

function main() {
  const argv = process.argv.slice(2);
  if (!valid(argv)) {
    console.error(
      'usage: blind_ledger.mjs record <pr> <ticket number> <screen|test> <pass|fail|unwalked> <head sha> | merged <pr> | streak',
    );
    process.exit(2);
  }
  const [cmd, pr, ...rest] = argv;
  if (cmd === 'streak') return console.log(streak());
  if (cmd === 'merged') return console.log(viaGh(() => merged(pr)));
  const [ticket, kind, verdict, head] = rest;
  console.log(record(pr, ticket, kind, verdict, head));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
