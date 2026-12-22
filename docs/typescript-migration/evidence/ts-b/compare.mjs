import { execFileSync } from 'node:child_process'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { inspect } from 'node:util'
import { dataCases } from './data-cases.mjs'
import { interactiveCases } from './interactive-cases.mjs'
import { layoutCases } from './layout-cases.mjs'

const root = resolve(import.meta.dirname, '../../../..')
const { transformSync } = createRequire(join(root, 'package.json'))('esbuild')
const [base = 'origin/main', candidate = root, ...selection] =
  process.argv.slice(2)
const support = ['town-building-names', 'town-building-crops']
const radarStub = `export const renderRadar = (host, options) => globalThis.radarLog.push(['render', host.name, options])
export const disposeRadar = (host) => globalThis.radarLog.push(['dispose', host.name])
`
const cases = { ...dataCases, ...interactiveCases, ...layoutCases }
const names = selection.length ? selection : Object.keys(cases)
const workspace = mkdtempSync(join(tmpdir(), 'ts-equivalence-'))

const publishedSource = (name) =>
  execFileSync('git', ['show', `${base}:web/${name}.mjs`], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 1 << 26,
  })

function prepare(side, write) {
  mkdirSync(join(workspace, side, 'ui'), { recursive: true })
  for (const name of [...support, ...names]) {
    const target = join(workspace, side, `${name}.mjs`)
    mkdirSync(dirname(target), { recursive: true })
    write(name, target)
  }
  writeFileSync(join(workspace, side, 'ui/radar-runtime.mjs'), radarStub)
}

const load = (side, name) =>
  import(pathToFileURL(join(workspace, side, `${name}.mjs`)).href)

const minified = (source) =>
  transformSync(source, { minify: true, format: 'esm', target: 'es2022' }).code

const show = (value) =>
  inspect(value, {
    depth: Infinity,
    maxArrayLength: Infinity,
    maxStringLength: Infinity,
    breakLength: Infinity,
  })

async function outcome(action, module) {
  try {
    return show(await action(module))
  } catch (error) {
    return `throws ${error.name}: ${error.message} ${error.code}`
  }
}

async function compare(name) {
  const [before, after] = [
    await load('before', name),
    await load('after', name),
  ]
  const differences = []
  let checked = 1
  if (show(Object.keys(before)) !== show(Object.keys(after)))
    differences.push('exports')
  for (const [label, action] of cases[name]()) {
    checked++
    const [expected, actual] = [
      await outcome(action, before),
      await outcome(action, after),
    ]
    if (expected !== actual) differences.push({ label, expected, actual })
  }
  return { checked, differences }
}

prepare('before', (name, target) =>
  writeFileSync(target, publishedSource(name)),
)
prepare('after', (name, target) =>
  cpSync(join(candidate, 'web', `${name}.mjs`), target),
)
for (const name of names) {
  const { checked, differences } = await compare(name)
  const [before, after] = ['before', 'after'].map((side) =>
    minified(readFileSync(join(workspace, side, `${name}.mjs`), 'utf8')),
  )
  console.log(
    `${differences.length ? 'DIFFERENT' : 'equal'} ${name}: ${checked} checks, ${before === after ? 'same minified code' : 'restructured code'}`,
  )
  for (const difference of differences.slice(0, 3)) console.log(difference)
  if (differences.length) process.exitCode = 1
}
rmSync(workspace, { recursive: true, force: true })
