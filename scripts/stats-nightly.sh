#!/bin/sh
# Nightly on the Mac: rebuild the numbers on /stats and the reading lists, and publish only src/data/life.json,
# src/data/shipped.json and public/site/reading.js to main.
# Run it from a clone that is used for nothing else: it resets that clone to origin/main first.
# Settings and the Notion token come from ~/.config/website-stats/env, which never enters this repo.
# GitHub is read with the Mac's own gh login, held in memory for this run only.
# Exit 0: done. Exit 1: published, but a source is stuck or a total went down. Exit 2: stopped, nothing published.
set -eu
cd "$(dirname "$0")/.."
echo "== $(date '+%Y-%m-%d %H:%M') Stats"
ENV_FILE="${STATS_ENV_FILE:-$HOME/.config/website-stats/env}"
[ -f "$ENV_FILE" ] || { echo "Stopped: no settings file at $ENV_FILE. See the README."; exit 2; }

git fetch -q origin main
git checkout -q main
git reset -q --hard origin/main

# Install only when the lock file changed since the last install.
lock="$(shasum package-lock.json | cut -d' ' -f1)"
if [ ! -d node_modules ] || [ "$(cat node_modules/.lock-stamp 2>/dev/null)" != "$lock" ]; then
  npm ci --silent --no-audit --no-fund
  echo "$lock" > node_modules/.lock-stamp
fi

set -a; . "$ENV_FILE"; set +a
STATS_GITHUB_TOKEN="$(gh auth token)"; export STATS_GITHUB_TOKEN

red=0
node scripts/stats-update.mjs ${ACCEPT_LOWER:+--accept-lower "$ACCEPT_LOWER"} || { code=$?; [ "$code" = 1 ] || exit 2; red=1; }
# The reading lists: on any failure the script writes nothing, so the site keeps the last good lists.
node scripts/sync-books.mjs > /dev/null 2>&1 && echo "reading lists: ok" || { echo "reading lists: failed, old lists kept"; red=1; }
unset NOTION_TOKEN STATS_GITHUB_TOKEN

FILES="src/data/life.json src/data/shipped.json public/site/reading.js"
if git diff --quiet -- $FILES; then echo "No change."; exit "$red"; fi
npm test --silent > /dev/null 2>&1 || { echo "Stopped: the tests fail with the new numbers. Nothing published."; git checkout -q -- src/data public/site; exit 2; }
npm run build --silent > /dev/null 2>&1 || { echo "Stopped: the site doesn't build with the new numbers. Nothing published."; git checkout -q -- src/data public/site; exit 2; }
node scripts/stats-update.mjs --check-files

git add $FILES
if git diff --cached --name-only | grep -qvxE 'src/data/(life|shipped)\.json|public/site/reading\.js'; then
  echo "Stopped: files other than the stats data and the reading lists changed."; exit 2
fi
git commit -q -m "Stats: numbers up to $(date '+%-d %B')"
git push -q origin HEAD:main
echo "Published."
exit "$red"
