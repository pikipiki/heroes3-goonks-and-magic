#!/usr/bin/env bash
set -euo pipefail
reference_dir="$GOONK_VISUAL_REFERENCE"
test -s "$reference_dir/tests/quality/storybook-static/index.json"
pnpm --dir tests/quality run visual:storybook "$reference_dir/tests/quality/storybook-static" "$RUNNER_TEMP/goonk-storybook-comparison"
