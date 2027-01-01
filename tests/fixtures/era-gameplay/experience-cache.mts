import type {
  CacheOptions,
  ExperienceCache,
  ExperienceRecord,
  ExperienceRow,
  ExperienceTable,
  Slot,
  SourceEntry,
  TraceEntry,
} from './experience-cache.types.mts'

export const SOURCE_XP_CACHE_SLOTS = 14
export const SOURCE_XP_RECORD_BYTES = 17
export const SOURCE_XP_ALLOCATED_RECORDS = 20
export const SOURCE_XP_OVERWRITE_CODES = 'ADHMSm'
const BYTE_RANGE = 256
const DEFAULT_CREATURE_LIMIT = 1024
const UNIVERSAL_LEVEL = 7
const LEVEL_COUNT = UNIVERSAL_LEVEL + 1

function unsignedByte(value: number): number {
  return ((value % BYTE_RANGE) + BYTE_RANGE) % BYTE_RANGE
}

function experienceRecord(row: ExperienceRow): ExperienceRecord {
  const modifier = row.modifier.startsWith('#')
    ? unsignedByte(Number(row.modifier.slice(1)))
    : row.modifier.charCodeAt(0)
  const chances = row.values.map(unsignedByte)

  return {
    active: true,
    code: row.code,
    modifier,
    chances,
    sourceLine: row.line,
    sourceId: row.creature,
  }
}

export function sourceXpFindSlot(
  table: (Slot | null)[],
  code: string | null = null,
  modifier = -1,
): number {
  if (!Array.isArray(table) || table.length !== SOURCE_XP_CACHE_SLOTS) {
    throw Error('Original14-slot table required')
  }

  if (code !== null) {
    const match = table.findIndex((entry) => {
      const sameModifier = modifier === -1 || entry?.modifier === modifier
      const sameCode = entry?.active && entry.code === code

      return sameCode && sameModifier
    })
    if (match >= 0) {
      return match
    }
  }

  return table.findIndex((entry) => !entry?.active)
}

function emptyTable(): ExperienceTable {
  return Array<ExperienceRecord | null>(SOURCE_XP_CACHE_SLOTS).fill(null)
}

function inheritDefaults(
  cache: ExperienceCache,
  defaults: ExperienceTable,
  phase: string,
): void {
  const { table, trace, dropped } = cache
  for (const entry of defaults) {
    if (!entry?.active) {
      continue
    }

    const sourceLine = entry.sourceLine
    const sourceId = entry.sourceId
    const slot = sourceXpFindSlot(table, entry.code)
    if (slot < 0) {
      dropped.push({ phase, sourceLine, sourceId })
      continue
    }

    if (table[slot]?.active) {
      trace.push({
        phase,
        sourceLine,
        sourceId,
        slot,
        skippedExistingCode: true,
      })
      continue
    }

    table[slot] = structuredClone(entry)
    trace.push({ phase, sourceLine, sourceId, slot })
  }
}

function loadExperience(
  cache: ExperienceCache,
  target: ExperienceTable,
  row: ExperienceRow,
  phase: string,
  overwrite: boolean,
): void {
  const slot = sourceXpFindSlot(target, overwrite ? row.code : null)
  const sourceLine = row.line
  const sourceId = row.creature
  if (slot < 0) {
    cache.dropped.push({ phase, sourceLine, sourceId })
    return
  }

  const previous = target[slot]
  target[slot] = experienceRecord(row)
  const overwroteLine = previous?.sourceLine ?? null
  cache.trace.push({ phase, sourceLine, sourceId, slot, overwroteLine })
}

function levelTable(
  defaults: ExperienceTable[],
  level: number,
): ExperienceTable {
  const table = defaults[level]
  if (table === undefined) {
    throw Error('Bounded source actor/level required')
  }

  return table
}

export function simulateSourceXpCache14(
  sourceRows: ExperienceRow[],
  {
    sourceId,
    zeroBasedLevel,
    creatureLimit = DEFAULT_CREATURE_LIMIT,
  }: CacheOptions,
): ExperienceCache {
  const invalidActor =
    !Number.isInteger(sourceId) || sourceId < 0 || sourceId >= creatureLimit
  const invalidLevel =
    !Number.isInteger(zeroBasedLevel) ||
    zeroBasedLevel < 0 ||
    zeroBasedLevel > UNIVERSAL_LEVEL
  if (invalidActor || invalidLevel) {
    throw Error('Bounded source actor/level required')
  }

  const defaults = Array.from({ length: LEVEL_COUNT }, emptyTable)
  const table = emptyTable()
  const trace: TraceEntry[] = []
  const dropped: SourceEntry[] = []
  const cache: ExperienceCache = {
    sourceId,
    zeroBasedLevel,
    allocatedRecords: SOURCE_XP_ALLOCATED_RECORDS,
    scannedSlots: SOURCE_XP_CACHE_SLOTS,
    recordBytes: SOURCE_XP_RECORD_BYTES,
    table,
    trace,
    dropped,
  }
  for (const row of sourceRows) {
    if (row.creature >= -LEVEL_COUNT && row.creature <= -1) {
      const target = levelTable(defaults, -row.creature - 1)
      loadExperience(cache, target, row, 'defaultTable', false)
    }
  }

  inheritDefaults(cache, levelTable(defaults, zeroBasedLevel), 'levelDefault')
  inheritDefaults(
    cache,
    levelTable(defaults, UNIVERSAL_LEVEL),
    'universalDefault',
  )
  for (const row of sourceRows) {
    if (row.creature === sourceId) {
      const overwrite = SOURCE_XP_OVERWRITE_CODES.includes(row.code)
      loadExperience(cache, table, row, 'actor', overwrite)
    }
  }

  return cache
}
