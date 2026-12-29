import { basename, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)))
const DEPENDENCY_DIRECTORY = '/node_modules/'
const QUOTED_LOCAL_PATH =
  /(["'])(\/(?:Users|private|var|tmp|home)\/[^"'\r\n]+)\1/gu

function portablePath(_match: string, quote: string, path: string): string {
  const dependency = path.lastIndexOf(DEPENDENCY_DIRECTORY)
  if (dependency < 0) {
    return quote + '<local>/' + basename(path) + quote
  }

  return quote + path.slice(dependency + DEPENDENCY_DIRECTORY.length) + quote
}

export function portableTypeDiagnostic(text: string): string {
  const relative = text.replaceAll(ROOT + '/', './')

  return relative.replace(QUOTED_LOCAL_PATH, portablePath)
}
