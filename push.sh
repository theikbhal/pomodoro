#!/usr/bin/env bash
# push.sh — push updates after I (Claude) edit code in Cowork
# This is what you run any time we evolve the app.
# It commits whatever changed and pushes — Vercel auto-redeploys in ~30s.

set -e
cd "$(dirname "$0")"

# Default commit message; override with: ./push.sh "your message"
MSG="${1:-update}"

if git diff --quiet && git diff --staged --quiet; then
  echo "Nothing to push — working tree clean."
  exit 0
fi

git add -A
git commit -m "$MSG"
git push

echo ""
echo "✅ Pushed. Vercel will rebuild and update your live URL in ~30 seconds."
