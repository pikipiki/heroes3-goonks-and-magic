export interface DwellingOrigin {
  file: string
  line: number
}
export interface DwellingRow {
  objectType: number
  objectSubtype: number
  name: string
  creatureIds: number[]
  portraitFrame: number | null
  source: DwellingOrigin
}
export type DwellingFields = [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  ...string[],
]

export interface GuardStack {
  creatureId: number
  amount: number
}
export interface DwellingOptions {
  templates?: Record<string, unknown>
  resolveCreature?: (creature: number) => unknown
  guards?: boolean | GuardStack[] | undefined
  nativeRmg?: Record<string, unknown>
  name?: string
  objectId?: string
}

export interface NativeDwelling {
  name: string
  creatures: string[][]
  guards: boolean | { type: string; amount: number }[]
  templates: Record<string, unknown>
  rmg?: Record<string, unknown>
}

export interface DwellingDefinition {
  definition: Record<string, { types: Record<string, NativeDwelling> }>
  source: DwellingRow
  deferred: never[]
}

export interface GuardSettings {
  resolveStats?: (
    creature: number,
  ) => { level: number; growth: number } | null | undefined
  levelBase?: number
}
