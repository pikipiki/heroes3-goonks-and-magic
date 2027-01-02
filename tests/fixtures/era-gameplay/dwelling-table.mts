import { integer, ObjectBridgeError } from './object-bridge-error.mts'
import type {
  DwellingFields,
  DwellingOrigin,
  DwellingRow,
} from './dwelling-table.types.mts'

const HEADER = 'TYPE 17 (one creature)'
const DEFAULT_FILE = 'AmeCre.pac/DwTable.txt'
const INVALID_TABLE = 'INVALID_DWELLING_TABLE'
const FIRST_SPECIAL = 4
const REQUIRED_COLUMNS = 8
const SPECIAL_NAME = 3
export const COMMON_DWELLING = 17
export const SPECIAL_DWELLING = 20

function completeRow(columns: string[]): columns is DwellingFields {
  return columns.length >= REQUIRED_COLUMNS
}

function fieldId(value: string, field: string, origin: DwellingOrigin): number {
  const match = /^(-?\d+)(?:\s.*)?$/u.exec(value.trim())
  if (!match) {
    const { file: source, line } = origin
    throw new ObjectBridgeError(INVALID_TABLE, 'Invalid ' + field, {
      source,
      line,
      value,
    })
  }
  return integer(Number(match[1]), field, -1)
}

function specialRoster(
  columns: DwellingFields,
  origin: DwellingOrigin,
): number[] {
  const roster = columns.slice(FIRST_SPECIAL, REQUIRED_COLUMNS)
  const identifiers = roster.map((value, index) =>
    fieldId(value, 'creature ' + index, origin),
  )
  return identifiers.filter((identifier) => identifier >= 0)
}

export function parseDwellingTable(
  text: string,
  { source = DEFAULT_FILE } = {},
): DwellingRow[] {
  const lines = text.replace(/^\uFEFF/u, '').split(/\r?\n/u)
  const header = lines.shift()
  if (!header?.startsWith(HEADER)) {
    throw new ObjectBridgeError(INVALID_TABLE, 'Unrecognized DwTable header', {
      source,
    })
  }
  const rows: DwellingRow[] = []
  for (const [objectSubtype, content] of lines.entries()) {
    if (!content.trim()) {
      continue
    }
    const columns = content.split('\t')
    const line = objectSubtype + 2
    if (!completeRow(columns)) {
      throw new ObjectBridgeError(
        INVALID_TABLE,
        'DwTable row has fewer than eight fields',
        { source, line },
      )
    }
    const origin = { file: source, line }
    const common = fieldId(columns[1], 'creature', origin)
    if (common >= 0) {
      const portraitFrame = fieldId(columns[2], 'portraitFrame', origin)
      rows.push({
        objectType: COMMON_DWELLING,
        objectSubtype,
        name: columns[0],
        creatureIds: [common],
        portraitFrame,
        source: origin,
      })
    }
    const creatureIds = specialRoster(columns, origin)
    if (creatureIds.length) {
      const portrait = columns[REQUIRED_COLUMNS]
      const portraitFrame = portrait?.trim()
        ? fieldId(portrait, 'portraitFrame', origin)
        : null
      rows.push({
        objectType: SPECIAL_DWELLING,
        objectSubtype,
        name: columns[SPECIAL_NAME],
        creatureIds,
        portraitFrame,
        source: { file: source, line },
      })
    }
  }
  return rows
}
