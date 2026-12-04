import { runCppQualityGate } from './cpp-quality-checks.mjs'

process.exitCode = runCppQualityGate(process.argv.slice(2), console)
