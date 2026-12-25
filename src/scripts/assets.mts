import filesystem from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

export const CHUNK_SIZE = 4 * 1024 * 1024

export interface AssetChunk {
  offset: number
  size: number
  hash: string
}

export interface FileDescription {
  size: number
  hash: string
  chunks: AssetChunk[]
}

export interface AssetFile extends FileDescription {
  path: string
  url: string
}

export interface AssetManifest {
  version: number
  requiresImport: boolean
  files: AssetFile[]
}

const cache = new Map<string, FileDescription>()

export function describeFile(file: string): FileDescription {
  const stat = filesystem.statSync(file)
  const key = file + ':' + stat.size + ':' + stat.mtimeMs
  const cached = cache.get(key)
  if (cached !== undefined) return cached

  const descriptor = filesystem.openSync(file, 'r')
  const hash = crypto.createHash('sha256')
  const chunks: AssetChunk[] = []
  try {
    for (let offset = 0; offset < stat.size; offset += CHUNK_SIZE) {
      const buffer = Buffer.alloc(Math.min(CHUNK_SIZE, stat.size - offset))
      filesystem.readSync(descriptor, buffer, 0, buffer.length, offset)
      hash.update(buffer)
      chunks.push({
        offset,
        size: buffer.length,
        hash: crypto.createHash('sha256').update(buffer).digest('hex'),
      })
    }
  } finally {
    filesystem.closeSync(descriptor)
  }

  const result: FileDescription = {
    size: stat.size,
    hash: hash.digest('hex'),
    chunks,
  }
  cache.set(key, result)

  return result
}

export function makeManifest(
  data: string,
  { includeBase = true }: { includeBase?: boolean } = {},
): AssetManifest {
  const files: AssetFile[] = []

  const walk = (directory: string): void => {
    const joined = path.join(data, directory)
    if (!filesystem.existsSync(joined)) return

    const entries = filesystem
      .readdirSync(joined, { withFileTypes: true })
      .sort((first, second) => first.name.localeCompare(second.name))
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue

      const relative = directory + '/' + entry.name
      if (entry.isDirectory()) walk(relative)
      else if (entry.isFile()) {
        const meta = describeFile(path.join(data, relative))
        files.push({
          path: relative,
          ...meta,
          url:
            '/assets/data/' +
            meta.hash +
            '/' +
            relative.split('/').map(encodeURIComponent).join('/'),
        })
      }
    }
  }

  const directories = includeBase
    ? ['Data', 'Maps', 'Mp3', 'Mods']
    : ['Maps', 'Mods']
  for (const directory of directories) walk(directory)

  return { version: 1, requiresImport: false, files }
}
