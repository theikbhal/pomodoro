#!/usr/bin/env bash
# install.sh — one-time setup for Grove deploy pipeline
# Installs GitHub CLI + Vercel CLI on macOS, then walks you through auth.
# After this runs once, you never need to run it again.

set -e

echo "🌲 Grove — install + auth setup"
echo "------------------------------------"

# 1. Homebrew check (most macs have it; install if not)
if ! command -v brew >/dev/null 2>&1; then
  echo "Homebrew not found. Installing it first..."
  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
fi

# 2. GitHub CLI
if ! command -v gh >/dev/null 2>&1; then
  echo "Installing GitHub CLI (gh)..."
  brew install gh
else
  echo "✓ gh already installed: $(gh --version | head -1)"
fi

# 3. Vercel CLI (via npm — comes with Node, which Mac usually already has)
if ! command -v node >/dev/null 2>&1; then
  echo "Installing Node.js (needed for Vercel CLI)..."
  brew install node
fi

if ! command -v vercel >/dev/null 2>&1; then
  echo "Installing Vercel CLI..."
  npm install -g vercel
else
  echo "✓ vercel already installed: $(vercel --version)"
fi

# 4. Auth (these will open your browser for Google SSO)
echo ""
echo "------------------------------------"
echo "Now authenticating. Two browser tabs will open — sign in with theikbhal@gmail.com:"
echo ""

if ! gh auth status >/dev/null 2>&1; then
  echo "→ Authenticating GitHub..."
  gh auth login --web --git-protocol https
else
  echo "✓ gh already authenticated"
fi

if ! vercel whoami >/dev/null 2>&1; then
  echo "→ Authenticating Vercel..."
  vercel login
else
  echo "✓ vercel already authenticated as $(vercel whoami)"
fi

echo ""
echo "✅ All set. You can now run:"
echo "   ./deploy.sh    — first-time deploy (creates GitHub repo + Vercel project)"
echo "   ./push.sh      — push updates anytime (auto-redeploys Vercel)"
