import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { collectVariables, concealments } from './dom-concealment.mjs'
import {
  collectScriptVariables,
  scriptConcealments,
} from './script-concealment.mjs'

export const exceptionsPath = 'tests/quality/concealment-exceptions.json'

const identity = ({ file, scope, declaration }) =>
  JSON.stringify([file, scope, declaration])

export function reviewConcealments(findings, exceptions, previous) {
  const allowed = new Set(exceptions.map(identity))
  const known = previous && new Set(previous.map(identity))
  const remaining = new Set(findings.map(identity))
  const seen = new Set()
  const problems = findings
    .filter((finding) => {
      const key = identity(finding)
      const repeated = seen.has(key)
      seen.add(key)
      return repeated || !allowed.has(key)
    })
    .map(
      ({ file, line, scope, declaration }) =>
        `${file}:${line} ${scope} conceals UI with ${declaration}. Remove it at its source.`,
    )
  for (const exception of exceptions) {
    const { file, scope, declaration, reason } = exception
    const label = `${file} ${scope} ${declaration}`
    if (!reason?.trim()) problems.push(`${label}: explain this exception.`)
    if (!remaining.has(identity(exception)))
      problems.push(`${label}: remove this unused exception.`)
    if (known && !known.has(identity(exception)))
      problems.push(`${label}: the exception list may only shrink.`)
  }
  return problems
}

const scriptScanner = 'tests/quality/script-concealment.mjs'

function readPreviousExceptions(git, base, exceptions) {
  const existed = (path) => git(['ls-tree', '--name-only', base, '--', path])
  if (!existed(exceptionsPath)) return null
  const previous = JSON.parse(git(['show', `${base}:${exceptionsPath}`]))
  return existed(scriptScanner)
    ? previous
    : [...previous, ...exceptions.filter(({ file }) => !file.endsWith('.css'))]
}

const sourcePatterns = ['css', '[cm]js', 'js', 'jsx', '[cm]ts', 'ts', 'tsx']
  .flatMap((extension) => [`src/**/*.${extension}`, `web/**/*.${extension}`])
  .map((pattern) => `:(glob)${pattern}`)

function inspectSources(sources) {
  const variables = new Map()
  for (const { file, text } of sources)
    if (file.endsWith('.css')) collectVariables(text, variables)
    else collectScriptVariables(text, file, variables)
  return sources.flatMap(({ file, text }) =>
    (file.endsWith('.css') ? concealments : scriptConcealments)(
      text,
      file,
      variables,
    ),
  )
}

export function inspectConcealments(root, requestedBase = '') {
  const base = /^0*$/u.test(requestedBase) ? 'HEAD' : requestedBase
  if (base !== 'HEAD' && !/^[a-f\d]{40}$/u.test(base))
    throw new Error('QUALITY_BASE requires a full commit hash.')
  const git = (args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8' })
  const read = (file) => readFileSync(join(root, file), 'utf8')
  const files = git(['ls-files', '-z', '--', ...sourcePatterns])
    .split('\0')
    .filter(Boolean)
  const exceptions = JSON.parse(read(exceptionsPath))
  return reviewConcealments(
    inspectSources(files.map((file) => ({ file, text: read(file) }))),
    exceptions,
    readPreviousExceptions(git, base, exceptions),
  )
}
