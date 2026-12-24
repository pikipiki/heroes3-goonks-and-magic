import filesystem from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
export const CHUNK_SIZE = 4 * 1024 * 1024
const cache = new Map()
export function describeFile(file) {
  const stat = filesystem.statSync(file)
  const key = file + ':' + stat.size + ':' + stat.mtimeMs
  const cached = cache.get(key)
  if (cached !== undefined) return cached
  const descriptor = filesystem.openSync(file, 'r')
  const hash = crypto.createHash('sha256')
  const chunks = []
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
  const result = {
    size: stat.size,
    hash: hash.digest('hex'),
    chunks,
  }
  cache.set(key, result)
  return result
}
export function makeManifest(data, { includeBase = true } = {}) {
  const files = []
  const walk = (directory) => {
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
