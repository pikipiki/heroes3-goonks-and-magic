import type {
  buildDependencyMap,
  openDependencyMap,
} from './dependency-map.mts'
import type { VisualJob } from './report.mts'
import type { resolveBase } from './workspace.mjs'

type StoredMap = ReturnType<typeof buildDependencyMap>
type RebuiltMap = Omit<StoredMap, 'screens'> & {
  screens: Record<string, StoredMap['screens'][string]>
}

interface CaptureFilters {
  suites?: readonly string[]
  screens?: readonly string[]
  widths?: readonly number[]
  languages?: readonly string[]
  engines?: readonly string[]
}

interface PlanOptions {
  mode: string
  base?: string | null
  filters?: CaptureFilters
  log?: (message: string) => void
}

interface CapturePlan {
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

export function rebuildMap(
  baselineDir: string,
  metadata: Parameters<typeof buildDependencyMap>[2],
): RebuiltMap
export function loadCompleteMap(
  baselineDir: string,
): ReturnType<typeof openDependencyMap> | null
export function planRun(
  root: string,
  options: PlanOptions,
): Promise<CapturePlan>
