import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync, writeFileSync } from 'node:fs'

import { parse } from '@babel/parser'
import { z } from 'zod'
import { analyzeComments } from './check-comments.mjs'

import type { ParserPlugin } from '@babel/parser'

const REGISTRY = 'docs/typescript-migration/inventory-current.json'
const DECISION_INDEX =
  'docs/typescript-migration/lots/comment-decision-index.md'
const ADR_FOLDER = 'docs/adr/'
const FILE_FINGERPRINT = z.object({
  file: z.string(),
  fingerprint: z.string().regex(/^[0-9a-f]{64}$/u),
})
const CLEANUP = FILE_FINGERPRINT.extend({
  category: z.enum(['Tautology', 'Stale']),
})
const DECISION = FILE_FINGERPRINT.extend({
  category: z.literal('Decision Record'),
  adr: z.string().regex(/^\d{4}-[a-z0-9-]+$/u),
  symbol: z.string().min(1),
})
const SCHEMA = z.array(z.discriminatedUnion('category', [CLEANUP, DECISION]))
const SHORT_FINGERPRINT_LENGTH = 12
const REGISTRY_ENTRY = z.record(z.string(), z.object({ role: z.string() }))
const ACTIVE_ROLES = new Set([
  'active_source',
  'active_tool',
  'active_test',
  'design_prototype',
])
const COMMENT = z.object({
  fingerprint: z.string(),
  protection: z.string().nullable(),
  start: z.int().nonnegative(),
  end: z.int().nonnegative(),
})
const COMMENTS = z.object({ comments: z.array(COMMENT) })
const LOCATIONS = new Set([
  'comments',
  'start',
  'end',
  'loc',
  'range',
  'parenStart',
  'trailingComma',
])

function readJson(file: string): unknown {
  return JSON.parse(readFileSync(file, 'utf8'))
}

function eligibleFiles(): Set<string> {
  const report: unknown = JSON.parse(
    execFileSync(
      process.execPath,
      ['tests/quality/scope-reconcile.mjs', '--javascript-scope'],
      { encoding: 'utf8' },
    ),
  )
  const scopes = z.record(z.string(), z.array(z.string())).parse(report)
  const selected = new Set<string>()
  for (const role of ACTIVE_ROLES) {
    for (const file of scopes[role] ?? []) {
      selected.add(file)
    }
  }

  for (const [file, entry] of Object.entries(
    REGISTRY_ENTRY.parse(readJson(REGISTRY)),
  )) {
    if (ACTIVE_ROLES.has(entry.role)) {
      selected.add(file)
    }
  }

  const held = [
    ...(scopes['historical_evidence'] ?? []),
    ...(scopes['generated_reproducible'] ?? []),
    ...(scopes['third_party'] ?? []),
  ]
  for (const file of held) {
    selected.delete(file)
  }

  return selected
}

function syntaxTree(source: string, file: string): string {
  const plugins: ParserPlugin[] = /\.[cm]?tsx?$/u.test(file)
    ? ['typescript']
    : []
  if (/\.[jt]sx$/u.test(file)) {
    plugins.push('jsx')
  }

  const tree = parse(source, {
    sourceType: 'unambiguous',
    attachComment: false,
    plugins,
  })

  const canonical = JSON.stringify(tree, (key, value: unknown) =>
    LOCATIONS.has(key) ? undefined : value,
  )

  return createHash('sha256').update(canonical).digest('hex')
}

function stripComment(
  source: string,
  comment: z.infer<typeof COMMENT>,
): string {
  const { start, end } = comment
  const beginning = source.lastIndexOf('\n', start - 1) + 1
  const newline = source.indexOf('\n', end)
  const after = newline < 0 ? source.length : newline + 1
  const prefix = source.slice(beginning, start)
  const suffix = source.slice(end, after)
  if (!prefix.trim() && !suffix.trim()) {
    return source.slice(0, beginning) + source.slice(after)
  }

  const text = source.slice(start, end)
  const endsLine = !suffix.trim() && !text.includes('\n')
  if (endsLine) {
    const before = source.slice(0, start).replace(/[ \t]+$/u, '')
    const lineEnding = suffix.replace(/^[ \t]+/u, '')

    return before + lineEnding + source.slice(after)
  }

  const whitespace = text.replace(/[^\r\n]/gu, ' ')

  return source.slice(0, start) + whitespace + source.slice(end)
}

function prepare(
  source: string,
  file: string,
  selected: ReadonlySet<string>,
): string {
  const report: unknown = analyzeComments(source, file)
  const { comments } = COMMENTS.parse(report)
  const matches = comments.filter((comment) =>
    selected.has(comment.fingerprint),
  )
  assert.equal(
    matches.length,
    selected.size,
    'Missing or repeated fingerprints in ' + file,
  )
  assert(
    matches.every((comment) => !comment.protection),
    'Protected comment in ' + file,
  )
  const ordered = matches.sort((first, second) => second.start - first.start)
  let result = source
  for (const comment of ordered) {
    result = stripComment(result, comment)
  }

  assert.equal(
    syntaxTree(result, file),
    syntaxTree(source, file),
    'Executable AST changed in ' + file,
  )

  return result
}

function assertIndexedDecision(decision: z.infer<typeof DECISION>): void {
  const { adr, file, fingerprint, symbol } = decision
  const title = `## [${adr}](../../adr/${adr}.md)`
  const source = readFileSync(DECISION_INDEX, 'utf8')
  const sections = source.split(/\n(?=## )/u)
  const current = sections.find((section) => section.startsWith(title + '\n'))
  assert(current, 'Missing ADR section in the decision index: ' + adr)
  const recordPrefix = `| \`${file}\` · ${symbol} |`
  const shortFingerprint = fingerprint.slice(0, SHORT_FINGERPRINT_LENGTH)
  const expected = `\`${shortFingerprint}\``
  const rows = current.split('\n')
  const matches = rows.filter((entry) => {
    const sameDecision = entry.startsWith(recordPrefix)
    return sameDecision && entry.includes(expected)
  })
  assert.equal(matches.length, 1, 'Decision not uniquely indexed: ' + file)
  const adrFile = ADR_FOLDER + adr + '.md'
  assert(lstatSync(adrFile).isFile(), 'Missing ADR: ' + adrFile)
}

const [, , reviewFile, mode] = process.argv
if (!reviewFile || (mode !== undefined && mode !== '--apply')) {
  throw new Error('Usage: remove-reviewed-comments.mts REVIEW.json [--apply]')
}

const active = eligibleFiles()
const review = SCHEMA.parse(readJson(reviewFile))
const corrections = new Map<string, Set<string>>()
for (const entry of review) {
  if (entry.category === 'Decision Record') {
    assertIndexedDecision(entry)
  }

  const { file, fingerprint } = entry
  const selected = corrections.get(file) ?? new Set<string>()
  assert(!selected.has(fingerprint), 'Review fingerprint repeats: ' + file)
  selected.add(fingerprint)
  corrections.set(file, selected)
}

const prepared = new Map<string, string>()
for (const [file, selected] of corrections) {
  assert(
    active.has(file) && lstatSync(file).isFile(),
    'File outside active scope: ' + file,
  )
  const original = readFileSync(file, 'utf8')
  prepared.set(file, prepare(original, file, selected))
}

if (mode === '--apply') {
  for (const [file, revised] of prepared) {
    writeFileSync(file, revised)
  }
}

console.log(
  `${review.length} commentaires vérifiés, ${prepared.size} fichiers, mode ${mode ?? 'aperçu'}.`,
)
