import type { buildDependencyMap } from './dependency-map.mts'
import type { ToolingIndex, ScreenSuites } from './tooling-graph.types.mts'
import type { VisualImpact } from './dependency-map.types.mts'
import type { engines, languages, screenGroups } from './matrix-plan.mjs'
import type { VisualJob } from './report.mts'
import type { resolveBase } from './workspace.mts'

export type StoredMap = ReturnType<typeof buildDependencyMap>
export type RebuiltMap = Omit<StoredMap, 'screens'> & {
  screens: Record<string, StoredMap['screens'][string]>
}

export interface CaptureFilters {
  suites?: readonly string[]
  screens?: readonly string[]
  widths?: readonly number[]
  languages?: readonly string[]
  engines?: readonly string[]
}

export interface PlanOptions {
  mode: string
  base?: string | null | undefined
  filters?: CaptureFilters
  log?: (message: string) => void
}

export interface CapturePlan {
  jobs: (VisualJob & { kind: 'capture'; format: string; needs?: string[] })[]
  context: {
    root: string
    mode: string
    base: ReturnType<typeof resolveBase>
    fingerprint: string
    baselineDir: string
    matrixRunner: string
    jobTimeoutMs: number
    filters: CaptureFilters
  }
  impact: {
    full: boolean
    fullReasons: readonly string[]
    mapSha: string | null
    changedFiles: string[]
    ignored: readonly string[]
    neutral: readonly string[]
    screens: Record<string, readonly string[]>
    skipped: string[]
  }
}

export type PlannedImpact = VisualImpact & {
  mapSha?: string
  changedFiles?: string[]
}
export type ImpactRequest = {
  mode: string
  log: (message: string) => void
  workspace: {
    inventory: ScreenSuites
    allKeys: string[]
    fingerprintDir: string
    baselineDir: string
    resolved: ReturnType<typeof resolveBase>
    tooling: ToolingIndex
  }
}
export type CaptureVariant = {
  suite: string
  format: string
  width: number
  language: (typeof languages)[number]
  engine: (typeof engines)[number]
  group: string[]
  suffix: string
}
export type ScreenGroups = ReturnType<typeof screenGroups>
export type CaptureJobs = CapturePlan['jobs']
export type JobSelection = { jobs: CaptureJobs; skipped: string[] }
