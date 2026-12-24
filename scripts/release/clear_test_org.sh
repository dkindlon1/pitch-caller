#!/usr/bin/env bash
# Runs clear_test_org.sql on a Supabase database (that file says what it does and when it refuses).
# Usage (Git Bash, Docker running):  scripts/release/clear_test_org.sh          counts, changes nothing
#                                    scripts/release/clear_test_org.sh CLEAR    removes the test organization
# It asks for the connection string without showing it, and for the organization's name.
set -uo pipefail
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1 CONFIRM="${1:-}"
if [ -z "${DB_URL:-}" ]; then read -rsp "Connection string (it won't show): " DB_URL; echo; fi
if [ -z "${ORG+x}" ]; then read -rp "The test organization's exact name: " ORG; fi
export DB_URL ORG
tool() { docker run --rm -i -e DB_URL -e ORG -e CONFIRM --add-host host.docker.internal:host-gateway postgres:17 bash -c "$1"; }
# asked first and answered in our own words: psql's message can quote part of the password
tool 'psql "$DB_URL" -Atqc "select 1"' > /dev/null 2>&1 < /dev/null || { echo "STOP: couldn't connect. Is Docker running, and is the string right? A % @ # / : or ? in the password must be written %25 %40 %23 %2F %3A %3F. Nothing was changed."; exit 1; }
tool 'psql "$DB_URL" -v org="$ORG" -v confirm="$CONFIRM"' < scripts/release/clear_test_org.sql
