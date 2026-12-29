export const resourceOrder: readonly [
  'wood',
  'mercury',
  'ore',
  'sulfur',
  'crystal',
  'gems',
  'gold',
]
export const extendedFields: readonly [
  'growth',
  'aiValue',
  'fightValue',
  'shots',
]

type ExtendedField = (typeof extendedFields)[number]
type ExtendedContract = 'legacy' | 'required'
type NonEmpty<Case> = [Case, ...Case[]]

interface InspectPlanEntry {
  eraId: number
  nativeId: string
  status: string
  guards: readonly string[]
  fields: readonly string[]
  level?: unknown
}

interface InspectPlan {
  schemaVersion: number
  summary: { primitiveCandidates: number; heldIdentities: number }
  entries: readonly InspectPlanEntry[]
  patches: Readonly<Record<string, unknown>>
  held: Readonly<Record<string, unknown>>
}

interface SourceStats extends Partial<Record<ExtendedField, number>> {
  hitPoints: number
  attack: number
  defense: number
  speed: number
  damage: { min: number; max: number }
  cost: Readonly<Record<(typeof resourceOrder)[number], number>>
  invalidRange?: boolean
}

interface NativeSnapshot extends Partial<
  Record<ExtendedField, number | undefined>
> {
  key: string
  count: number
  health: number
  attack: number
  defense: number
  speed: number
  damageMin: number
  damageMax: number
  cost: readonly number[]
}

interface InspectCase {
  eraId: number
  nativeId: string
  expected: NativeSnapshot
  sourceStats: Record<ExtendedField, number | undefined>
  patchedFields: readonly string[]
  sourceDifferentFields: readonly string[]
}

interface HeldInspectCase extends InspectCase {
  measurementOnly: true
  semanticGuards: readonly string[]
  sourceNativeLevelComparison: unknown
}

interface InspectOptions {
  extended?: string
}

interface InspectDifference {
  field: string
  source: unknown
  native: unknown
  reason?: string
}

interface InspectResult {
  differences: InspectDifference[]
  observedExtendedFields: ExtendedField[]
  missingExtendedFields: ExtendedField[]
  extendedContract: ExtendedContract
  completeExtendedSnapshot: boolean
}

export function buildInspectGroups(
  plan: InspectPlan,
  rows: readonly (SourceStats | undefined)[],
): NonEmpty<NonEmpty<InspectCase>>
export function buildHeldInspectGroups(
  plan: InspectPlan,
  rows: readonly (SourceStats | undefined)[],
): NonEmpty<NonEmpty<HeldInspectCase>>
export function assessInspectCreature(
  actual: NativeSnapshot,
  item: InspectCase,
  options?: InspectOptions,
): InspectResult
export function compareInspectCreature(
  actual: NativeSnapshot,
  item: InspectCase,
  options?: InspectOptions,
): InspectDifference[]
