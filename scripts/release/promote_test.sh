#!/usr/bin/env bash
# promote.sh on a scratch database with a few small migrations: the dry run applies nothing; the apply takes exactly that
# dry run's list and refuses when anything differs; row-level security is checked after it.
# Usage: PGURL=postgresql://postgres@localhost:5432/postgres scripts/release/promote_test.sh
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; : "${PGURL:?set PGURL to a Postgres superuser connection string}"
base="${PGURL%\?*}" db="promote_test_$$" bad=0
tmp="$(mktemp -d)" || exit 1
ok() { if [ "$1" = 0 ]; then echo "  ok   $2"; else echo "  FAIL $2"; bad=1; cat "$tmp/out"; fi; }
psql "$PGURL" -qc "create database $db" || exit 1
trap 'psql "$PGURL" -qc "drop database if exists $db with (force)"' EXIT   # the few small files stay in the temp folder
export DB_URL="${base%/*}/$db?sslmode=disable" GITHUB_SHA=aaaa
cd "$tmp" || exit 1; mkdir -p supabase/migrations aside
table() { echo "create table public.$2 (id int); ${3-alter table public.$2 enable row level security;}" > "supabase/migrations/$1_$2.sql"; }
run() { "$here/promote.sh" "$@" > out 2>&1; }
n() { psql "$DB_URL" -Atqc "select count(*) from pg_tables where schemaname = 'public'"; }
table 20260101000000 one; table 20260102000000 two

run plan p1; ok $? "a dry run works"
echo "select 1;" > supabase/migrations/20260103000000_odd-name.sql; ! run plan p0 && ! run apply p1 && grep -q "odd-name" out && [ "$(n)" = 0 ]; ok $? "a file name it can't list stops both"
mv supabase/migrations/20260103000000_odd-name.sql aside/
[ "$(n)" = 0 ] && grep -q 20260101000000_one.sql out && grep -q 20260102000000_two.sql out; ok $? "it lists both files and applies nothing"
table 20260103000000 three; ! run apply p1 && [ "$(n)" = 0 ] && grep -q "isn't what that dry run showed" out; ok $? "a file added since: refused, nothing applied"
mv supabase/migrations/20260103000000_three.sql aside/; cp supabase/migrations/20260102000000_two.sql aside/; echo "-- changed" >> supabase/migrations/20260102000000_two.sql
! run apply p1 && [ "$(n)" = 0 ]; ok $? "a file changed since: refused, nothing applied"
cp aside/20260102000000_two.sql supabase/migrations/
export GITHUB_SHA=bbbb; ! run apply p1 && [ "$(n)" = 0 ] && grep -q "main has changed" out; ok $? "another commit: refused, nothing applied"; export GITHUB_SHA=aaaa
! run apply nothere && [ "$(n)" = 0 ]; ok $? "no dry run: refused"
run apply p1; ok $? "the same list: applied"
[ "$(n)" = 2 ] && grep -q "row-level security is on for every public table" out; ok $? "both tables are there, and row-level security was checked"
! run apply p1 && [ "$(n)" = 2 ]; ok $? "the same dry run a second time: refused"
run plan p2 && grep -q "Nothing to apply" out && ! run apply p2; ok $? "nothing pending: the dry run says so, and there is nothing to apply"
table 20250101000000 early; ! run plan p3 && grep -q "include_all" out; ok $? "a file dated before the last one applied: the dry run stops and says what to do"
run plan p3 --include-all && [ "$(n)" = 2 ] && run apply p3 && [ "$(n)" = 3 ]; ok $? "with include_all in the dry run, the apply takes it from there"
table 20260104000000 bare ""; run plan p4 && ! run apply p4 && grep -q "no row-level security" out; ok $? "a table without row-level security fails the run"
echo "select nonsense;" > supabase/migrations/20260105000000_bad.sql; run plan p5 && ! run apply p5 && grep -q "Applying failed" out; ok $? "a migration that fails says so"
[ $bad = 0 ] && echo "all promote checks passed"; exit $bad
