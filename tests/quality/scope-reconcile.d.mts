type ScopeRole =
  | 'active_source'
  | 'active_tool'
  | 'active_test'
  | 'design_prototype'
  | 'generated_reproducible'
  | 'historical_evidence'
  | 'third_party'

type ReviewHint =
  'test_or_fixture' | 'tool_or_evidence' | 'possible_active_source' | 'review'

type CoverageMetric = 'lines' | 'statements' | 'functions' | 'branches'

interface HistoricalEntry {
  readonly role: string
  readonly control?: string | undefined
}

interface InventoryEntry {
  readonly role?: unknown
  readonly control?: unknown
  readonly owner?: unknown
  readonly evidence?: unknown
}

interface CoverageMeasurement {
  readonly total?: unknown
  readonly covered?: unknown
  readonly pct?: unknown
}

type HistoricalInventory = Readonly<Record<string, HistoricalEntry>>
type CurrentInventory = Readonly<
  Record<string, InventoryEntry | null | undefined>
>
export type ScopeCoverageRow = Partial<
  Record<CoverageMetric, CoverageMeasurement | undefined>
>

type CoverageReport = Readonly<Record<string, ScopeCoverageRow>>

interface ScopeInput {
  readonly tracked: readonly string[]
  readonly historical: HistoricalInventory
  readonly current: CurrentInventory
  readonly selected: readonly string[]
  readonly report?: CoverageReport | undefined
  readonly root: string
  readonly readModule?: ((filename: string) => string) | undefined
}

interface ScopeReconciliation {
  readonly invalidCurrent: string[]
  readonly absentRegistry: {
    path: string
    hint: ReviewHint
    selected: boolean
  }[]
  readonly staleRegistry: string[]
  readonly staleSelection: string[]
  readonly missingSelection: string[]
  readonly selectedForReview: string[]
  readonly unservedSources: string[]
  readonly missingMeasurement: string[]
  readonly incompleteMeasurement: { path: string; metric: CoverageMetric }[]
  readonly supplementalSelection: string[]
  readonly otherProof: { path: string; control: string | undefined }[]
  readonly coverageReportChecked: boolean
  readonly ok: boolean
}

export function baselineEntries(csv: string): HistoricalInventory

export function javascriptScope(
  tracked: readonly string[],
  historical: HistoricalInventory,
  current: CurrentInventory,
): Record<ScopeRole, string[]>

export function reconcileScope(scope: ScopeInput): ScopeReconciliation
