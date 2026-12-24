import filesystem from 'node:fs'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { fail } from './bridge-error.mjs'
export { BridgeError } from './bridge-error.mjs'
function readArchiveDirectory(bytes, source, maxEntryBytes) {
  const count = bytes.readUInt32LE(8)
  const dirEnd = 92 + count * 32
  if (dirEnd > bytes.length) {
    fail('INVALID_DIRECTORY', 'Archive directory exceeds its size', source)
  }
  const entries = new Map()
  for (let index = 0; index < count; index++) {
    const position = 92 + index * 32
    const name = bytes
      .subarray(position, position + 16)
      .toString('latin1')
      .replace(/\0[^]*$/, '')
    const key = name.toLowerCase()
    const offset = bytes.readUInt32LE(position + 16)
    const size = bytes.readUInt32LE(position + 20)
    const compressed = bytes.readUInt32LE(position + 28)
    if (!name || /[\\/]/.test(name) || entries.has(key)) {
      fail('INVALID_ENTRY', 'Empty, duplicate or unsafe entry ' + name, source)
    }
    if (
      offset < dirEnd ||
      offset + (compressed || size) > bytes.length ||
      size > maxEntryBytes
    ) {
      fail('INVALID_BOUNDS', 'Invalid bounds for ' + name, source)
    }
    entries.set(key, { name, offset, size, compressed })
  }
  return entries
}
function extractArchiveEntry(bytes, entries, name, source, maxEntryBytes) {
  const entry = entries.get(name.toLowerCase())
  if (!entry) fail('MISSING_RESOURCE', 'No resource ' + name, source)
  let out = bytes.subarray(
    entry.offset,
    entry.offset + (entry.compressed || entry.size),
  )
  try {
    out = entry.compressed
      ? zlib.inflateSync(out, { maxOutputLength: maxEntryBytes })
      : Buffer.from(out)
  } catch {
    fail('INVALID_COMPRESSION', 'Invalid compressed resource ' + name, source)
  }
  if (out.length !== entry.size)
    fail(
      'INVALID_LENGTH',
      'Resource length differs from directory: ' + name,
      source,
    )
  return out
}
export function readEraArchive(
  bytes,
  { source = '<PAC>', maxEntryBytes = 64 * 1048576 } = {},
) {
  if (
    !Buffer.isBuffer(bytes) ||
    bytes.length < 92 ||
    bytes.subarray(0, 4).toString() !== 'LOD\0'
  ) {
    fail('INVALID_ARCHIVE', 'Expected a Heroes III LOD/PAC archive', source)
  }
  const entries = readArchiveDirectory(bytes, source, maxEntryBytes)
  return Object.freeze({
    source,
    sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
    names: Object.freeze([...entries.values()].map((entry) => entry.name)),
    extract(name) {
      return extractArchiveEntry(bytes, entries, name, source, maxEntryBytes)
    },
  })
}
function readCreatureCost(column) {
  return Object.freeze({
    wood: column(0),
    mercury: column(1),
    ore: column(2),
    sulfur: column(3),
    crystal: column(4),
    gems: column(5),
    gold: column(6),
  })
}
const signedColumns = new Set([7, 8, 10])
function readCreatureColumns(numbers) {
  const column = (position) => Number(numbers[position])
  const damage = Object.freeze({ min: column(15), max: column(16) })
  const advMapAmount = Object.freeze({ min: column(19), max: column(20) })
  const invalidRange =
    numbers.some(
      (value, position) => value < 0 && !signedColumns.has(position),
    ) ||
    damage.min > damage.max ||
    advMapAmount.min > advMapAmount.max
  return {
    invalidRange,
    cost: readCreatureCost(column),
    fightValue: column(7),
    aiValue: column(8),
    growth: column(9),
    hitPoints: column(11),
    speed: column(12),
    attack: column(13),
    defense: column(14),
    damage,
    shots: column(17),
    spells: column(18),
    advMapAmount,
  }
}
export function readCreatureTable(text, { source = 'Crtraits.txt' } = {}) {
  const rows = []
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    const cells = line.split('\t')
    if (
      cells.length < 23 ||
      !cells.slice(2, 23).every((value) => /^-?\d+$/.test(value.trim()))
    )
      continue
    const numbers = cells.slice(2, 23).map(Number)
    const location = source + ':' + (index + 1)
    if (numbers.some((value) => !Number.isSafeInteger(value)))
      fail('INVALID_STAT', 'Integer exceeds exact range', location)
    const { invalidRange, ...stats } = readCreatureColumns(numbers)
    rows.push(
      Object.freeze({
        eraId: rows.length,
        invalidRange,
        name: Object.freeze({
          singular: String(cells[0]),
          plural: String(cells[1]),
        }),
        ...stats,
        source: location,
      }),
    )
  }
  if (!rows.length)
    fail('EMPTY_CREATURE_TABLE', 'No creature statistic rows', source)
  return Object.freeze(rows)
}
export function creatureStats(row) {
  if (!row || !Number.isInteger(row.eraId))
    fail('UNRESOLVED_CREATURE', 'Missing ERA creature row')
  if (row.invalidRange)
    fail('INVALID_STAT', 'Invalid creature statistic range', row.source)
  return {
    name: structuredClone(row.name),
    cost: structuredClone(row.cost),
    fightValue: structuredClone(row.fightValue),
    aiValue: structuredClone(row.aiValue),
    growth: structuredClone(row.growth),
    hitPoints: structuredClone(row.hitPoints),
    speed: structuredClone(row.speed),
    attack: structuredClone(row.attack),
    defense: structuredClone(row.defense),
    damage: structuredClone(row.damage),
    advMapAmount: structuredClone(row.advMapAmount),
  }
}
export function sourceFingerprint(file) {
  return crypto
    .createHash('sha256')
    .update(filesystem.readFileSync(file))
    .digest('hex')
}
export { readCreatureAnimationTable } from './creature-animations.mjs'
