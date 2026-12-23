#!/usr/bin/env bash
# Builds the site the way Firebase App Hosting does and puts what it would serve into a container image, for the tests
# (web/tests/serve.js): SITE_IMAGE=pitchiq-apphosting node web/tests/billing_e2e.js. Uses the last commit, not unsaved work.
# The build fails if any file of web/public is missing from it (check_public.mjs).
# Usage: scripts/apphosting/build.sh [site address, fixed into the build] [image name] [commit]
# ADAPTER is the version of Google's build tool: 14.0.21 is what Firebase used on Dec 23, 2026 (docs/RUNBOOK_firebase_2026.md
# says how to read it from the build log). ADAPTER=latest scripts/apphosting/build.sh tries the newest.
set -euo pipefail
cd "$(dirname "$0")/../.."
ADAPTER="${ADAPTER:-14.0.21}"
# a name like "latest" becomes its number here, so Docker never reuses an older one
ADAPTER="$(npm view "@apphosting/adapter-nextjs@$ADAPTER" version)"
test -n "$ADAPTER"
echo "Google's build tool: @apphosting/adapter-nextjs $ADAPTER"
git archive --format=tar "${3:-HEAD}" web app/dist scripts/apphosting \
  | docker build --progress=plain -f scripts/apphosting/Dockerfile --build-arg ADAPTER="$ADAPTER" --build-arg SITE_URL="${1:-http://localhost:3299}" -t "${2:-pitchiq-apphosting}" -
