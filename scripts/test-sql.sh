#!/usr/bin/env bash
# Every Supabase/sync test against a real Postgres. Each test makes its own scratch database and applies
# supabase/test/auth_stub.sql plus the migrations, so PGURL only needs superuser access.
# Usage: PGURL=postgresql://postgres@localhost:5432/postgres scripts/test-sql.sh
set -euo pipefail
cd "$(dirname "$0")/.."
: "${PGURL:?set PGURL to a Postgres superuser connection string}"
export PGURL
run=scripts/run-check.sh
$run sync_test          node supabase/test/sync_test.js
$run review_test        node supabase/test/review_test.js
$run client_review_test node supabase/test/client_review_test.js
$run sync_auth_test     node app/sync_auth_test.js
$run app_sync_e2e       node supabase/test/app_sync_e2e.js
$run rls_matrix_test    node supabase/test/rls_matrix_test.js
$run waitlist_test      node supabase/test/waitlist_test.js
$run v11_kinds_test     node supabase/test/v11_kinds_test.js   # v1.1 Step 5: six kinds and v1.1 tags in the uploads tables
$run v12_sessions_test  node supabase/test/v12_sessions_test.js   # v1.2 Step 4: charted sessions, way-off cells, glove spots and leans sync unchanged (no migration)
$run logging_sync_test  node supabase/test/logging_sync_test.js   # Build 1: the full mix / styled mix / style fields sync unchanged; an older app's events still sync
$run reports_rls_test   node supabase/test/reports_rls_test.js   # Build 1: reports permissions (pitcher / staff / viewer / signed out / under-18 parent), at the database
$run logging_lock_test  env LOCK_ROWS=20000 node supabase/test/logging_lock_test.js   # review fixes: the logging migration adds its columns without a rewrite or a long lock (1,000,000 rows: run it with LOCK_ROWS unset)
$run opp_rls_test       node supabase/test/opp_rls_test.js   # Build 2: opponent database permissions
$run outcome_rls_test   node supabase/test/outcome_rls_test.js   # Build 3: outcome tracking tables
$run watch_rls_test     node supabase/test/watch_rls_test.js   # Build 4: the team watch list (register, see, remove)
$run v14_app_test       node supabase/test/v14_app_test.js   # V1.4 app hookup H2: V1.4 game-log columns on events, strike grade / confidence in grade history
$run golive_privacy_test node supabase/test/golive_privacy_test.js   # go-live fixes 3 and 4: learned values from the app's record; removed / held / parent-deleted pitchers out of the export and the read rules
$run v14_confirm_test   node supabase/test/v14_confirm_test.js   # V1.4 round 2b HP2: a player can't confirm his own strike grade; a coach (or owner) can; put-back confirms
