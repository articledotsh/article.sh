#!/usr/bin/env bash
set -euo pipefail

# Push articles_repo → GitHub (GITHUB_ORG/GITHUB_REPO) using GitHub App / PAT (same env as the server).
# See scripts/sync-articles-to-github.ts
#
# For local-only Git commits inside articles_repo/.git, use git commands manually.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
cd "$ROOT_DIR"
exec pnpm exec tsx scripts/sync-articles-to-github.ts "$@"
