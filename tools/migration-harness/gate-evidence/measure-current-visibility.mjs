import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { relative, resolve } from 'node:path'
import { additionalHiddenDeclarations } from '../../../tests/quality/dom-visibility.mjs'
import { git, lintable, repository } from '../../../tests/quality/git-quality.mjs'
import { policyDigest } from './gate-evidence-common.mjs'
import { occurrenceId, validateDiagnosticInventory } from './lifecycle-occurrence-binding.mjs'

const [expected, output] = process.argv.slice(2)
assert.match(expected, /^[a-f0-9]{40}$/)
assert.equal(git(['rev-parse', 'HEAD~2']).trim(), expected)
const scope = ['src', 'web', 'tests/quality']
assert.equal(git(['diff', '--name-only', expected, 'HEAD', '--', ...scope]), '')
assert.equal(git(['diff', '--name-only', 'HEAD', '--', ...scope]), '')
const requireQuality = createRequire(new URL('../../../tests/quality/package.json', import.meta.url))
const { ESLint } = requireQuality('eslint')
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const suppressionPath = 'tests/quality/eslint-suppressions.json'
const baselineBytes = await readFile(resolve(repository, suppressionPath))
const tracked = git(['ls-files', '-z', '--', 'src', 'web']).split('\0').filter(Boolean)
const declared = new Map()
const relevant = (ruleId) => typeof ruleId === 'string' && ruleId.startsWith('goonk/no-hidden-')
const key = (path, ruleId) => path + '\0' + ruleId

for (const [path, rules] of Object.entries(JSON.parse(baselineBytes))) {
  if (!tracked.includes(path)) continue
  for (const [ruleId, count] of Object.entries(rules)) {
    if (relevant(ruleId)) declared.set(key(path, ruleId), count.count)
  }
}

function identity(path, sourceSha256, message) {
  const occurrence = {
    path,
    ruleId: message.ruleId,
    sourceSha256,
    line: message.line,
    column: message.column,
    endLine: message.endLine ?? null,
    endColumn: message.endColumn ?? null,
    messageId: message.messageId ?? null,
    nodeType: message.nodeType ?? null,
  }
  return { id: occurrenceId(expected, occurrence), ...occurrence }
}

function excerpt(lines, message) {
  const firstLine = lines[message.line - 1]
  const end = message.endLine === message.line ? message.endColumn - 1 : firstLine.length
  return firstLine.slice(message.column - 1, end).slice(0, 200)
}

const eslint = new ESLint({
  cwd: repository,
  overrideConfigFile: resolve(repository, 'tests/quality/eslint.config.mjs'),
})
const measured = await eslint.lintFiles(tracked.filter((path) => lintable.test(path)))
const pairs = new Map()
const occurrences = []
const review = []
for (const result of measured) {
  assert.equal(result.fatalErrorCount, 0, result.filePath)
  const diagnostics = [...result.messages, ...result.suppressedMessages].filter(({ ruleId }) => relevant(ruleId))
  if (!diagnostics.length) continue
  const path = relative(repository, result.filePath)
  const bytes = await readFile(result.filePath)
  const sourceSha256 = hash(bytes)
  const lines = bytes.toString('utf8').split(/\r?\n/)
  for (const diagnostic of diagnostics) {
    const row = identity(path, sourceSha256, diagnostic)
    occurrences.push(row)
    const group = key(path, row.ruleId)
    pairs.set(group, (pairs.get(group) ?? 0) + 1)
    review.push({ id: row.id, control: excerpt(lines, diagnostic) })
  }
}
assert.deepEqual(pairs, declared)
const inventory = {
  version: 1,
  baselineSha: expected,
  suppressionManifestSha256: hash(baselineBytes),
  pairs: [...pairs.entries()].sort().map(([group, count]) => {
    const [path, ruleId] = group.split('\0')
    return { path, ruleId, count }
  }),
  occurrences,
}
const pinnedInventorySha256 = policyDigest(inventory)
const summary = validateDiagnosticInventory({ inventory, pinnedInventorySha256 })
const css = []
for (const path of tracked.filter((file) => file.endsWith('.css'))) {
  const raw = await readFile(resolve(repository, path))
  const declarations = additionalHiddenDeclarations('', raw.toString('utf8'), path)
  if (declarations.length) css.push({ path, sourceSha256: hash(raw), declarations })
}
const result = {
  revision: expected,
  qualified: false,
  inventory,
  summary,
  review,
  css,
  stylesheetOccurrences: css.reduce((total, file) => total + file.declarations.length, 0),
}
assert.equal(git(['rev-parse', 'HEAD~2']).trim(), expected)
assert.equal(git(['diff', '--name-only', 'HEAD', '--', ...scope]), '')
await writeFile(output, JSON.stringify(result, null, 2) + '\n')
console.log(summary, 'CSS declarations', result.stylesheetOccurrences)
