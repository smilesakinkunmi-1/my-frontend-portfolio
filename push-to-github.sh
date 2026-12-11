#!/usr/bin/env bash
# Push this portfolio to your GitHub repository.
#
# Usage:
#   ./push-to-github.sh https://github.com/YOUR-USERNAME/portfolio.git
#
# Create the empty repository on github.com first (do NOT add a README),
# then run this script with your repository URL.
set -euo pipefail

REPO_URL="${1:?Usage: ./push-to-github.sh <github-repo-url>}"

echo "Adding remote origin: $REPO_URL"
git remote remove origin 2>/dev/null || true
git remote add origin "$REPO_URL"

echo "Pushing to GitHub..."
git branch -M main
git push -u origin main

echo ""
echo "✅ Done! Your portfolio is now on GitHub: $REPO_URL"
