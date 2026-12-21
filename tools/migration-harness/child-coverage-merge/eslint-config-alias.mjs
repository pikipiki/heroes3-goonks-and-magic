// ESLint imports its already bound configuration with a cache-busting mtime query.
// Never accept this alias for a coverage target, dependency or unknown fixture.
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

export function ignoredConfigAlias(url, isBoundIgnoredConfig) {
  const match = /^(file:\/\/[^?#]+)\?mtime=[0-9]+$/u.exec(url)
  if (!match) return null
  const base = match[1]
  const path = fileURLToPath(base)
  if (resolve(path)!==path || pathToFileURL(path).href!==base) return null
  return isBoundIgnoredConfig(base) ? base : null
}
