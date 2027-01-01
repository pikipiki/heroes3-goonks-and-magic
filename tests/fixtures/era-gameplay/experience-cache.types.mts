export interface ExperienceRow {
  creature: number
  code: string
  modifier: string
  line: number
  values: number[]
}

export interface Slot {
  active: boolean
  code: string
  modifier: number
}

export interface ExperienceRecord extends Slot {
  chances: number[]
  sourceLine: number
  sourceId: number
}

export interface SourceEntry {
  sourceLine: number
  sourceId: number
  phase: string
}

export interface TraceEntry extends SourceEntry {
  slot: number
  overwroteLine?: number | null
  skippedExistingCode?: true
}

export interface ExperienceCache {
  sourceId: number
  zeroBasedLevel: number
  allocatedRecords: 20
  scannedSlots: 14
  recordBytes: 17
  table: (ExperienceRecord | null)[]
  trace: TraceEntry[]
  dropped: SourceEntry[]
}

export interface CacheOptions {
  sourceId: number
  zeroBasedLevel: number
  creatureLimit?: number
}

export type ExperienceTable = (ExperienceRecord | null)[]
