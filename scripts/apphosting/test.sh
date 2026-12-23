#!/usr/bin/env bash
# The suites that prove the Firebase bundle, against the image build.sh made (2 CPU, 1 GB). They share the local Supabase
# and most reset it, so one at a time. Usage: scripts/apphosting/test.sh [log folder] [suite...]
set -uo pipefail
cd "$(dirname "$0")/../.."
L="${1:-$(mktemp -d)}"; shift || true; mkdir -p "$L"
export SITE_IMAGE="${SITE_IMAGE:-pitchiq-apphosting}"
bad=0
for t in ${@:-billing_e2e shell_e2e start_check_e2e offline_game_e2e alerts_e2e host_e2e stop_halfway_e2e projected_trigger_e2e}; do
  s=$(date +%s)
  if [ "$t" = projected_trigger_e2e ]; then node web/tests/dash_seed.js > "$L/$t.seed.log" 2>&1; node web/tests/with_site.js 3120 node web/tests/$t.mjs > "$L/$t.log" 2>&1; rc=$?
  else node "web/tests/$t.js" > "$L/$t.log" 2>&1; rc=$?; fi
  ok=$(grep -c '^  ok' "$L/$t.log"); no=$(grep -c '^  FAIL' "$L/$t.log")
  [ "$rc" = 0 ] && [ "$no" = 0 ] && [ "$ok" -gt 0 ] || bad=1
  echo "$t: exit $rc, $ok passed, $no failed, $(( $(date +%s) - s )) s"
done
exit $bad
