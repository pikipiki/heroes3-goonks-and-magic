import type { Profiler } from 'node:inspector'

import type { CoverageMap } from 'istanbul-lib-coverage'
import type { SerializedReport } from './storybook-evidence.mts'

declare module 'istanbul-lib-coverage' {
  function createCoverageMap(report: SerializedReport): CoverageMap
}

export function mergeScriptCovs(
  scripts: Profiler.ScriptCoverage[],
): Profiler.ScriptCoverage | undefined
