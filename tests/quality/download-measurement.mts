import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import typescript from 'typescript'

import type { Node } from 'typescript'

const ORIGINAL =
  'ba2550408a94bf83f3c880725f23d8e64b88c21f3a03f86979a3db94a42215fd'
const CANDIDATE =
  '970f32737e6e2aa272c4d02648a6cdd402bd2b083dd72c38f28ac98186a1b45e'
const COMPARISON =
  'bb30428e47e6bfa88349422f7181f4d30759d85838d1144d70c0e31013556e14'
const FIXTURE_SITES = 4
const COMPARISON_SITES = 27
const ASSERTION = /^(assert\b|await expect\b)/u
const PREFIX = "import '../../tests/quality/download-measurement.mts'\n"
const IMPORT = './initial-download-fixture.mjs'
const TESTS = 'work/browser-tests'
const HEADER = "import {appendFileSync as recordCheck} from 'node:fs'\n"

function instrument(source: string, kind: string, sites: number): string {
  const parsed = typescript.createSourceFile(
    'download.mts',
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

      const framework = node.getText(parsed).startsWith('assert')
        ? 'node'
        : 'playwright'
      offsets.push(node.end)
      labels.push(kind + '-' + framework + '-' + offsets.length)
    }

    typescript.forEachChild(node, inspect)
  }

  inspect(parsed)
  if (offsets.length !== sites) {
    throw new Error('Unexpected assertion count')
  }

  let instrumented = source
  for (const [index, offset] of [...offsets.entries()].reverse()) {
    const record =
      "\nrecordCheck(process.env.DOWNLOAD_CHECKS,'" + labels[index] + "\\n')\n"
    instrumented =
      instrumented.slice(0, offset) + record + instrumented.slice(offset)
  }

  return HEADER + instrumented
}

function verified(source: string, expected: string): string {
  if (createHash('sha256').update(source).digest('hex') !== expected) {
    throw new Error('Unexpected download source')
  }

  return source
}

function replay(
  workspace: string,
  reference: string,
  output: string,
  expected: string,
): void {
  const directory = join(workspace, TESTS)
  const filename =
    expected === ORIGINAL
      ? 'tests/quality/fixtures/download-ba255040.txt'
      : 'work/browser-tests/initial-download-fixture.mts'
  const source = verified(
    readFileSync(join(workspace, filename), 'utf8'),
    expected,
  )
  const extension = expected === ORIGINAL ? '.mjs' : '.mts'
  const fixture = 'transfer-' + expected + extension
  const runner = join(directory, 'probe-' + expected + '.mjs')
  const entry = readFileSync(
    join(directory, 'initial-download-compare.mjs'),
    'utf8',
  )
  if (!entry.startsWith(PREFIX)) {
    throw new Error('Missing measurement import')
  }

  const original = verified(entry.slice(PREFIX.length), COMPARISON)
  if (original.split(IMPORT).length !== 2) {
    throw new Error('Unexpected download dependency')
  }

  const folder = join(output, expected)
  mkdirSync(folder)
  const compared = instrument(original, 'comparison', COMPARISON_SITES)
  const marked = instrument(source, 'fixture', FIXTURE_SITES)
  writeFileSync(join(directory, fixture), marked, { flag: 'wx' })
  writeFileSync(runner, compared.replace(IMPORT, './' + fixture), {
    flag: 'wx',
  })
  const options = {
    env: { ...process.env, DOWNLOAD_CHECKS: join(folder, 'assertions.txt') },
  }
  execFileSync(
    process.execPath,
    [runner, workspace, reference, folder],
    options,
  )
}

const [, , workspace, reference, output] = process.argv
if (process.env['GITHUB_ACTIONS'] === 'true') {
  if (!workspace || !reference || !output) {
    throw new Error('Missing capture arguments')
  }

  replay(workspace, reference, output, ORIGINAL)
  replay(workspace, reference, output, CANDIDATE)
}
