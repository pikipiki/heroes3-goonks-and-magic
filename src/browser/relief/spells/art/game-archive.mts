import type {
  ArchiveEntry,
  GameArchive,
  GameFiles,
} from './spell-art.types.mjs'

const FOLDER = '/home/web_user/.local/share/vcmi/Data/'
const ARCHIVES = ['H3ab_spr.lod', 'H3sprite.lod']
const COUNT_PLACE = 8
const HEADER_LENGTH = 92
const ENTRY_LENGTH = 32
const NAME_LENGTH = 16
const OFFSET_PLACE = 16
const SIZE_PLACE = 20
const PACKED_PLACE = 28
const ENTRY_LIMIT = 20_000
const FILE_ENDING = '.DEF'

function readBytes(
  files: GameFiles,
  path: string,
  position: number,
  length: number,
): Uint8Array {
  const bytes = new Uint8Array(length)
  const stream = files.open(path, 'r')

  files.read(stream, bytes, 0, length, position)
  files.close(stream)

  return bytes
}

function entryName(bytes: Uint8Array, start: number): string {
  const letters = bytes.subarray(start, start + NAME_LENGTH)
  const finish = letters.indexOf(0)
  const written = finish < 0 ? letters : letters.subarray(0, finish)

  return String.fromCharCode(...written).toUpperCase()
}

function readEntries(
  files: GameFiles,
  path: string,
): ReadonlyMap<string, ArchiveEntry> {
  const header = readBytes(files, path, 0, HEADER_LENGTH)
  const written = new DataView(header.buffer).getUint32(COUNT_PLACE, true)
  const count = Math.min(written, ENTRY_LIMIT)
  const table = readBytes(files, path, HEADER_LENGTH, count * ENTRY_LENGTH)
  const numbers = new DataView(table.buffer)
  const entries = new Map<string, ArchiveEntry>()

  for (let index = 0; index < count; index += 1) {
    const start = index * ENTRY_LENGTH
    const offset = numbers.getUint32(start + OFFSET_PLACE, true)
    const size = numbers.getUint32(start + SIZE_PLACE, true)
    const packed = numbers.getUint32(start + PACKED_PLACE, true)

    entries.set(entryName(table, start), { offset, size, packed })
  }

  return entries
}

export function openGameArchive(files: GameFiles): GameArchive {
  const known = new Map<string, ReadonlyMap<string, ArchiveEntry>>()

  function entriesOf(path: string): ReadonlyMap<string, ArchiveEntry> {
    const entries = known.get(path) ?? readEntries(files, path)

    known.set(path, entries)

    return entries
  }

  function find(name: string): Uint8Array | undefined {
    for (const archive of ARCHIVES) {
      const path = FOLDER + archive
      const entry = entriesOf(path).get(name + FILE_ENDING)

      if (entry) {
        return readBytes(files, path, entry.offset, entry.packed || entry.size)
      }
    }

    return undefined
  }

  return { find }
}
