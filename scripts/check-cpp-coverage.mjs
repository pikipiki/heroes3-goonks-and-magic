import { readFileSync } from 'node:fs'
import { runCoverageCheck } from './cpp-coverage-ratchet.mjs'

process.exitCode = runCoverageCheck(
  process.argv.slice(2),
  readFileSync,
  console,
)
  ? 0
  : 1
