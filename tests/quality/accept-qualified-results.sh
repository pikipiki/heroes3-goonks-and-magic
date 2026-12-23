#!/usr/bin/env bash
set -euo pipefail
node --input-type=module -e '
  import { acceptQualifiedResults } from "./tests/quality/qualification/accept-results.mjs"
  acceptQualifiedResults(process.cwd(), process.env, console.log)
'
