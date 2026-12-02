#!/usr/bin/env bash
# The one writer to Project #2 "MoneyApp", and the only closer of a parent whose children all closed as completed. Field and option ids live here only.
set -euo pipefail

REPO=MustaMohamed/MoneyApp
PROJECT_ID=PVT_kwHOAPEDM84BiHOr
STATUS_FIELD=PVTSSF_lAHOAPEDM84BiHOrzhhAbFg
US=$'\x1f'

option_id() {
  case "$1" in
    "Todo") echo f75ad846 ;;
    "Defined") echo c5389d5e ;;
    "Ready For Development") echo beea98be ;;
    "Planned") echo 13576c63 ;;
    "In Progress") echo 47fc9ee4 ;;
    "In Review") echo ce80cd5a ;;
    "Awaiting Human") echo fa6bc2d1 ;;
    "Blocked") echo 9bc3e0fb ;;
    "Done") echo 98236657 ;;
    *) echo "board.sh: unknown status '$1'" >&2; exit 2 ;;
  esac
}

# The board's items in position order, shaped like gh project item-list's JSON. gh project resolves --owner through organization(login:), which needs read:org; this needs only project.
items_json() {
  gh api graphql --paginate --slurp -f project="$PROJECT_ID" -f query='
    query($project: ID!, $endCursor: String) {
      node(id: $project) { ... on ProjectV2 { items(first: 100, after: $endCursor) {
        pageInfo { hasNextPage endCursor }
        nodes { id
          content { ... on Issue { number } ... on PullRequest { number } }
          fieldValueByName(name: "Status") { ... on ProjectV2ItemFieldSingleSelectValue { name } } } } } } }' \
    | jq '{items: [.[].data.node.items.nodes[] | {id, status: (.fieldValueByName.name // ""), content: {number: .content.number}}]}'
}

set_status() {
  gh api graphql -f query='
    mutation($project: ID!, $item: ID!, $field: ID!, $option: String!) {
      updateProjectV2ItemFieldValue(input: {projectId: $project, itemId: $item, fieldId: $field,
        value: {singleSelectOptionId: $option}}) { projectV2Item { id } } }' \
    -f project="$PROJECT_ID" -f item="$1" -f field="$STATUS_FIELD" -f option="$2" >/dev/null
}

item_id() {
  items_json | jq -r --argjson n "$1" '.items[] | select(.content.number == $n) | .id'
}

# Prints the issue numbers a ticket header depends on, "NONE" for "nothing", "MISSING" without the field, "UNPARSED" when the field has no (#N).
deps_of() {
  local field
  case "$1" in *"Depends on "*) ;; *) echo MISSING; return ;; esac
  field=$(printf '%s\n' "$1" | sed -n 's/.*Depends on \(.*\)$/\1/p' | sed 's/ · .*//')
  if [ "$field" = "nothing" ]; then echo NONE; return; fi
  field=$(printf '%s\n' "$field" | grep -oE '#[0-9]+' | tr -d '#' | tr '\n' ' ' || true)
  if [ -z "${field// /}" ]; then echo UNPARSED; else echo "$field"; fi
}

# Reads an issue body on stdin; prints "<files> <lines>" from its last Size: line, the upper figure of a range, "MISSING" without one, "UNPARSED" when a figure is absent.
size_of() {
  local line files lines
  line=$(grep -E '^[[:space:]]*-[[:space:]]*Size: ' | tail -1 || true)
  [ -n "$line" ] || { echo MISSING; return; }
  files=$(printf '%s\n' "$line" | sed -nE 's/.*Size: ([0-9]+) files?.*/\1/p')
  lines=$(printf '%s\n' "$line" | sed -nE 's/.*Size: [0-9]+ files?[^,]*, ([^,]*) lines.*/\1/p' | grep -oE '[0-9]+' | sort -n | tail -1 || true)
  if [ -z "$files" ] || [ -z "$lines" ]; then echo UNPARSED; else echo "$files $lines"; fi
}

# Prints "<comment id> <html_url>" per open question record on an issue: a comment whose first line, less a trailing \r, is "Question: open".
questions_of() {
  gh api "repos/$REPO/issues/$1/comments" --paginate \
    --jq '.[] | select((.body // "") | split("\n")[0] | rtrimstr("\r") == "Question: open") | "\(.id) \(.html_url)"'
}

# The epic hold caches what it reads under $HOLD_DIR, one directory per promote pass; <n>.line is "<state>␟<header>".
issue_line() {
  local f="$HOLD_DIR/$1.line"
  [ -s "$f" ] || gh api "repos/$REPO/issues/$1" --jq '[.state, ((.body // "") | split("\n")[0])] | join("\u001f")' >"$f" || return 1
  cat "$f"
}

open_kids() {
  local f="$HOLD_DIR/$1.kids" k s h
  if [ ! -f "$f" ]; then
    gh api "repos/$REPO/issues/$1/sub_issues" --paginate \
      --jq '.[] | select(.state == "open") | [.number, .state, ((.body // "") | split("\n")[0])] | map(tostring) | join("\u001f")' >"$f.raw" || return 1
    while IFS="$US" read -r k s h; do
      printf '%s%s%s\n' "$s" "$US" "$h" >"$HOLD_DIR/$k.line"
      echo "$k"
    done <"$f.raw" >"$f"
  fi
  cat "$f"
}

# Prints the open leaves under an issue, at any depth.
open_leaves() {
  local kids k sub
  kids=$(open_kids "$1") || return 1
  for k in $kids; do
    sub=$(open_kids "$k") || return 1
    if [ -z "$sub" ]; then echo "$k"; else open_leaves "$k" || return 1; fi
  done
}

# Prints the m of each "Blocked on #m" in an issue's last five comments, as board_next reads them.
blocked_on() {
  local f="$HOLD_DIR/$1.blocked"
  if [ ! -f "$f" ]; then
    gh api "repos/$REPO/issues/$1/comments" --paginate --jq '.[] | .body // "" | tojson' >"$f.raw" || return 1
    tail -n 5 "$f.raw" | jq -r 'scan("Blocked on #([0-9]+)")[0]' >"$f"
  fi
  cat "$f"
}

# Prints an open issue and its open descendants, nothing for a closed one.
open_tree() {
  local line kids k
  line=$(issue_line "$1") || return 1
  [ "${line%%"$US"*}" = open ] || return 0
  echo "$1"
  kids=$(open_kids "$1") || return 1
  for k in $kids; do open_tree "$k" || return 1; done
}

# Prints what an issue waits on directly: its Depends on and Blocked on #m, a parent standing for its open descendants.
waits_of() {
  local line notes y
  line=$(issue_line "$1") || return 1
  notes=$(blocked_on "$1") || return 1
  for y in $(deps_of "${line#*"$US"}") $notes; do
    case "$y" in ''|*[!0-9]*) ;; *) open_tree "$y" || return 1 ;; esac
  done
}

# Prints what an issue waits on, transitively.
wait_chain() {
  local frontier=$1 chain=" " next x z waits
  while [ -n "$frontier" ]; do
    next=""
    for x in $frontier; do
      waits=$(waits_of "$x") || return 1
      for z in $waits; do
        case "$chain" in *" $z "*) ;; *) chain="$chain$z "; next="$next $z" ;; esac
      done
    done
    frontier=$next
  done
  for z in $chain; do echo "$z"; done
}

# The top ancestor of an issue, the issue itself when it has no parent.
epic_of() {
  local n=$1 p
  while p=$(gh api "repos/$REPO/issues/$n/parent" --jq .number 2>/dev/null); do
    case "$p" in ''|*[!0-9]*) break ;; esac
    n=$p
  done
  echo "$n"
}

# Prints "<u> reviewed|asked" per open leaf of an epic before Ready For Development with no Reviewed date or an open record, and writes its wait chain to <u>.chain; cached per epic. $2 is the board's items JSON.
epic_holders() {
  local epic=$1 items=$2 f="$HOLD_DIR/epic-$1" leaves u line records
  if [ ! -f "$f" ]; then
    leaves=$(open_leaves "$epic") || return 1
    for u in $leaves; do
      case "$(jq -r --argjson n "$u" '.items[] | select(.content.number == $n) | .status' <<<"$items")" in
        ''|Todo|Defined|Blocked) ;;
        *) continue ;;
      esac
      records=$(questions_of "$u") || return 1
      line=$(issue_line "$u") || return 1
      if [ -n "$records" ]; then
        echo "$u asked"
      else
        case "$line" in *"Reviewed 20"[0-9][0-9]-*) continue ;; *) echo "$u reviewed" ;; esac
      fi
      wait_chain "$u" >"$HOLD_DIR/$u.chain" || return 1
    done >"$f.part"
    mv "$f.part" "$f"
  fi
  cat "$f"
}

# Prints one line per leaf holding <leaf> back in <epic> and fails when one does, or when the epic cannot be read. $3 is the board's items JSON.
report_hold() {
  local leaf=$1 epic=$2 holders u kind held=0
  holders=$(epic_holders "$epic" "$3") || { echo "#$leaf: could not read epic #$epic for the hold, skipped" >&2; return 1; }
  while read -r u kind; do
    [ -n "$u" ] && [ "$u" != "$leaf" ] || continue
    ! grep -qx "$leaf" "$HOLD_DIR/$u.chain" || continue
    held=1
    if [ "$kind" = asked ]; then
      echo "#$leaf: held by the open question on #$u (epic #$epic), skipped; /queue asks" >&2
    else
      echo "#$leaf: held until #$u is reviewed (epic #$epic), skipped; /issue-review $u" >&2
    fi
  done <<<"$holders"
  [ "$held" -eq 0 ]
}

promote() {
  local parent=$1 items milestone children child_re extras candidates kind num state reason line deps dep dstate blocked status id gp size records url parent_records epic parent_epic=""
  local MAX_LINES=400
  local total=0 open=0 completed=0 promoted=0 skipped=0 closed_cache=" " open_cache=" "
  HOLD_DIR=$(mktemp -d "$HOLD_ROOT/pass.XXXXXX")

  children=$(gh api "repos/$REPO/issues/$parent/sub_issues" --paginate \
    --jq '.[] | [.number, .state, (.state_reason // ""), ((.body // "") | split("\n")[0])] | map(tostring) | join("")') \
    || { echo "board.sh: could not list the sub-issues of #$parent" >&2; exit 1; }
  candidates=$(printf '%s\n' "$children" | sed $'/./s/^/child\x1f/')
  if [ -z "$children" ]; then
    candidates=$(gh api "repos/$REPO/issues/$parent" \
      --jq '[.number, .state, (.state_reason // ""), ((.body // "") | split("\n")[0])] | map(tostring) | join("")' | sed $'s/^/self\x1f/')
  fi

  milestone=$(gh api "repos/$REPO/issues/$parent" --jq '.milestone.title // ""')
  parent_line=$(gh api "repos/$REPO/issues/$parent" --jq '((.body // "") | split("\n")[0])')
  parent_marked=0; case "$parent_line" in *"Reviewed 20"[0-9][0-9]-*) parent_marked=1 ;; esac
  [ -z "$(gh api "repos/$REPO/issues/$parent" --jq '.labels[].name' | grep -x epic)" ] || parent_marked=1
  parent_records=""
  if [ -n "$children" ]; then
    parent_records=$(questions_of "$parent") || { echo "board.sh: could not read the comments of #$parent" >&2; exit 1; }
    [ -z "$parent_records" ] || parent_marked=0
  fi
  if [ -n "$milestone" ] && [ -n "$children" ]; then
    child_re=$(printf '%s\n' "$children" | cut -d "$US" -f1 | paste -s -d '|' -)
    extras=$(gh issue list --repo "$REPO" --milestone "$milestone" --state open --limit 1000 --json number,body \
      --jq '.[] | [.number, "open", "", ((.body // "") | split("\n")[0])] | map(tostring) | join("")' \
      | grep -Ev "^($child_re|$parent)$US" | grep -E "Depends on .*#($child_re)([^0-9]|$)" || true)
    [ -z "$extras" ] || candidates=$(printf '%s\n%s\n' "$candidates" "$(printf '%s\n' "$extras" | sed $'s/^/dep\x1f/')")
  fi

  items=$(items_json)

  while IFS="$US" read -r kind num state reason line; do
    case "$num" in ''|*[!0-9]*) continue ;; esac
    if [ "$kind" = "child" ]; then
      total=$((total + 1))
      if [ "$state" != "open" ]; then
        case "$reason" in ''|completed) completed=$((completed + 1)) ;; esac
        continue
      fi
      open=$((open + 1))
    fi
    status=$(jq -r --argjson n "$num" '.items[] | select(.content.number == $n) | .status' <<<"$items")
    if [ -z "$status" ]; then
      echo "#$num: not on the board, skipped" >&2
      skipped=$((skipped + 1))
      continue
    fi
    case "$status" in Defined|Blocked) ;; *) continue ;; esac
    records=$(questions_of "$num") || { echo "#$num: could not read its comments, skipped" >&2; skipped=$((skipped + 1)); continue; }
    if [ -n "$records" ]; then
      while read -r _ url; do echo "#$num: open question $url, skipped; /queue asks answers it" >&2; done <<<"$records"
      skipped=$((skipped + 1)); continue
    fi
    case "$line" in *"Reviewed 20"[0-9][0-9]-*) ;; *) echo "#$num: no Reviewed date on the header, skipped" >&2; skipped=$((skipped + 1)); continue ;; esac
    if [ "$kind" = "child" ] && [ "$parent_marked" -eq 0 ]; then
      if [ -n "$parent_records" ]; then
        while read -r _ url; do echo "#$num: parent #$parent has an open question $url, skipped; /queue asks answers it" >&2; done <<<"$parent_records"
      else
        echo "#$num: parent #$parent has no Reviewed date, skipped" >&2
      fi
      skipped=$((skipped + 1)); continue
    fi
    if [ "$(gh api "repos/$REPO/issues/$num/sub_issues" --jq length 2>/dev/null)" != "0" ]; then
      echo "#$num: a parent, closes through its children, skipped" >&2; skipped=$((skipped + 1)); continue
    fi
    deps=$(deps_of "$line")
    case "$deps" in
      MISSING) echo "#$num: no Depends on field, skipped" >&2; skipped=$((skipped + 1)); continue ;;
      UNPARSED) echo "#$num: Depends on has no (#N), treated as blocked" >&2; skipped=$((skipped + 1)); continue ;;
      NONE) deps="" ;;
    esac
    blocked=0
    for dep in $deps; do
      case "$closed_cache" in *" $dep "*) continue ;; esac
      case "$open_cache" in *" $dep "*) blocked=1; continue ;; esac
      dstate=$(gh api "repos/$REPO/issues/$dep" --jq .state 2>/dev/null) || dstate=unknown
      if [ "$dstate" = "closed" ]; then closed_cache="$closed_cache$dep "; else open_cache="$open_cache$dep "; blocked=1; fi
    done
    [ "$blocked" -eq 0 ] || continue
    size=$(gh api "repos/$REPO/issues/$num" --jq '.body // ""' | size_of)
    case "$size" in
      MISSING) echo "#$num: no Size: line in Context, skipped; /issue-review $num writes it" >&2; skipped=$((skipped + 1)); continue ;;
      UNPARSED) echo "#$num: Size: line has no file or line figure, skipped" >&2; skipped=$((skipped + 1)); continue ;;
    esac
    if [ "${size#* }" -ge "$MAX_LINES" ]; then
      echo "#$num: Size: ${size% *} files, ~${size#* } lines is at or over the gate (~$MAX_LINES lines), skipped; /tickets $num cuts it" >&2
      skipped=$((skipped + 1)); continue
    fi
    if [ "$kind" = dep ]; then epic=$(epic_of "$num"); else epic=${parent_epic:=$(epic_of "$parent")}; fi
    report_hold "$num" "$epic" "$items" || { skipped=$((skipped + 1)); continue; }
    if [ "$status" = "Blocked" ]; then
      echo "#$num: Blocked with every dependency closed; move it by hand" >&2
      continue
    fi
    id=$(jq -r --argjson n "$num" '.items[] | select(.content.number == $n) | .id' <<<"$items")
    set_status "$id" "$(option_id "Ready For Development")"
    echo "#$num -> Ready For Development"
    promoted=$((promoted + 1))
  done <<<"$candidates"

  echo "#$parent: $total children, $open open, promoted $promoted, skipped $skipped"
  if [ -n "$children" ] && [ -z "$parent_records" ] && [ "$(bash "$0" get "$parent")" = "Defined" ]; then
    lift=$promoted
    [ "$lift" -gt 0 ] || for num in $(printf '%s\n' "$children" | cut -d "$US" -f1); do
      case "$(jq -r --argjson n "$num" '.items[] | select(.content.number == $n) | .status' <<<"$items")" in
        "Ready For Development"|Planned|"In Review"|"Awaiting Human") lift=1; break ;;
      esac
    done
    [ "$lift" -eq 0 ] || bash "$0" status "$parent" "Ready For Development"
  fi
  [ "$total" -gt 0 ] && [ "$open" -eq 0 ] || return 0
  if [ "$completed" -lt "$total" ]; then
    echo "#$parent: every child is closed but $((total - completed)) not as completed; left open" >&2
    return 0
  fi
  if [ "$(gh api "repos/$REPO/issues/$parent" --jq .state)" = "open" ]; then
    gh issue close "$parent" --repo "$REPO" --comment "All sub-issues completed." >/dev/null
    echo "#$parent closed"
  fi
  [ "$(bash "$0" get "$parent")" = "Done" ] || bash "$0" status "$parent" Done
  gp=$(gh api "repos/$REPO/issues/$parent/parent" --jq .number 2>/dev/null) || gp=""
  case "$gp" in ''|*[!0-9]*) return 0 ;; esac
  promote "$gp"
}

usage() {
  cat >&2 <<'EOF'
usage: bash scripts/board.sh <command> ...
  add <issue>                  put the issue on the board (idempotent), print the item id
  status <issue> <Status>      set the Status field; Status is the option name, quoted if it has spaces. "In Progress" carries to every parent not already there
  get <issue>                  print the issue's current Status name
  link <parent> <child>        make <child> a sub-issue of <parent>
  promote <issue>              Defined leaves with no open question record, a Reviewed date and a Size: line under the gate (under ~400 lines, any number of files), under a marked parent, every Depends on closed, and not held by their epic (another open leaf of the epic before Ready For Development with no Reviewed date or an open record holds them, unless it waits on them through Depends on or Blocked on #m) -> Ready For Development, and a Defined parent follows its first child there: the children of <issue> and the milestone issues depending on them, or <issue> itself when it has no children, reading only its own records; while a parent <issue> has an open question record, none of its children moves and it does not follow; every child completed -> parent closed, Done, then one level up
  questions <issue>            read-only: one line per open question record on the issue, "<comment id> <url>"
  next-ma                      print the next MA-nnn (highest in any issue title, plus one)
  next [<issue>] [--json]      read-only: every open ticket with the command to run next, ranked, from board_next.mjs; no model, about five seconds
  serve [<port>]               the board page on http://127.0.0.1:<port> (default 4178): the ranked tickets, the dependency views, each ticket's body with its issue and PR links, and Fix buttons that run status, promote and add after you confirm
EOF
  exit 2
}

cmd=${1:-}
[ -n "$cmd" ] || usage
shift

case "$cmd" in
  add)
    [ $# -eq 1 ] || usage
    id=$(item_id "$1")
    if [ -n "$id" ]; then
      echo "$id"
    else
      content=$(gh api "repos/$REPO/issues/$1" --jq .node_id)
      gh api graphql -f query='
        mutation($project: ID!, $content: ID!) {
          addProjectV2ItemById(input: {projectId: $project, contentId: $content}) { item { id } } }' \
        -f project="$PROJECT_ID" -f content="$content" --jq .data.addProjectV2ItemById.item.id
    fi
    ;;
  status)
    [ $# -eq 2 ] || usage
    opt=$(option_id "$2")
    id=$(bash "$0" add "$1")
    set_status "$id" "$opt"
    echo "#$1 -> $2"
    if [ "$2" = "In Progress" ]; then
      parent=$(gh api "repos/$REPO/issues/$1/parent" --jq .number 2>/dev/null) || parent=""
      case "$parent" in ''|*[!0-9]*) ;; *)
        case "$(bash "$0" get "$parent")" in "In Progress"|Done) ;; *) bash "$0" status "$parent" "In Progress" ;; esac ;;
      esac
    fi
    ;;
  get)
    [ $# -eq 1 ] || usage
    items_json | jq -r --argjson n "$1" '.items[] | select(.content.number == $n) | .status'
    ;;
  link)
    [ $# -eq 2 ] || usage
    child_id=$(gh api "repos/$REPO/issues/$2" --jq .id)
    gh api -X POST "repos/$REPO/issues/$1/sub_issues" -F sub_issue_id="$child_id" >/dev/null
    echo "#$2 is a sub-issue of #$1"
    ;;
  promote)
    [ $# -eq 1 ] || usage
    HOLD_ROOT=$(mktemp -d)
    trap 'rm -rf "$HOLD_ROOT"' EXIT
    promote "$1"
    ;;
  questions)
    [ $# -eq 1 ] || usage
    questions_of "$1"
    ;;
  next)
    fmt=text; scope=()
    for a in "$@"; do
      case "$a" in
        --json) fmt=json ;;
        ''|*[!0-9]*) usage ;;
        *) scope=(--scope "$a") ;;
      esac
    done
    node "$(dirname "$0")/board_next.mjs" --format "$fmt" ${scope[@]+"${scope[@]}"} </dev/null
    ;;
  serve)
    port=${1:-4178}
    case "$port" in ''|*[!0-9]*) usage ;; esac
    exec node "$(dirname "$0")/board_server.mjs" --port "$port"
    ;;
  next-ma)
    [ $# -eq 0 ] || usage
    n=$(gh issue list --repo "$REPO" --state all --limit 1000 --search "MA-" --json title \
      --jq '[.[].title | capture("MA-(?<n>[0-9]{3})") | .n | tonumber] | max')
    printf 'MA-%03d\n' "$((n + 1))"
    ;;
  *)
    usage
    ;;
esac
