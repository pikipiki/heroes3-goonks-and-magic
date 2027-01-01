import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'

import typescript from 'typescript'

const CHECKED_TREE = /^(?:src\/|scripts\/|tests\/|work\/browser-tests\/)/u

export function typedConsumers(
  root: string,
  targets: Iterable<string>,
): ReadonlyMap<string, ReadonlySet<string>> {
  const sources = new Map<string, string>()
  for (const target of targets) {
    sources.set(target.replace(/\.mts$/u, '.mjs'), target)
    sources.set(target, target)
  }

  if (sources.size === 0) {
    return new Map()
  }

  const filenames = Array.from(sources.keys(), (filename) => basename(filename))
  const tracked = execFileSync('git', ['ls-files', '-z', '*.mts', '*.tsx'], {
    cwd: root,
    encoding: 'utf8',
  }).split('\0')
  const consumers = new Map<string, ReadonlySet<string>>()
  for (const filename of tracked) {
    if (!CHECKED_TREE.test(filename)) {
      continue
    }

    const absolute = resolve(root, filename)
    const source = readFileSync(absolute, 'utf8')
    if (!filenames.some((name) => source.includes(name))) {
      continue
    }

    const dependencies = new Set<string>()
    const { importedFiles } = typescript.preProcessFile(source, true, true)
    for (const { fileName } of importedFiles) {
      if (!fileName.startsWith('./') && !fileName.startsWith('../')) {
        continue
      }

      const target = sources.get(resolve(dirname(absolute), fileName))
      if (target) {
        dependencies.add(target)
      }
    }

    if (dependencies.size > 0) {
      consumers.set(absolute, dependencies)
    }
  }

  return consumers
}

export function withConsumerDiagnostics(
  errors: ReadonlyMap<string, readonly string[]>,
  consumers: ReadonlyMap<string, ReadonlySet<string>>,
): ReadonlyMap<string, readonly string[]> {
  const combined = new Map(errors)
  for (const [filename, dependencies] of consumers) {
    const diagnostics = errors.get(filename)
    if (!diagnostics) {
      continue
    }

    for (const dependency of dependencies) {
      const existing = combined.get(dependency) ?? []
      combined.set(dependency, existing.concat(diagnostics))
    }
  }

  return combined
}

export function screeningGroups(
  offers: ReadonlyMap<string, string>,
  screening: boolean,
): ReadonlyMap<string, string>[] {
  if (!screening) {
    return [offers]
  }

  const callers = new Map<string, string>()
  const groups = [callers]
  for (const [target, draft] of offers) {
    const declaration = target.replace(/\.mts$/u, '.d.mts')
    if (existsSync(declaration)) {
      groups.push(new Map([[target, draft]]))
    } else {
      callers.set(target, draft)
    }
  }

  return groups
}
