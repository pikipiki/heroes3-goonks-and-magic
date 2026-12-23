#!/usr/bin/env bash
set -euo pipefail
reference_dir="$GOONK_VISUAL_REFERENCE"
(
  cd "$reference_dir"
  if [ -f tests/quality/pnpm-lock.yaml ]; then
    pnpm --dir tests/quality install --frozen-lockfile --ignore-scripts
    pnpm --dir tests/quality run build-storybook
  else
    npm ci --prefix tests/quality --ignore-scripts
    npm --prefix tests/quality run build-storybook
  fi
)
pnpm --dir tests/quality run visual:storybook "$reference_dir/tests/quality/storybook-static" "$RUNNER_TEMP/goonk-storybook-comparison"
