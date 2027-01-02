import crypto from 'node:crypto'
import path from 'node:path'

export interface AssetChunk {
  offset: number
  size: number
  hash?: string | undefined
  url?: string | undefined
  packOffset?: number | undefined
  packSize?: number | undefined
}

export interface AssetFile {
  path: string
  size: number
  hash?: string | undefined
  url?: string | undefined
  chunks: AssetChunk[]
}

export interface PackOptions {
  limit?: number
  maxSize?: number
  include?: (file: AssetFile) => boolean
}

function contentKey(file: AssetFile): string | null {
  return file.hash
    ? file.hash + ':' + file.size + ':' + path.extname(file.path).toLowerCase()
    : null
}

export function deduplicateAssetURLs(files: AssetFile[]): {
  filesShared: number
  bytesShared: number
} {
  const seen = new Map<string, AssetFile>()
  let filesShared = 0
  let bytesShared = 0
  for (const file of files) {
    const key = contentKey(file)
    if (!key || !file.url) continue

    const first = seen.get(key)
    if (first) {
      file.url = first.url
      filesShared++
      bytesShared += file.size
    } else seen.set(key, file)
  }

  return { filesShared, bytesShared }
}

export function packSmallAssets(
  files: AssetFile[],
  readFile: (file: AssetFile) => Uint8Array,
  writePack: (url: string, bytes: Buffer<ArrayBuffer>) => void,
  {
    limit = 65536,
    maxSize = 2 * 1048576,
    include = (file: AssetFile) => file.path.startsWith('Mods/'),
  }: PackOptions = {},
): number {
  let group: AssetFile[] = []
  let size = 0
  let packs = 0

  const flush = (): void => {
    if (!group.length) return

    const seen = new Map<string, { offset: number }>()
    const members: [AssetFile, number][] = []
    const parts: Uint8Array[] = []
    let offset = 0
    for (const file of group) {
      const key = contentKey(file)
      const first = key && seen.get(key)
      if (first) {
        members.push([file, first.offset])
        continue
      }

      if (key) seen.set(key, { offset })

      parts.push(readFile(file))
      members.push([file, offset])
      offset += file.size
    }

    const bytes = Buffer.concat(parts)
    const hash = crypto.createHash('sha256').update(bytes).digest('hex')
    const url = './assets/packs/' + hash + '.bin'
    writePack(url, bytes)
    for (const [file, packOffset] of members)
      file.chunks = [
        {
          ...file.chunks[0],
          offset: 0,
          size: file.size,
          url,
          packOffset,
          packSize: bytes.length,
        },
      ]

    group = []
    size = 0
    packs++
  }

  for (const file of files) {
    if (
      !include(file) ||
      !file.size ||
      file.size > limit ||
      file.chunks.length !== 1
    )
      continue

    if (size + file.size > maxSize) flush()

    group.push(file)
    size += file.size
  }

  flush()

  return packs
}
