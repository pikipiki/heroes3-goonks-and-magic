#!/usr/bin/env bash
set -euo pipefail

pnpm --dir tests/quality run check:types
pnpm test

git fetch --no-tags --depth=1 origin refs/heads/main
QUALITY_BASE="$(git rev-parse FETCH_HEAD)"
export QUALITY_BASE
git fetch --no-tags --depth=1 origin afb9ebd7158a73516e4f9555b1b73b53fa9bef45
node scripts/check-comments.mjs check --base "$QUALITY_BASE"
pnpm --dir tests/quality run lint
pnpm --dir tests/quality run check:format --base "$QUALITY_BASE"
pnpm --dir tests/quality run check:dom
