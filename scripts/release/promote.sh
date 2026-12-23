#!/usr/bin/env bash
# The production database's migrations, in two separate runs (.github/workflows/promote.yml):
#   promote.sh plan <file> [--include-all]   a dry run: lists what would be applied, applies nothing, and writes that list
#                                            (each file's name and a fingerprint of its contents, and the commit) to <file>
#   promote.sh apply <file>                  applies that list, and only it: if the commit, a file or what's pending has
#                                            changed since, it stops before touching anything. Then it checks that nothing
#                                            is left to apply, and that every public table has row-level security.
# DB_URL: the database's connection string. promote_test.sh runs all of this on a scratch database.
set -euo pipefail
: "${DB_URL:?set DB_URL}"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
mode="${1:?plan or apply}" plan="${2:?the plan file}"
commit="${GITHUB_SHA:-$(git rev-parse HEAD)}"
push() { npx -y supabase@2.122.1 db push --db-url "$DB_URL" "$@" 2>&1; }
stop() { echo "::error::$1"; exit 1; }

# the pending files, in order, as "<sha256>  <name>" lines. The CLI prints plain text or JSON depending on where it runs;
# the names are in both.
pending() {
  local out names n odd
  odd="$(ls supabase/migrations | grep -vE '^[0-9]{14}_[A-Za-z0-9_]+\.sql$' || true)"   # one this can't list, the CLI might still apply
  if [ -n "$odd" ]; then echo "a file in supabase/migrations has a name this script can't check: $odd" >&2; return 1; fi
  if ! out="$(push --dry-run "$@")"; then echo "$out" >&2; return 1; fi
  names="$(grep -oE '[0-9]{14}_[A-Za-z0-9_]+\.sql' <<<"$out" | sort -u || true)"
  if [ -z "$names" ]; then
    grep -qE '"upToDate":true|Remote database is up to date' <<<"$out" || { echo "$out" >&2; echo "couldn't read what the CLI answered" >&2; return 1; }
    return 0
  fi
  while read -r n; do echo "$(sha256sum < "supabase/migrations/$n" | cut -d' ' -f1)  $n"; done <<<"$names"
}

case "$mode" in
plan)
  all=(); [ "${3:-}" = "--include-all" ] && all=(--include-all)
  list="$(pending ${all[@]+"${all[@]}"})" || stop "The dry run failed. If it says a file comes before the last one applied, start it again with include_all ticked, after reading which file that is."
  { echo "commit $commit"; echo "include_all ${all[0]:-no}"; [ -z "$list" ] || echo "$list"; } > "$plan"
  if [ -z "$list" ]; then echo "Nothing to apply: the database is up to date."; else echo "Would apply, in this order:"; awk '{print "  " $2}' <<<"$list"; fi
  ;;
apply)
  [ -f "$plan" ] || stop "There is no list from a dry run."
  was_commit="$(sed -n 's/^commit //p' "$plan")" was_all="$(sed -n 's/^include_all //p' "$plan")" was="$(sed -n '3,$p' "$plan")"
  [ -n "$was" ] || stop "That dry run had nothing to apply."
  [ "$was_commit" = "$commit" ] || stop "main has changed since that dry run ($was_commit then, $commit now). Start a new dry run and read it."
  all=(); [ "$was_all" = "--include-all" ] && all=(--include-all)
  now="$(pending ${all[@]+"${all[@]}"})" || stop "The check before applying failed. Nothing was applied."
  if [ "$now" != "$was" ]; then
    echo "The dry run showed:"; awk '{print "  " $2}' <<<"$was"; echo "Pending now:"; awk '{print "  " $2}' <<<"$now"
    stop "What's pending isn't what that dry run showed. Nothing was applied. Start a new dry run and read it."
  fi
  echo "Applying exactly what the dry run showed:"; awk '{print "  " $2}' <<<"$was"
  push ${all[@]+"${all[@]}"} --yes || stop "Applying failed. Files before the failing one are applied, that one and the rest are not. Start a new dry run to see where it stands."
  left="$(pending)" || stop "Applied, but the check afterwards failed."
  [ -z "$left" ] || stop "Applied, but these are still pending: $left"
  echo "Nothing left to apply."
  psql "$DB_URL" < "$here/scripts/check-rls.sql" 2>&1 || stop "Applied, but a public table has no row-level security. Fix it before the site goes up."
  ;;
*) stop "plan or apply" ;;
esac
