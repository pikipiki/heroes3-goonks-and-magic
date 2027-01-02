import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import typescript from 'typescript'
import type { Node } from 'typescript'

const ORIGINAL =
  '55cf4a915023323d3aeff01c25cbeb26d811b0dc74c91c3905952db3823f0657'
const CANDIDATE =
  'f00d759fd53050e595d9fca541f44c9a26a5c1a05468f312a6bb1860a197d062'
const ASSERTION_SITES = 16
const SCRIPT = 'work/browser-tests/qualify-commander-states.mts'
const FIXTURE = 'tests/quality/fixtures/commander-55cf4a91.txt'
const ASSERTION = /^(await expect\b|assert\.)/u

function instrument(source: string): string {
  const parsed = typescript.createSourceFile(
    SCRIPT,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const offsets: number[] = []
  const labels: string[] = []

  function inspect(node: Node): void {
    if (
      typescript.isExpressionStatement(node) &&
      ASSERTION.test(node.getText(parsed))
    ) {
      if (
        !typescript.isBlock(node.parent) &&
        !typescript.isSourceFile(node.parent)
      ) {
        throw new Error('Unscoped assertion')
      }
      offsets.push(node.end)
      const kind = node.getText(parsed).startsWith('assert.')
        ? 'node'
        : 'playwright'
      labels.push(kind + '-' + offsets.length)
    }
    typescript.forEachChild(node, inspect)
  }

  inspect(parsed)
  if (offsets.length !== ASSERTION_SITES) {
    throw new Error('Unexpected assertion count')
  }
  let instrumented = source
  for (const [index, offset] of [...offsets.entries()].reverse()) {
    const record = "\ncompletedChecks.push('" + labels[index] + "')\n"
    instrumented =
      instrumented.slice(0, offset) + record + instrumented.slice(offset)
  }

  return (
    'const completedChecks = []\n' +
    instrumented +
    "\nawait writeFile(join(output,'assertions.json'), JSON.stringify(completedChecks))\n"
  )
}

function replay(
  workspace: string,
  reference: string,
  output: string,
  expected: string,
): void {
  const original = expected === ORIGINAL
  const filename = original ? FIXTURE : SCRIPT
  const source = readFileSync(join(workspace, filename), 'utf8')
  const checksum = createHash('sha256').update(source).digest('hex')
  if (checksum !== expected) {
    throw new Error('Unexpected commander source')
  }
  const extension = original ? '.mjs' : '.mts'
  const target = join(
    workspace,
    dirname(SCRIPT),
    'commander-' + expected + extension,
  )
  const folder = join(output, expected)
  mkdirSync(folder)
  writeFileSync(target, instrument(source), { flag: 'wx' })
  const options = { env: { ...process.env, COMMANDER_MEASUREMENT: 'child' } }
  execFileSync(
    process.execPath,
    [target, workspace, reference, folder],
    options,
  )
}

const [, , workspace, reference, output] = process.argv
if (
  process.env['GITHUB_ACTIONS'] === 'true' &&
  process.env['COMMANDER_MEASUREMENT'] !== 'child'
) {
  if (!workspace || !reference || !output) {
    throw new Error('Missing capture arguments')
  }
  replay(workspace, reference, output, ORIGINAL)
  replay(workspace, reference, output, CANDIDATE)
}
