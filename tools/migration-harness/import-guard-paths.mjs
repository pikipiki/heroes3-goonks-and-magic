import { posix } from 'node:path'

const sourceExtension = /\.(?:[cm]?js|jsx|[cm]?ts|tsx)$/u
const unsafeSegment = new Set([
  '.git',
  'node_modules',
  '__proto__',
  'constructor',
  'prototype',
])
const forbiddenModules = new Set([
  'module',
  'vm',
  'child_process',
  'worker_threads',
  'cluster',
  'inspector',
  'repl',
])
const replacements = new Map([
  ['.js', ['.ts', '.tsx']],
  ['.mjs', ['.mts']],
  ['.cjs', ['.cts']],
  ['.jsx', ['.tsx']],
])
const extensions = [
  '.js',
  '.mjs',
  '.cjs',
  '.jsx',
  '.ts',
  '.mts',
  '.cts',
  '.tsx',
  '.json',
]

export function reject(message) {
  throw new Error(message)
}

export function repositoryPath(value, sourceOnly = false) {
  if (
    typeof value !== 'string' ||
    value.length > 512 ||
    !/^[A-Za-z0-9._/-]+$/u.test(value)
  )
    reject('invalid repository path')
  if (
    value
      .split('/')
      .some(
        (part) =>
          !part ||
          part === '.' ||
          part === '..' ||
          part.endsWith('.') ||
          unsafeSegment.has(part.toLowerCase()),
      )
  )
    reject('invalid repository path segment')
  if (sourceOnly && !sourceExtension.test(value))
    reject('unsupported source extension')
  return value
}

function relativeTarget(file, specifier, tracked) {
  const segments = specifier.split('/')
  const leads =
    segments[0] === '.' ? 1 : segments.findIndex((part) => part !== '..')
  if (
    leads < 0 ||
    segments.slice(leads).some((part) => part === '.' || part === '..')
  )
    reject('noncanonical relative module')
  const target = posix.normalize(posix.join(posix.dirname(file), specifier))
  repositoryPath(target)
  const extension = posix.extname(target)
  const possible = [target]
  if (replacements.has(extension)) {
    possible.push(
      ...replacements
        .get(extension)
        .map((suffix) => target.slice(0, -extension.length) + suffix),
    )
  } else if (!extension) {
    possible.push(...extensions.map((suffix) => target + suffix))
    possible.push(
      ...extensions.map((suffix) => posix.join(target, 'index' + suffix)),
    )
  }
  const matches = possible.filter((path) => tracked.has(path))
  if (matches.length !== 1) reject('unknown or ambiguous relative module')
  return matches[0]
}

function bareTarget(specifier, builtinNames) {
  const name = specifier.startsWith('node:') ? specifier.slice(5) : specifier
  if (forbiddenModules.has(name.split('/')[0]))
    reject('forbidden loader module')
  if (specifier.startsWith('node:')) {
    if (!builtinNames.has(name)) reject('unknown built-in module')
    return specifier
  }
  if (
    !/^(?:@[A-Za-z0-9_-][A-Za-z0-9._-]*\/)?[A-Za-z0-9_][A-Za-z0-9._-]*(?:\/[A-Za-z0-9_][A-Za-z0-9._-]*)*$/u.test(
      specifier,
    )
  )
    reject('unsupported bare module')
  if (name.split('/').some((part) => unsafeSegment.has(part.toLowerCase())))
    reject('unsafe bare module segment')
  return specifier
}

export function moduleTarget(file, specifier, tracked, builtinNames) {
  if (
    typeof specifier !== 'string' ||
    !specifier ||
    specifier.length > 512 ||
    /[\\%?#\s\u0000-\u001f]/u.test(specifier)
  )
    reject('invalid module specifier')
  if (specifier.startsWith('./') || specifier.startsWith('../')) {
    if (
      !/^[A-Za-z0-9._/-]+$/u.test(specifier) ||
      specifier
        .split('/')
        .some((part) => !part || unsafeSegment.has(part.toLowerCase()))
    )
      reject('invalid relative module')
    return relativeTarget(file, specifier, tracked)
  }
  return bareTarget(specifier, builtinNames)
}
