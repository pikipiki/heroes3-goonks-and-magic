import filesystem from 'node:fs'
import path from 'node:path'

const assetTypes = new Set([
  '.avi',
  '.bik',
  '.bmp',
  '.def',
  '.h3m',
  '.json',
  '.md',
  '.msk',
  '.ogg',
  '.png',
  '.smk',
  '.txt',
  '.vcmp',
  '.wav',
])

export function listModAssets(source: string): string[] {
  const sources: string[] = []

  function visit(directory: string): void {
    for (const entry of filesystem.readdirSync(directory, {
      withFileTypes: true,
    })) {
      if (entry.name.startsWith('.')) continue

      const filename = path.join(directory, entry.name)
      if (entry.isDirectory()) {
        visit(filename)
        continue
      }

      if (!entry.isFile()) throw new Error('Unsupported mod entry: ' + filename)

      const extension = path.extname(entry.name).toLowerCase()
      if (extension === '.bak') continue

      if (!assetTypes.has(extension))
        throw new Error('Unsupported mod asset: ' + filename)

      sources.push(filename)
    }
  }

  if (!filesystem.lstatSync(source).isDirectory())
    throw new Error('Invalid mod source: ' + source)

  visit(source)

  return sources
}

export function copyModAssets(source: string, destination: string): void {
  const sources = listModAssets(source)
  const directories = new Set<string>()

  function prepareDirectory(directory: string): void {
    if (directories.has(directory)) return

    if (directory !== destination) prepareDirectory(path.dirname(directory))

    const existing = filesystem.lstatSync(directory, { throwIfNoEntry: false })
    if (existing && !existing.isDirectory())
      throw new Error('Invalid mod destination: ' + directory)

    filesystem.mkdirSync(directory, { recursive: true })
    directories.add(directory)
  }

  for (const filename of sources) {
    const target = path.join(destination, path.relative(source, filename))
    prepareDirectory(path.dirname(target))
    if (
      filesystem.lstatSync(target, { throwIfNoEntry: false })?.isSymbolicLink()
    ) {
      throw new Error('Linked mod destination: ' + target)
    }

    filesystem.copyFileSync(filename, target)
  }
}
