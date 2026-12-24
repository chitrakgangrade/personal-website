#!/bin/sh
# Nightly on the Mac: recount Claude Code tokens and publish only src/data/ai.json to main.
# Run it from a clone that is used for nothing else: it resets that clone to origin/main first.
set -eu
cd "$(dirname "$0")/.."
echo "== $(date '+%Y-%m-%d %H:%M') AI usage"
git fetch -q origin main
git checkout -q main
git reset -q --hard origin/main
node scripts/ai-snapshot.mjs
git add src/data/ai.json
if git diff --cached --quiet; then echo "No change."; exit 0; fi
# Only the one data file may ever be published by this job.
if [ "$(git diff --cached --name-only)" != "src/data/ai.json" ]; then echo "Stopped: files other than src/data/ai.json changed."; exit 1; fi
git commit -q -m "AI usage: nightly count"
git push -q origin HEAD:main
echo "Published."
