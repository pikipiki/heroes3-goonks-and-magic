import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import typescript from 'typescript'
import type { Node } from 'typescript'

const ORIGINAL =
  '40912025b23fe656b23d82770e552f97ab81348ecd114372b577fb330459cb68'
const CANDIDATE =
  '917d6822028d3c7eb64ee17b7427b75133ae9918a67ff7be937df54d4712fae3'
const ASSERTION_SITES = 10
const SCRIPT = 'work/browser-tests/henchman-banner-transfer.mts'
const FIXTURE = 'tests/quality/fixtures/banner-transfer-40912025.txt'
const ASSERTION = /^assert\b/u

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
      labels.push('node-' + offsets.length)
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

  const header =
    "import { writeFileSync as recordTrace } from 'node:fs'\nconst completedChecks = []\n"
  const close = 'await page.close()'
  const finish =
    "\nrecordTrace(path.join(output,'assertions.json'), JSON.stringify(completedChecks))\n"
  if (instrumented.split(close).length !== 2) {
    throw new Error('Unexpected banner cleanup')
  }

  return header + instrumented.replace(close, close + finish)
}

function replay(
  workspace: string,
  reference: string,
  output: string,
  expected: string,
): void {
  const filename = expected === ORIGINAL ? FIXTURE : SCRIPT
  const source = readFileSync(join(workspace, filename), 'utf8')
  const checksum = createHash('sha256').update(source).digest('hex')
  if (checksum !== expected) {
    throw new Error('Unexpected banner source')
  }

  const extension = expected === ORIGINAL ? '.mjs' : '.mts'
  const directory = join(workspace, dirname(SCRIPT))
  const helper = 'banner-' + expected + extension
  const target = join(directory, helper)
  const runner = join(directory, 'probe-' + expected + '.mts')
  const qualifier = readFileSync(
    join(directory, 'qualify-henchman-banner.mts'),
    'utf8',
  )
  const dependency = './henchman-banner-transfer.mjs'
  if (qualifier.split(dependency).length !== 2) {
    throw new Error('Unexpected banner dependency')
  }

  const folder = join(output, expected)
  mkdirSync(folder)
  writeFileSync(target, instrument(source), { flag: 'wx' })
  writeFileSync(runner, qualifier.replace(dependency, './' + helper), {
    flag: 'wx',
  })
  const options = { env: { ...process.env, BANNER_MEASUREMENT: 'child' } }
  execFileSync(
    process.execPath,
    [runner, workspace, reference, folder],
    options,
  )
}

const [, , workspace, reference, output] = process.argv
if (
  process.env['GITHUB_ACTIONS'] === 'true' &&
  process.env['BANNER_MEASUREMENT'] !== 'child'
) {
  if (!workspace || !reference || !output) {
    throw new Error('Missing capture arguments')
  }

  replay(workspace, reference, output, ORIGINAL)
  replay(workspace, reference, output, CANDIDATE)
}
