import '../../tests/quality/hosting-measurement.mts'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const MODULES = [
  'hosted-game-location.mjs',
  'hosting-retry-state.mjs',
  'hosting-startup-gate.mjs',
]
const SHA256 = /^[a-f0-9]{64}$/u
const SEPARATOR = '  '

export async function publishedDigests(
  folder: string,
): Promise<Map<string, string>> {
  const manifest = await readFile(
    resolve(folder, 'published-sources.txt'),
    'utf8',
  )
  const digests = new Map<string, string>()
  for (const line of manifest.trim().split('\n')) {
    const [checksum, filename, ...extra] = line.split(SEPARATOR)
    const valid = checksum !== undefined && SHA256.test(checksum)
    if (!valid || !filename) {
      throw new Error('Invalid published source')
    }

    if (extra.length || digests.has(filename)) {
      throw new Error('Ambiguous published source: ' + filename)
    }
    digests.set(filename, checksum)
  }

  return digests
}

export async function hostingImports(
  folder: string,
  digests: ReadonlyMap<string, string>,
): Promise<Map<string, Buffer>> {
  const imports = new Map<string, Buffer>()
  if (!MODULES.some((name) => digests.has(name))) {
    return imports
  }

  for (const name of MODULES) {
    const checksum = digests.get(name)
    if (!checksum) {
      throw new Error('Missing published module: ' + name)
    }

    const bytes = await readFile(resolve(folder, name))
    const actual = createHash('sha256').update(bytes).digest('hex')
    if (actual !== checksum) {
      throw new Error('Changed published module: ' + name)
    }
    imports.set('/' + name, bytes)
  }

  return imports
}
