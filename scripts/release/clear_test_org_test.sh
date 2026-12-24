#!/usr/bin/env bash
# clear_test_org.sql on a scratch database with every migration: one organization with something in every kind of table.
# Usage: PGURL=postgresql://postgres@localhost:5432/postgres scripts/release/clear_test_org_test.sh
set -uo pipefail
cd "$(dirname "$0")/../.."; : "${PGURL:?set PGURL to a Postgres superuser connection string}"
base="${PGURL%\?*}" db="clear_test_org_$$" bad=0 out="$(mktemp)"
psql "$PGURL" -qc "create database $db" || exit 1
trap 'psql "$PGURL" -qc "drop database if exists $db with (force)"' EXIT
export DB_URL="${base%/*}/$db"
ok() { if [ "$1" = 0 ]; then echo "  ok   $2"; else echo "  FAIL $2"; bad=1; cat "$out"; fi; }
run() { psql "$DB_URL" "$@" < scripts/release/clear_test_org.sql > "$out" 2>&1; }
q() { psql "$DB_URL" -Atqc "$1"; }
ORG="Drew's Test Org"
node scripts/release/clear_test_org_seed.js || exit 1
# every row of every table but the lock on the organization: the same before and after a refusal
all() { q "select string_agg(c.relname || (xpath('/row/n/text()', query_to_xml(format('select count(*) n from %I.%I', s.nspname, c.relname), false, true, '')))[1]::text, ' ' order by s.nspname, c.relname) from pg_class c join pg_namespace s on s.oid = c.relnamespace where c.relkind = 'r' and s.nspname in ('public', 'private', 'auth', 'storage')"; }
was="$(all)"
same() { [ "$(all)" = "$was" ]; }

run -v org="$ORG" && same && grep -q "COUNTED ONLY" "$out" && grep -qE "public.organizations +\| +1 +\| +1" "$out"; ok $? "without the confirm word it counts and changes nothing"
! run && same && grep -q "say which organization" "$out"; ok $? "without a name: refused"
! run -v org="Drew's test org" -v confirm=CLEAR && same && grep -q "another name" "$out"; ok $? "a name that isn't exactly right: refused"
! run -v org="$ORG" -v confirm=clear && same && grep -q "confirm word is CLEAR" "$out"; ok $? "another confirm word: refused"
q "insert into storage.objects (bucket_id, name) values ('exports', 'x/y.zip')"; was="$(all)"
! run -v org="$ORG" -v confirm=CLEAR && same && grep -q "still in storage" "$out"; ok $? "export files still in storage: refused"
q "delete from storage.objects"; was="$(all)"
q "insert into public.organizations (name, owner_id) select 'Real School', user_id from public.platform_admins"; was="$(all)"
! run -v org="$ORG" -v confirm=CLEAR && same && grep -q "there are 2 organizations" "$out"; ok $? "any other organization: refused, even with everything else right"
! run -v org="$ORG" && same; ok $? "and it doesn't call that a count either"
q "delete from public.organizations where name = 'Real School'"
q "update public.organizations set owner_id = (select id from auth.users where email = 'coach@test.local')"; was="$(all)"
! run -v org="$ORG" -v confirm=CLEAR && same && grep -q "isn't a PitchIQ admin" "$out"; ok $? "an organization somebody else owns: refused"
q "update public.organizations set owner_id = (select user_id from public.platform_admins)"

accounts="$(q "select md5(string_agg(u::text, '|' order by id)) from auth.users u")" admins="$(q "select string_agg(a::text, '|') from public.platform_admins a")" agreed="$(q "select count(*) from public.legal_acceptances")" log="$(q "select count(*) from public.admin_audit")"
run -v org="$ORG" -v confirm=CLEAR && grep -q "CLEARED" "$out"; ok $? "with the right name and CLEAR it runs"
sed 's/^/       /' "$out"
grep -qE "public.organizations +\| +1 +\| +0" "$out" && grep -qE "public.events +\| +[1-9][0-9]* +\| +0" "$out"; ok $? "it shows the counts before and after"
left="$(q "select string_agg(t, ', ') from (select format('%I.%I', s.nspname, c.relname) t, (xpath('/row/n/text()', query_to_xml(format('select count(*) n from %I.%I', s.nspname, c.relname), false, true, '')))[1]::text::int n from pg_class c join pg_namespace s on s.oid = c.relnamespace where c.relkind = 'r' and s.nspname in ('public', 'private')) x where n > 0 and t not in ('public.platform_admins', 'public.admin_audit', 'public.legal_acceptances', 'public.waitlist', 'private.retention_log')")"
[ -z "$left" ]; ok $? "no other table has a row left ($left)"
[ "$accounts" = "$(q "select md5(string_agg(u::text, '|' order by id)) from auth.users u")" ] && [ "$admins" = "$(q "select string_agg(a::text, '|') from public.platform_admins a")" ] && [ -n "$admins" ]; ok $? "every account and the admin access are exactly as they were"
[ "$agreed" = "$(q "select count(*) from public.legal_acceptances")" ] && [ "$log" = "$(q "select count(*) from public.admin_audit")" ] && [ "$log" -gt 0 ]; ok $? "so are what he agreed to and the admin log"
[ "$(q "begin; set local role authenticated; select set_config('request.jwt.claims', json_build_object('sub', (select '$(q "select user_id from public.platform_admins")'))::text, true); select public.pc_is_admin(); rollback" | tail -1)" = t ]; ok $? "he is still an admin when he signs in"
run && grep -q "EMPTY" "$out"; ok $? "run again, it says the database is empty"
rm -f "$out"; [ $bad = 0 ] && echo "all clear_test_org checks passed"; exit $bad
