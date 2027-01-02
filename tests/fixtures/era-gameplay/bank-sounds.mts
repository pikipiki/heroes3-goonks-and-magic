import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import type {
  BankSound,
  BankSoundResolver,
  SoundArchive,
  SoundEntry,
  SoundOptions,
  SoundResolverOptions,
  SoundSource,
} from './bank-sounds.types.mts'

const HEADER_BYTES = 4
const ENTRY_BYTES = 48
const NAME_BYTES = 40
const SIZE_OFFSET = 44
const MAX_ENTRY_BYTES = 64 * 1048576
const WAVE_OFFSET = 8
const WAVE_HEADER_BYTES = 12
const PATH_SEPARATOR = /[\\/]/u

class ObjectBridgeError extends Error {
  constructor(
    code: string,
    message: string,
    details: Record<string, unknown> = {},
  ) {
    super(message)
    this.name = 'ObjectBridgeError'
    this.code = code
    this.details = details
  }

  declare readonly code: string
  declare readonly details: Record<string, unknown>
}

function digest(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex')
}

function directory(
  bytes: Buffer,
  source: string,
  limit: number,
): Map<string, SoundEntry> {
  const count = bytes.readUInt32LE(0)
  const boundary = HEADER_BYTES + count * ENTRY_BYTES
  if (boundary > bytes.length) {
    throw new ObjectBridgeError(
      'INVALID_SOUND_DIRECTORY',
      'SND directory exceeds archive',
      { source, count },
    )
  }
  const entries = new Map<string, SoundEntry>()
  for (let index = 0; index < count; index++) {
    const start = HEADER_BYTES + index * ENTRY_BYTES
    const [base] = bytes
      .subarray(start, start + NAME_BYTES)
      .toString('latin1')
      .split('\0')
    const name = base + '.wav'
    const offset = bytes.readUInt32LE(start + NAME_BYTES)
    const size = bytes.readUInt32LE(start + SIZE_OFFSET)
    const invalidName = !base || PATH_SEPARATOR.test(base)
    const outside = offset < boundary || offset + size > bytes.length
    const invalidBounds = outside || size > limit
    if (invalidName || invalidBounds) {
      throw new ObjectBridgeError(
        'INVALID_SOUND_ENTRY',
        'Invalid SND member bounds or filename',
        { source, index, name, offset, size },
      )
    }
    entries.set(name.toLowerCase(), { name, offset, size, index })
  }
  return entries
}

export function readEraSoundArchive(
  input: unknown,
  { source = '<SND>', maxEntryBytes = MAX_ENTRY_BYTES }: SoundOptions = {},
): SoundArchive {
  if (!Buffer.isBuffer(input) || input.length < HEADER_BYTES) {
    throw new ObjectBridgeError(
      'INVALID_SOUND_ARCHIVE',
      'Truncated SND header',
      { source },
    )
  }
  const bytes = input
  const entries = directory(bytes, source, maxEntryBytes)
  const sha256 = digest(bytes)
  const names = [...entries.values()].map((entry) => entry.name)

  function extract(name: string): Buffer {
    const entry = entries.get(name.toLowerCase())
    if (!entry) {
      throw new ObjectBridgeError('MISSING_SOUND', 'SND member not found', {
        source,
        name,
      })
    }
    return Buffer.from(bytes.subarray(entry.offset, entry.offset + entry.size))
  }
  return { source, sha256, names, extract }
}

function loadArchive(
  location: string,
  origin: SoundSource['origin'],
): SoundSource {
  const file = basename(location)
  const archive = readEraSoundArchive(readFileSync(location), { source: file })
  return { file, origin, archive }
}

function loadSounds(root: string, paths: string[]): SoundSource[] {
  const folder = join(root, 'Data')
  const files = readdirSync(folder)
    .filter((name) => name.toLowerCase().endsWith('.snd'))
    .sort()
  const sources = files.map((file) => loadArchive(join(folder, file), 'TUM'))
  const fallback = paths.map((file) => loadArchive(file, 'base'))
  return sources.concat(fallback)
}

function matchingSounds(sources: SoundSource[], name: string): SoundSource[] {
  const matches = sources.filter((entry) =>
    entry.archive.names.some(
      (member) => member.toLowerCase() === name.toLowerCase(),
    ),
  )
  const primary = matches.filter((entry) => entry.origin === 'TUM')
  return primary.length ? primary : matches
}

function resolveSound(matches: SoundSource[], name: string): BankSound {
  const [first] = matches
  if (!first) {
    throw new ObjectBridgeError(
      'MISSING_BANK_SOUND',
      'No original TUM SND member for declared bank sound',
      { name },
    )
  }
  const bytes = first.archive.extract(name)
  if (matches.some((entry) => !entry.archive.extract(name).equals(bytes))) {
    const archives = matches.map((entry) => entry.file)
    throw new ObjectBridgeError(
      'CONFLICTING_BANK_SOUND',
      'TUM SND archives disagree on declared bank sound',
      { name, archives },
    )
  }
  const riff =
    bytes.length >= WAVE_HEADER_BYTES &&
    bytes.subarray(0, HEADER_BYTES).toString() === 'RIFF'
  if (
    !riff ||
    bytes.subarray(WAVE_OFFSET, WAVE_HEADER_BYTES).toString() !== 'WAVE'
  ) {
    throw new ObjectBridgeError(
      'INVALID_BANK_WAVE',
      'Selected bank sound is not a RIFF/WAVE payload',
      { name },
    )
  }
  const archive = first.file
  const archiveSha256 = first.archive.sha256
  const sha256 = digest(bytes)
  return { bytes, archive, archiveSha256, sha256 }
}

export function createEraBankSoundResolver(
  root: string,
  { baseSoundArchivePaths = [] }: SoundResolverOptions = {},
): BankSoundResolver {
  let sources: SoundSource[] | undefined
  return (name: unknown): BankSound => {
    const nonempty = typeof name === 'string' && name.length > 0
    const flat = nonempty && !PATH_SEPARATOR.test(name)
    if (!flat || !name.toLowerCase().endsWith('.wav')) {
      throw new ObjectBridgeError(
        'INVALID_BANK_SOUND',
        'Expected original flat WAV resource name',
        { name },
      )
    }
    sources ??= loadSounds(root, baseSoundArchivePaths)
    return resolveSound(matchingSounds(sources, name), name)
  }
}
