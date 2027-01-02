import type { Profiler } from 'node:inspector'

export type HashInput = string | Uint8Array

export type CoverageScripts = Profiler.ScriptCoverage[]
