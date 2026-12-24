#!/usr/bin/env bash
# A backup of a Supabase database, and proof that it can be restored: it copies the database to a file, restores that file
# into a throwaway database on this computer, and compares every table's row count. It only reads the real database.
# Usage (Git Bash, Docker running):  scripts/release/backup.sh C:/dev/pitchiq-backups
# It asks for the connection string (Supabase, Connect, Session pooler) without showing it, and never prints or saves it.
# The file is the whole database, everybody's data included: keep it private.
set -uo pipefail
IMAGE="${IMAGE:-public.ecr.aws/supabase/postgres:17.11.0.006}"
dir="${1:?the folder to put the backup in}"; mkdir -p "$dir"; dir="$(cd "$dir" && (pwd -W 2>/dev/null || pwd))"
export MSYS_NO_PATHCONV=1
if [ -z "${DB_URL:-}" ]; then read -rsp "Connection string (it won't show): " DB_URL; echo; fi
export DB_URL
name="pitchiq-$(date +%Y%m%d-%H%M%S)" box="pitchiq-restore-$$"
stop() { echo "STOP: $1"; exit 1; }
# no address in any message: a password can sit in one
hide() { sed -E 's#postgres(ql)?://[^ "]*#(connection string)#g'; }
tool() { docker run --rm -i -e DB_URL -v "$dir:/out" --add-host host.docker.internal:host-gateway --entrypoint bash "$IMAGE" -c "$1"; }

# asked first and answered in our own words: the tools' messages can quote part of the password
tool 'psql "$DB_URL" -Atqc "select 1"' > /dev/null 2>&1 < /dev/null || stop "couldn't connect. Is Docker running, and is the string right? A % @ # / : or ? in the password must be written %25 %40 %23 %2F %3A %3F."

echo "1. Copying the database to $dir/$name.dump"
tool 'pg_dump "$DB_URL" -Fc -n public -n private -n auth -n supabase_migrations -f /out/'"$name.dump" 2>&1 | hide
[ "${PIPESTATUS[0]}" = 0 ] && [ -s "$dir/$name.dump" ] || stop "the copy failed. Nothing else was done."

# every table of the site's own schemas and the accounts, with its row count
counts="select format('%s.%s %s', s.nspname, c.relname, (xpath('/row/n/text()', query_to_xml(format('select count(*) n from %I.%I', s.nspname, c.relname), false, true, '')))[1]::text)
 from pg_class c join pg_namespace s on s.oid = c.relnamespace where c.relkind = 'r' and s.nspname in ('public', 'private', 'auth', 'supabase_migrations') order by 1"
echo "2. Counting the rows of the real database"
real="$(tool "psql \"\$DB_URL\" -XAtq -v ON_ERROR_STOP=1 -c \"$counts\"" 2> >(hide >&2) | tr -d '\r')" && [ -n "$real" ] || stop "couldn't count the rows."

echo "3. Restoring the copy into a throwaway database on this computer"
trap 'docker rm -f "$box" > /dev/null 2>&1' EXIT
docker run -d --name "$box" -e POSTGRES_PASSWORD=throwaway -v "$dir:/out:ro" "$IMAGE" > /dev/null || stop "the throwaway database didn't start."
in_box() { docker exec -i "$box" "$@"; }
for i in $(seq 60); do in_box pg_isready -h 127.0.0.1 -U postgres -q && in_box psql -U supabase_admin -d postgres -Atqc "select 1" > /dev/null 2>&1 && break; sleep 1; done; sleep 3
in_box psql -U supabase_admin -d postgres -qc "create database restored template template0" || stop "the throwaway database didn't start."
in_box psql -U supabase_admin -d restored -qc "drop schema public; create schema if not exists extensions; create extension if not exists pgcrypto schema extensions; create extension if not exists \"uuid-ossp\" schema extensions"
in_box pg_restore -U supabase_admin -d restored --no-privileges --exit-on-error "/out/$name.dump" 2>&1 || stop "the copy could NOT be restored. Don't go on: this isn't a backup yet."
back="$(in_box psql -U supabase_admin -d restored -XAtq -c "$counts" | tr -d '\r')"

echo "4. Comparing"
if [ "$real" != "$back" ]; then diff <(echo "$real") <(echo "$back"); stop "the row counts differ (< real, > restored). If somebody used the site meanwhile, run this again."; fi
echo "$back" | grep -E '^(public\.(organizations|programs|pitchers|events|games)|auth\.users) ' | sed 's/^/   /'
echo "BACKUP OK: $(wc -l <<<"$real" | tr -d ' ') tables restored with the same row counts. The file: $dir/$name.dump"
echo "Not in it: files in Supabase Storage (the exports)."
