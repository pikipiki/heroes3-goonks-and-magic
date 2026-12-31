export const SOURCE_XP_CACHE_SLOTS: 14
export const SOURCE_XP_RECORD_BYTES: 17
export const SOURCE_XP_ALLOCATED_RECORDS: 20
export const SOURCE_XP_OVERWRITE_CODES: 'ADHMSm'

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

interface ExperienceRecord extends Slot {
  chances: number[]
  sourceLine: number
  sourceId: number
}

interface SourceEntry {
  sourceLine: number
  sourceId: number
  phase: string
}

interface TraceEntry extends SourceEntry {
  slot: number
  overwroteLine?: number | null
  skippedExistingCode?: true
}

export function sourceXpFindSlot(
  table: (Slot | null)[],
  code?: string | null,
  modifier?: number,
): number

export function simulateSourceXpCache14(
  sourceRows: ExperienceRow[],
  options: { sourceId: number; zeroBasedLevel: number; creatureLimit?: number },
): {
  sourceId: number
  zeroBasedLevel: number
  allocatedRecords: 20
  scannedSlots: 14
  recordBytes: 17
  table: (ExperienceRecord | null)[]
  trace: TraceEntry[]
  dropped: SourceEntry[]
}
