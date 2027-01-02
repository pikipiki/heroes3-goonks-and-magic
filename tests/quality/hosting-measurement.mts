import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import typescript from 'typescript'
import type { Node } from 'typescript'

const ORIGINAL =
  'badc14138e911499ec4323752a3f33444210b0c288bec6660f43daacb04176b4'
const CANDIDATE =
  'b32b240a920ac5668b99d876e9d77e240d2d8274b349afdd26b1417789a09a4b'
const ASSERTION_SITES = 15
const SCRIPT = 'work/browser-tests/qualify-hosting-mobile.mts'
const FIXTURE = 'tests/quality/fixtures/hosting-badc1413.txt'
const ASSERTION = /^(await expect\b|assert\b)/u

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
      const kind = node.getText(parsed).startsWith('assert')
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
    "\nawait writeFile(resolve(output,'assertions.json'), JSON.stringify(completedChecks))\n"
  )
}

function replay(input: string, output: string, expected: string): void {
  const workspace = process.cwd()
  const original = expected === ORIGINAL
  const filename = original ? FIXTURE : SCRIPT
  const source = readFileSync(join(workspace, filename), 'utf8')
  const checksum = createHash('sha256').update(source).digest('hex')
  if (checksum !== expected) {
    throw new Error('Unexpected hosting source')
  }
  const extension = original ? '.mjs' : '.mts'
  const target = join(
    workspace,
    dirname(SCRIPT),
    'hosting-' + expected + extension,
  )
  const folder = join(output, expected)
  mkdirSync(folder)
  copyFileSync(
    join(output, 'publication.json'),
    join(folder, 'publication.json'),
  )
  writeFileSync(target, instrument(source), { flag: 'wx' })
  const options = { env: { ...process.env, HOSTING_MEASUREMENT: 'child' } }
  execFileSync(process.execPath, [target, input, folder], options)
}

const [, , input, output] = process.argv
if (
  process.env['GITHUB_ACTIONS'] === 'true' &&
  process.env['HOSTING_MEASUREMENT'] !== 'child'
) {
  if (!input || !output) {
    throw new Error('Missing capture arguments')
  }
  replay(input, output, ORIGINAL)
  replay(input, output, CANDIDATE)
}
