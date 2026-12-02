import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const repoRoot = path.join(__dirname, '..', '..');
const boardSh = path.join(repoRoot, 'scripts', 'board.sh');
const ghStub = path.join(__dirname, 'fixtures', 'board_sh_gh_stub.sh');

interface Comment {
  id: number;
  html_url: string;
  body: string;
}

const COMMENT_URL = 'https://github.com/MustaMohamed/MoneyApp/issues/146#issuecomment-';

const comment = (id: number, body: string): Comment => ({
  id,
  html_url: `${COMMENT_URL}${id}`,
  body,
});

const OPEN = comment(9001, 'Question: open\nAsks: Which screen owns the tally?\nLeft: Defined');
const OPEN_CRLF = comment(
  9001,
  'Question: open\r\nAsks: Which screen owns the tally?\r\nLeft: Defined',
);
const ANSWERED = comment(
  9002,
  'Question: answered 2026-09-29\nAnswer: A\nAsks: Which column does the tally sit in?',
);
const QUOTED = comment(9003, 'Blocked on #104\nQuestion: open, quoted on a later line');
const SECOND_OPEN = comment(9004, 'Question: open\nAsks: Which rounding does the tally use?');
const EPIC_OPEN: Comment = {
  id: 9005,
  html_url: 'https://github.com/MustaMohamed/MoneyApp/issues/639#issuecomment-9005',
  body: 'Question: open\nAsks: Which cut does the epic follow?\nLeft: Defined',
};

const REVIEWED =
  'Part of #639 · Depends on MA-100 (#600) · Verify none · Flags none · Reviewed 2026-09-29';
const UNREVIEWED =
  'Part of #639 · Depends on MA-100 (#600) · Verify none · Flags none · Reviewed none';
const REVIEWED_NO_DEPS =
  'Part of #639 · Depends on nothing · Verify none · Flags none · Reviewed 2026-09-29';

const refusal = (c: Comment): string =>
  `#146: open question ${c.html_url}, skipped; /queue asks answers it`;

const sibling = (deps: string, reviewed: string): string =>
  `Part of #639 · Depends on ${deps} · Verify none · Flags none · Reviewed ${reviewed}`;

// Another issue on the milestone; `status` absent means it is not on the board.
interface Other {
  number: number;
  status?: string;
  header: string;
  state?: 'open' | 'closed';
  comments?: Comment[];
}

interface Leaf {
  status: string;
  header: string;
  comments: Comment[] | undefined;
  epic?: { status: string; comments: Comment[] | undefined };
  lines?: number;
  siblings?: Other[];
  unparented?: Other[];
  under?: Other;
}

const stubDirs: string[] = [];

function leafBody(header: string, lines = 120): string {
  return [
    header,
    '',
    '## Task Definition',
    'A fixture leaf under an epic.',
    '',
    '## Context',
    `- Size: 2 files outside tests, ~${lines} lines, at \`dc2cb03a\`: \`scripts/board.sh\`, \`docs/workflow.md\``,
    '',
  ].join('\n');
}

const boardItem = (id: string, number: number, status: string) => ({
  id,
  content: { number },
  fieldValueByName: { name: status },
});

const NOT_FOUND = { message: 'Not Found', status: '404' };

const listed = (o: Other) => ({
  number: o.number,
  state: o.state ?? 'open',
  state_reason: o.state === 'closed' ? 'completed' : null,
  body: leafBody(o.header),
});

// The files gh reads for one issue: itself, its sub-issues (none), its parent and its comments.
function issueFiles(o: Other, parent: number | undefined): Record<string, unknown> {
  return {
    [`issues_${o.number}.json`]: { ...listed(o), labels: [] },
    [`issues_${o.number}_sub_issues.json`]: [],
    [`issues_${o.number}_parent.json`]: parent ? { number: parent } : NOT_FOUND,
    [`issues_${o.number}_comments.json`]: o.comments ?? [],
  };
}

// Epic 639 carries the `epic` label, so it is a marked parent; leaf 146 depends on 600, which is closed. With `under`, 146 sits in that split parent of 639.
function stubBoard(leaf: Leaf): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ma146-gh-stub-'));
  stubDirs.push(dir);
  fs.copyFileSync(ghStub, path.join(dir, 'gh'));
  fs.chmodSync(path.join(dir, 'gh'), 0o755);
  const body = leafBody(leaf.header, leaf.lines);
  const milestone = { title: 'Unattended delivery' };
  const epic = leaf.epic ?? { status: 'In Progress', comments: [] };
  const siblings = leaf.siblings ?? [];
  const unparented = leaf.unparented ?? [];
  const split = leaf.under;
  const leafListing = { number: 146, state: 'open', state_reason: null, body };
  const onBoard = [...siblings, ...unparented, ...(split ? [split] : [])].filter(
    (o) => o.status !== undefined,
  );
  const files: Record<string, unknown> = {
    'issues_639.json': {
      number: 639,
      state: 'open',
      state_reason: null,
      body: 'Unattended delivery · Reviewed 2026-09-29\n\n## Goal\nAn epic.',
      milestone,
      labels: [{ name: 'epic' }],
    },
    'issues_639_parent.json': NOT_FOUND,
    'issues_639_sub_issues.json': [split ? listed(split) : leafListing, ...siblings.map(listed)],
    'issues_146.json': {
      number: 146,
      state: 'open',
      state_reason: null,
      body,
      milestone,
      labels: [],
    },
    'issues_146_sub_issues.json': [],
    'issues_146_parent.json': { number: split?.number ?? 639 },
    'issues_600.json': {
      number: 600,
      state: 'closed',
      state_reason: 'completed',
      body: 'Part of #639 · Depends on nothing · Verify none · Flags none · Reviewed 2026-09-20',
    },
    'issue_list.json': unparented.map((o) => ({ number: o.number, body: leafBody(o.header) })),
    'board_items.json': [
      {
        data: {
          node: {
            items: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                boardItem('PVTI_146', 146, leaf.status),
                boardItem('PVTI_639', 639, epic.status),
                boardItem('PVTI_600', 600, 'Done'),
                ...onBoard.map((o) => boardItem(`PVTI_${o.number}`, o.number, String(o.status))),
              ],
            },
          },
        },
      },
    ],
  };
  for (const s of siblings) Object.assign(files, issueFiles(s, 639));
  for (const u of unparented) Object.assign(files, issueFiles(u, undefined));
  if (split)
    Object.assign(files, issueFiles(split, 639), {
      [`issues_${split.number}_sub_issues.json`]: [leafListing],
    });
  if (epic.comments) files['issues_639_comments.json'] = epic.comments;
  if (leaf.comments) files['issues_146_comments.json'] = leaf.comments;
  for (const [name, value] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), JSON.stringify(value));
  }
  return dir;
}

function lines(dir: string, name: string): string[] {
  const file = path.join(dir, name);
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);
}

function run(dir: string, ...args: string[]) {
  const r = spawnSync('bash', [boardSh, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 20_000,
    env: {
      ...process.env,
      PATH: `${dir}${path.delimiter}${String(process.env.PATH)}`,
      GH_STUB_DIR: dir,
      GH_TOKEN: 'board-promote-test-no-network',
      GITHUB_TOKEN: 'board-promote-test-no-network',
    },
  });
  const calls = lines(dir, 'calls.jsonl').map((l) => JSON.parse(l) as string[]);
  return {
    status: r.status,
    stdout: r.stdout,
    stderr: r.stderr,
    unhandled: lines(dir, 'unhandled.log'),
    missing: lines(dir, 'missing.log'),
    statusWrites: calls
      .filter((c) => c.some((a) => a.includes('updateProjectV2ItemFieldValue')))
      .map((c) => c.find((a) => a.startsWith('item='))?.slice('item='.length)),
  };
}

afterAll(() => {
  for (const dir of stubDirs) fs.rmSync(dir, { recursive: true, force: true });
});

describe('board.sh questions', () => {
  it('prints one line per open record: the CRLF record, not the answered one or a later-line quote', () => {
    const dir = stubBoard({
      status: 'Defined',
      header: REVIEWED,
      comments: [OPEN_CRLF, ANSWERED, QUOTED],
    });

    const r = run(dir, 'questions', '146');

    expect(r.unhandled).toEqual([]);
    expect(r.status).toBe(0);
    expect(r.stdout).toBe(`9001 ${OPEN_CRLF.html_url}\n`);
  });
});

describe('board.sh promote', () => {
  it('refuses a Defined leaf with a Reviewed date, closed deps and Size within the gate while a record is open, naming each open record', () => {
    const dir = stubBoard({
      status: 'Defined',
      header: REVIEWED,
      comments: [OPEN, ANSWERED, SECOND_OPEN],
    });

    const r = run(dir, 'promote', '639');

    expect(r.unhandled).toEqual([]);
    expect(r.missing).toEqual([]);
    expect(r.status).toBe(0);
    const stderr = r.stderr.split('\n');
    expect(stderr).toContain(refusal(OPEN));
    expect(stderr).toContain(refusal(SECOND_OPEN));
    expect(r.stderr).not.toContain(ANSWERED.html_url);
    expect(r.stdout).toContain('promoted 0, skipped 1');
    expect(r.statusWrites).toEqual([]);
  });

  it('promotes the same leaf once its record is answered', () => {
    const dir = stubBoard({
      status: 'Defined',
      header: REVIEWED,
      comments: [ANSWERED, QUOTED],
    });

    const r = run(dir, 'promote', '639');

    expect(r.unhandled).toEqual([]);
    expect(r.missing).toEqual([]);
    expect(r.status).toBe(0);
    expect(r.stderr).not.toContain('open question');
    expect(r.stdout).toContain('promoted 1, skipped 0');
    expect(r.statusWrites).toContain('PVTI_146');
  });

  it.each([
    ['parked by /issue-review: Defined, Reviewed none', 'Defined', UNREVIEWED],
    ['parked by /prep: Blocked, with a Reviewed date', 'Blocked', REVIEWED],
  ])('names the open record on a leaf %s', (_label, status, header) => {
    const dir = stubBoard({ status, header, comments: [OPEN] });

    const r = run(dir, 'promote', '639');

    expect(r.unhandled).toEqual([]);
    expect(r.status).toBe(0);
    expect(r.stderr.split('\n')).toContain(refusal(OPEN));
    expect(r.stdout).toContain('promoted 0, skipped 1');
    expect(r.statusWrites).toEqual([]);
  });

  it('skips a leaf whose comments cannot be read, and writes no status', () => {
    const dir = stubBoard({ status: 'Defined', header: REVIEWED, comments: undefined });

    const r = run(dir, 'promote', '639');

    expect(r.unhandled).toEqual([]);
    expect(r.missing).toEqual(['issues_146_comments.json']);
    expect(r.stderr.split('\n')).toContain('#146: could not read its comments, skipped');
    expect(r.stdout).toContain('promoted 0, skipped 1');
    expect(r.statusWrites).toEqual([]);
  });

  it('promotes no child of, and does not lift, a Defined epic with an open record', () => {
    const dir = stubBoard({
      status: 'Defined',
      header: REVIEWED_NO_DEPS,
      comments: [],
      epic: { status: 'Defined', comments: [EPIC_OPEN] },
    });

    const r = run(dir, 'promote', '639');

    expect(r.unhandled).toEqual([]);
    expect(r.missing).toEqual([]);
    expect(r.status).toBe(0);
    expect(r.stderr.split('\n')).toContain(
      `#146: parent #639 has an open question ${EPIC_OPEN.html_url}, skipped; /queue asks answers it`,
    );
    expect(r.stdout).toContain('promoted 0, skipped 1');
    expect(r.statusWrites).toEqual([]);
  });

  it('does not lift a Defined epic with an open record whose child already sits at Ready For Development', () => {
    const dir = stubBoard({
      status: 'Ready For Development',
      header: REVIEWED_NO_DEPS,
      comments: [],
      epic: { status: 'Defined', comments: [EPIC_OPEN] },
    });

    const r = run(dir, 'promote', '639');

    expect(r.unhandled).toEqual([]);
    expect(r.missing).toEqual([]);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('promoted 0, skipped 0');
    expect(r.statusWrites).toEqual([]);
  });

  it('refuses a Size of exactly 400 lines as at or over the gate', () => {
    const dir = stubBoard({ status: 'Defined', header: REVIEWED, comments: [], lines: 400 });

    const r = run(dir, 'promote', '639');

    expect(r.unhandled).toEqual([]);
    expect(r.missing).toEqual([]);
    expect(r.stderr.split('\n')).toContain(
      '#146: Size: 2 files, ~400 lines is at or over the gate (~400 lines), skipped; /tickets 146 cuts it',
    );
    expect(r.stdout).toContain('promoted 0, skipped 1');
    expect(r.statusWrites).toEqual([]);
  });

  it('exits 1 when the parent comments cannot be read, and writes no status', () => {
    const dir = stubBoard({
      status: 'Defined',
      header: REVIEWED,
      comments: [],
      epic: { status: 'In Progress', comments: undefined },
    });

    const r = run(dir, 'promote', '639');

    expect(r.unhandled).toEqual([]);
    expect(r.status).toBe(1);
    expect(r.stderr.split('\n')).toContain('board.sh: could not read the comments of #639');
    expect(r.missing).toEqual(['issues_639_comments.json']);
    expect(r.statusWrites).toEqual([]);
  });
});

describe('board.sh promote: the epic hold', () => {
  it('skips a marked leaf while another open leaf of its epic sits at Defined with Reviewed none, naming that leaf and its review', () => {
    const dir = stubBoard({
      status: 'Defined',
      header: REVIEWED,
      comments: [],
      siblings: [{ number: 147, status: 'Defined', header: sibling('nothing', 'none') }],
    });

    const r = run(dir, 'promote', '639');

    expect(r.unhandled).toEqual([]);
    expect(r.missing).toEqual([]);
    expect(r.status).toBe(0);
    expect(r.stderr.split('\n')).toContain(
      '#146: held until #147 is reviewed (epic #639), skipped; /issue-review 147',
    );
    expect(r.stdout).toContain('promoted 0, skipped 2');
    expect(r.statusWrites).toEqual([]);
  });

  it('names /queue asks when the holding leaf has a Reviewed date and an open record', () => {
    const asked = comment(9101, 'Question: open\nAsks: Which rounding does the tally use?');
    const dir = stubBoard({
      status: 'Defined',
      header: REVIEWED,
      comments: [],
      siblings: [
        {
          number: 147,
          status: 'Defined',
          header: sibling('nothing', '2026-09-29'),
          comments: [asked],
        },
      ],
    });

    const r = run(dir, 'promote', '639');

    expect(r.unhandled).toEqual([]);
    expect(r.missing).toEqual([]);
    expect(r.stderr.split('\n')).toContain(
      '#146: held by the open question on #147 (epic #639), skipped; /queue asks',
    );
    expect(r.stdout).toContain('promoted 0, skipped 2');
    expect(r.statusWrites).toEqual([]);
  });

  it.each<[string, Other[]]>([
    [
      'depends on it',
      [{ number: 147, status: 'Defined', header: sibling('MA-146 (#146)', 'none') }],
    ],
    [
      'depends on it through another unreviewed leaf',
      [
        { number: 147, status: 'Defined', header: sibling('MA-148 (#148)', 'none') },
        { number: 148, status: 'Defined', header: sibling('MA-146 (#146)', 'none') },
      ],
    ],
    [
      'is Blocked on it by comment',
      [
        {
          number: 147,
          status: 'Blocked',
          header: sibling('nothing', 'none'),
          comments: [comment(9102, 'Blocked on #146')],
        },
      ],
    ],
  ])('promotes the leaf when the unreviewed leaf of its epic %s', (_label, siblings) => {
    const dir = stubBoard({ status: 'Defined', header: REVIEWED, comments: [], siblings });

    const r = run(dir, 'promote', '639');

    expect(r.unhandled).toEqual([]);
    expect(r.missing).toEqual([]);
    expect(r.stderr).not.toContain('#146: held');
    expect(r.statusWrites).toEqual(['PVTI_146']);
  });

  it.each(['Ready For Development', 'Planned'])(
    'promotes the leaf when the leaf of its epic with Reviewed none sits at %s',
    (status) => {
      const dir = stubBoard({
        status: 'Defined',
        header: REVIEWED,
        comments: [],
        siblings: [{ number: 147, status, header: sibling('nothing', 'none') }],
      });

      const r = run(dir, 'promote', '639');

      expect(r.unhandled).toEqual([]);
      expect(r.missing).toEqual([]);
      expect(r.stderr).not.toContain('#146: held');
      expect(r.statusWrites).toEqual(['PVTI_146']);
    },
  );

  it('promotes a milestone issue with no parent that depends on a closed child, though the epic has an unreviewed leaf', () => {
    const dir = stubBoard({
      status: 'In Progress',
      header: REVIEWED,
      comments: [],
      siblings: [
        { number: 147, status: 'Defined', header: sibling('nothing', 'none') },
        { number: 148, status: 'Done', state: 'closed', header: sibling('nothing', '2026-09-20') },
      ],
      unparented: [
        { number: 700, status: 'Defined', header: sibling('MA-148 (#148)', '2026-09-29') },
      ],
    });

    const r = run(dir, 'promote', '639');

    expect(r.unhandled).toEqual([]);
    expect(r.missing).toEqual([]);
    expect(r.stderr).not.toContain('#700: held');
    expect(r.statusWrites).toEqual(['PVTI_700']);
  });

  it('promotes the leaf when the unreviewed leaf of its epic depends on the split parent that contains it', () => {
    const dir = stubBoard({
      status: 'Defined',
      header:
        'Part of #650 · Depends on MA-100 (#600) · Verify none · Flags none · Reviewed 2026-09-29',
      comments: [],
      under: { number: 650, status: 'Defined', header: sibling('nothing', '2026-09-29') },
      siblings: [{ number: 147, status: 'Defined', header: sibling('MA-650 (#650)', 'none') }],
    });

    const r = run(dir, 'promote', '650');

    expect(r.unhandled).toEqual([]);
    expect(r.missing).toEqual([]);
    expect(r.stderr).not.toContain('#146: held');
    expect(r.statusWrites).toEqual(['PVTI_146', 'PVTI_650']);
  });
});
