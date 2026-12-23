#!/usr/bin/env bash
# Builds the site the way Firebase App Hosting does and puts what it would serve into a container image, for the tests
# (web/tests/serve.js): SITE_IMAGE=pitchiq-apphosting node web/tests/billing_e2e.js. Uses the last commit, not unsaved work.
# Usage: scripts/apphosting/build.sh [site address, fixed into the build] [image name] [commit]
set -euo pipefail
cd "$(dirname "$0")/../.."
ADAPTER=14.0.22
git archive --format=tar "${3:-HEAD}" web app/dist scripts/apphosting \
  | docker build --progress=plain -f scripts/apphosting/Dockerfile --build-arg ADAPTER=$ADAPTER --build-arg SITE_URL="${1:-http://localhost:3299}" -t "${2:-pitchiq-apphosting}" -
