import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import filesystem from 'node:fs'
import path from 'node:path'
import type { AssetChunk, AssetFile } from './asset-packs.mjs'
import { CHUNK_SIZE } from './assets.mjs'

const largestOpenCount = 16

interface OpenFiles {
  open(file: string): number
  closeAll(): void
}

interface Verification {
  readonly root: string
  readonly buffer: Buffer
  readonly descriptors: OpenFiles
  readonly transports: Map<string, number>
  readonly directFiles: Map<string, string>
}

export interface TransportSummary {
  files: number
  logicalBytes: number
  transportURLs: number
  transportBytes: number
}

function createOpenFiles(): OpenFiles {
  const descriptors = new Map<string, number>()

  const closeOldest = () => {
    for (const [file, descriptor] of descriptors) {
      filesystem.closeSync(descriptor)
      descriptors.delete(file)

      return
    }
  }

  return {
    open(file) {
      const known = descriptors.get(file)
      if (known !== undefined) {
        descriptors.delete(file)
        descriptors.set(file, known)

        return known
      }

      if (descriptors.size >= largestOpenCount) closeOldest()

      const descriptor = filesystem.openSync(file, 'r')
      descriptors.set(file, descriptor)

      return descriptor
    },
    closeAll() {
      for (const descriptor of descriptors.values())
        filesystem.closeSync(descriptor)
    },
  }
}

const digest = (bytes: Buffer) =>
  crypto.createHash('sha256').update(bytes).digest('hex')

function targetOf(root: string, url: string, refusal: string): string {
  const target = path.resolve(root, decodeURIComponent(url))
  assert(target.startsWith(root + path.sep), refusal)

  return target
}

function readChunk(
  { root, buffer, descriptors, transports }: Verification,
  file: AssetFile,
  chunk: AssetChunk,
): Buffer {
  const { size } = chunk
  const url = String(chunk.url || file.url)
  const target = targetOf(root, url, 'Asset escapes site root')
  const start = chunk.packOffset ?? (chunk.url ? 0 : chunk.offset)
  const expected = chunk.packSize || (chunk.url ? size : file.size)
  const descriptor = descriptors.open(target)
  assert(
    Number.isSafeInteger(start) && start >= 0 && start + size <= expected,
    'Invalid transport offset: ' + file.path,
  )
  assert.equal(
    filesystem.fstatSync(descriptor).size,
    expected,
    'Transport size mismatch: ' + url,
  )
  transports.set(url, expected)
  let read = 0
  while (read < size) {
    const count = filesystem.readSync(
      descriptor,
      buffer,
      read,
      size - read,
      start + read,
    )
    assert(count > 0, 'Truncated asset: ' + url)
    read += count
  }

  return buffer.subarray(0, read)
}

function verifyNativeFile(verification: Verification, file: AssetFile): number {
  const full = crypto.createHash('sha256')
  let position = 0
  for (const chunk of file.chunks) {
    const { offset, size, hash } = chunk
    assert.equal(offset, position, 'Non-contiguous native file: ' + file.path)
    assert(
      Number.isSafeInteger(size) && size > 0 && size <= CHUNK_SIZE,
      'Invalid chunk: ' + file.path,
    )
    const part = readChunk(verification, file, chunk)
    assert.equal(digest(part), hash, 'Native chunk changed: ' + file.path)
    full.update(part)
    position += part.length
  }

  assert.equal(position, file.size, 'Native file length changed: ' + file.path)
  assert.equal(
    full.digest('hex'),
    file.hash,
    'Native file changed: ' + file.path,
  )

  return position
}

function verifyDirectFile(
  { root, buffer, descriptors }: Verification,
  url: string,
  file: AssetFile,
): void {
  const target = targetOf(root, url, 'Direct asset escapes site root')
  const descriptor = descriptors.open(target)
  const hash = crypto.createHash('sha256')
  assert.equal(
    filesystem.fstatSync(descriptor).size,
    file.size,
    'Direct asset size mismatch: ' + file.path,
  )
  let position = 0
  while (position < file.size) {
    const length = Math.min(buffer.length, file.size - position)
    const count = filesystem.readSync(descriptor, buffer, 0, length, position)
    assert(count > 0, 'Truncated direct asset')
    hash.update(buffer.subarray(0, count))
    position += count
  }

  assert.equal(
    hash.digest('hex'),
    file.hash,
    'Direct asset changed: ' + file.path,
  )
}

function verifyDirectAddress(
  verification: Verification,
  file: AssetFile,
): void {
  const { url, chunks } = file
  if (!url) return

  const { directFiles } = verification
  const key = file.hash + ':' + file.size
  const known = directFiles.get(url)
  if (known !== undefined) {
    assert.equal(known, key, 'Conflicting direct asset alias: ' + file.path)

    return
  }

  const alreadyRead = chunks.length > 0 && chunks.every((chunk) => !chunk.url)
  if (!alreadyRead) verifyDirectFile(verification, url, file)

  directFiles.set(url, key)
}

export function verifyAssetTransports(
  site: string,
  files: readonly AssetFile[],
): TransportSummary {
  const verification: Verification = {
    root: path.resolve(site),
    buffer: Buffer.allocUnsafe(CHUNK_SIZE),
    descriptors: createOpenFiles(),
    transports: new Map(),
    directFiles: new Map(),
  }
  let logicalBytes = 0
  try {
    for (const file of files) {
      logicalBytes += verifyNativeFile(verification, file)
      verifyDirectAddress(verification, file)
    }
  } finally {
    verification.descriptors.closeAll()
  }

  const sizes = [...verification.transports.values()]

  return {
    files: files.length,
    logicalBytes,
    transportURLs: sizes.length,
    transportBytes: sizes.reduce((sum, size) => sum + size, 0),
  }
}
