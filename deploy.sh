#!/usr/bin/env bash
# deploy.sh — first-time deploy
# Run AFTER ./install.sh has finished and you're authed in gh + vercel.
# Run this only ONCE. After this, use ./push.sh for updates.

set -e

cd "$(dirname "$0")"

echo "🌲 Grove — first-time deploy"
echo "------------------------------------"

# Sanity checks
command -v gh >/dev/null 2>&1     || { echo "❌ 'gh' not installed. Run ./install.sh first."; exit 1; }
command -v vercel >/dev/null 2>&1 || { echo "❌ 'vercel' not installed. Run ./install.sh first."; exit 1; }
gh auth status >/dev/null 2>&1    || { echo "❌ Not authenticated with gh. Run: gh auth login"; exit 1; }
vercel whoami >/dev/null 2>&1     || { echo "❌ Not authenticated with vercel. Run: vercel login"; exit 1; }

# 1. Reset git cleanly (handles the cross-mount lock issue)
echo "→ Initializing git..."
rm -rf .git
git init -q -b main
git config user.email "theikbhal@gmail.com"
git config user.name "Ikbhal Basha"
git add -A
git commit -q -m "feat: initial Grove pomodoro app"

# 2. Create GitHub repo and push
echo "→ Creating GitHub repo (will skip if 'pomodoro' already exists)..."
if gh repo view pomodoro >/dev/null 2>&1; then
  echo "  Repo already exists, just pushing..."
  REPO_URL=$(gh repo view pomodoro --json url -q .url)
  git remote add origin "${REPO_URL}.git" 2>/dev/null || git remote set-url origin "${REPO_URL}.git"
  git push -u origin main --force
else
  gh repo create pomodoro --public --source=. --push --description "Gamified nature-themed Pomodoro timer"
fi

# 3. Deploy to Vercel (production)
echo "→ Deploying to Vercel..."
vercel --prod --yes

echo ""
echo "✅ Done! Your live URL is shown above."
echo "   From now on, just run ./push.sh whenever you want to deploy updates."
